#!/bin/bash

# ShareJor Production Deployment Script
echo "🚀 ShareJor Production Deployment"
echo "================================="

# Check if running as root
if [[ $EUID -eq 0 ]]; then
   echo "❌ This script should not be run as root for security reasons"
   exit 1
fi

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

echo "✅ Prerequisites check passed"

# Create production environment file
echo "📝 Creating production environment file..."
cat > .env.production << EOF
# Production Environment
NODE_ENV=production
PORT=3001
CLIENT_URL=https://yourdomain.com

# Database
DATABASE_URL=postgresql://sharejor:your-secure-password@db:5432/sharejor

# Redis
REDIS_URL=redis://redis:6379

# JWT Secret (CHANGE THIS!)
JWT_SECRET=your-super-secure-jwt-secret-key-$(openssl rand -hex 32)

# TURN/STUN Servers (optional)
# TURN_SERVER_URL=turn:your-turn-server.com:3478
# TURN_USERNAME=your-username
# TURN_CREDENTIAL=your-password

# MediaSoup
ANNOUNCED_IP=$(curl -s ifconfig.me)
EOF

echo "✅ Environment file created"

# Build production Docker image
echo "🔨 Building production Docker image..."
docker build -t sharejor:latest .

if [ $? -eq 0 ]; then
    echo "✅ Docker image built successfully"
else
    echo "❌ Docker build failed"
    exit 1
fi

# Create production docker-compose file
echo "📝 Creating production docker-compose file..."
cat > docker-compose.prod.yml << EOF
version: '3.8'

services:
  app:
    image: sharejor:latest
    ports:
      - "3001:3001"
    environment:
      - NODE_ENV=production
    env_file:
      - .env.production
    depends_on:
      - db
      - redis
    restart: unless-stopped
    volumes:
      - ./logs:/app/logs

  db:
    image: postgres:15
    environment:
      - POSTGRES_DB=sharejor
      - POSTGRES_USER=sharejor
      - POSTGRES_PASSWORD=your-secure-password
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./backups:/backups
    restart: unless-stopped
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data
    restart: unless-stopped
    ports:
      - "6379:6379"

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/ssl
      - ./logs/nginx:/var/log/nginx
    depends_on:
      - app
    restart: unless-stopped

volumes:
  postgres_data:
  redis_data:
EOF

echo "✅ Production docker-compose file created"

# Create Nginx configuration
echo "📝 Creating Nginx configuration..."
mkdir -p ssl logs/nginx

cat > nginx.conf << EOF
events {
    worker_connections 1024;
}

http {
    upstream app {
        server app:3001;
    }

    server {
        listen 80;
        server_name yourdomain.com;
        return 301 https://\$server_name\$request_uri;
    }

    server {
        listen 443 ssl http2;
        server_name yourdomain.com;

        # SSL Configuration (you need to add your certificates)
        # ssl_certificate /etc/ssl/cert.pem;
        # ssl_certificate_key /etc/ssl/key.pem;
        
        # For now, use HTTP (not recommended for production)
        listen 80;

        # Security headers
        add_header X-Frame-Options DENY;
        add_header X-Content-Type-Options nosniff;
        add_header X-XSS-Protection "1; mode=block";
        add_header Strict-Transport-Security "max-age=31536000; includeSubDomains";

        # WebSocket support
        location /socket.io/ {
            proxy_pass http://app;
            proxy_http_version 1.1;
            proxy_set_header Upgrade \$http_upgrade;
            proxy_set_header Connection "upgrade";
            proxy_set_header Host \$host;
            proxy_set_header X-Real-IP \$remote_addr;
            proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto \$scheme;
        }

        # API routes
        location /api/ {
            proxy_pass http://app;
            proxy_set_header Host \$host;
            proxy_set_header X-Real-IP \$remote_addr;
            proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto \$scheme;
        }

        # Static files and main app
        location / {
            proxy_pass http://app;
            proxy_set_header Host \$host;
            proxy_set_header X-Real-IP \$remote_addr;
            proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto \$scheme;
        }
    }
}
EOF

echo "✅ Nginx configuration created"

# Create backup script
echo "📝 Creating backup script..."
cat > backup.sh << 'EOF'
#!/bin/bash
# ShareJor Backup Script

BACKUP_DIR="./backups"
DATE=$(date +%Y%m%d_%H%M%S)

echo "🔄 Starting backup process..."

# Create backup directory
mkdir -p $BACKUP_DIR

# Backup database
echo "📦 Backing up database..."
docker-compose -f docker-compose.prod.yml exec -T db pg_dump -U sharejor sharejor > $BACKUP_DIR/sharejor_db_$DATE.sql

# Backup Redis data
echo "📦 Backing up Redis data..."
docker-compose -f docker-compose.prod.yml exec -T redis redis-cli BGSAVE
docker cp $(docker-compose -f docker-compose.prod.yml ps -q redis):/data/dump.rdb $BACKUP_DIR/redis_$DATE.rdb

# Backup configuration files
echo "📦 Backing up configuration..."
tar -czf $BACKUP_DIR/config_$DATE.tar.gz .env.production nginx.conf ssl/

echo "✅ Backup completed: $BACKUP_DIR"
echo "📁 Backup files:"
ls -la $BACKUP_DIR/*$DATE*
EOF

chmod +x backup.sh
echo "✅ Backup script created"

# Create monitoring script
echo "📝 Creating monitoring script..."
cat > monitor.sh << 'EOF'
#!/bin/bash
# ShareJor Monitoring Script

echo "📊 ShareJor System Status"
echo "========================"

# Check if services are running
echo "🔍 Service Status:"
docker-compose -f docker-compose.prod.yml ps

echo ""
echo "💾 Disk Usage:"
df -h

echo ""
echo "🧠 Memory Usage:"
free -h

echo ""
echo "🌐 Network Connections:"
netstat -tuln | grep -E ":(80|443|3001|5432|6379)"

echo ""
echo "📈 Application Health:"
curl -s http://localhost:3001/api/health | jq . 2>/dev/null || echo "❌ Health check failed"

echo ""
echo "🗄️ Database Status:"
docker-compose -f docker-compose.prod.yml exec -T db psql -U sharejor -d sharejor -c "SELECT COUNT(*) as active_sessions FROM sessions WHERE status='active';" 2>/dev/null || echo "❌ Database check failed"
EOF

chmod +x monitor.sh
echo "✅ Monitoring script created"

# Create startup script
echo "📝 Creating startup script..."
cat > start-production.sh << 'EOF'
#!/bin/bash
# ShareJor Production Startup Script

echo "🚀 Starting ShareJor Production Environment..."

# Start services
docker-compose -f docker-compose.prod.yml up -d

# Wait for services to be ready
echo "⏳ Waiting for services to start..."
sleep 10

# Check if services are healthy
echo "🔍 Checking service health..."
docker-compose -f docker-compose.prod.yml ps

# Test API endpoint
echo "🧪 Testing API endpoint..."
if curl -f http://localhost:3001/api/health > /dev/null 2>&1; then
    echo "✅ ShareJor is running successfully!"
    echo "🌐 Access your application at: http://localhost"
    echo "📊 Monitor with: ./monitor.sh"
    echo "💾 Backup with: ./backup.sh"
else
    echo "❌ ShareJor failed to start properly"
    echo "📋 Check logs with: docker-compose -f docker-compose.prod.yml logs"
    exit 1
fi
EOF

chmod +x start-production.sh
echo "✅ Startup script created"

echo ""
echo "🎉 Production deployment setup completed!"
echo ""
echo "📋 Next Steps:"
echo "1. Edit .env.production with your actual domain and credentials"
echo "2. Add SSL certificates to ./ssl/ directory"
echo "3. Update nginx.conf with your domain name"
echo "4. Run: ./start-production.sh"
echo ""
echo "🔧 Management Commands:"
echo "• Start: ./start-production.sh"
echo "• Stop: docker-compose -f docker-compose.prod.yml down"
echo "• Monitor: ./monitor.sh"
echo "• Backup: ./backup.sh"
echo "• Logs: docker-compose -f docker-compose.prod.yml logs -f"
echo ""
echo "⚠️  Important Security Notes:"
echo "• Change all default passwords"
echo "• Set up SSL certificates"
echo "• Configure firewall rules"
echo "• Enable automatic backups"
echo "• Monitor system resources"
echo ""
echo "🚀 ShareJor is ready for production deployment!"
