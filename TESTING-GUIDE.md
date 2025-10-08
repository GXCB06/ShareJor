# ShareJor Testing & Deployment Guide

## 🧪 **Testing the Current Implementation**

### **Step 1: Verify Server is Running**

1. **Check Server Status**:
   ```bash
   # Server should be running on port 3001
   curl http://localhost:3001/api/health
   ```

2. **Expected Response**:
   ```json
   {
     "status": "OK",
     "message": "ShareJor server is running"
   }
   ```

### **Step 2: Test Basic P2P Screen Sharing**

#### **As Host (Screen Sharer)**:
1. **Open Browser**: Go to `http://localhost:3000`
2. **Start Sharing**: Click "Start Sharing Now"
3. **Select Screen**: Choose entire screen or specific window
4. **Confirm**: Preview and click "Start Sharing"
5. **Get Share Details**: Copy link, code, or QR code

#### **As Viewer**:
1. **Join Methods**:
   - **Link**: Click the shared URL
   - **Code**: Go to `/join` and enter 6-character code
   - **QR**: Scan QR code with phone
   - **Floating Button**: Click "+" button in bottom-right corner

2. **Verify Connection**: Should see shared screen in browser

### **Step 3: Test Multiple Access Methods**

#### **Test Share Link**:
```bash
# Example: http://localhost:3000/join/abc123def456
# Should auto-join the session
```

#### **Test Join Code**:
1. Host gets code like: `A7B2X9`
2. Viewer enters code on join page
3. Should connect successfully

#### **Test QR Code**:
1. Host shows QR code
2. Viewer scans with phone camera
3. Should open join page and auto-connect

### **Step 4: Test Session Management**

#### **Host Controls**:
- ✅ **Stop Sharing**: Should end session for all viewers
- ✅ **Viewer Count**: Should show real-time viewer count
- ✅ **Session Status**: Should show "Session active"

#### **Viewer Experience**:
- ✅ **Connection Status**: Should show "Connected"
- ✅ **Fullscreen**: Should work properly
- ✅ **Mute Controls**: Should toggle audio
- ✅ **Session End**: Should handle host disconnection gracefully

## 🚀 **Production Deployment Preparation**

### **Environment Configuration**

#### **1. Environment Variables**
Create `.env` file:
```env
# Production Environment
NODE_ENV=production
PORT=3001
CLIENT_URL=https://yourdomain.com

# Database
DATABASE_URL=postgresql://user:password@host:5432/sharejor

# Redis
REDIS_URL=redis://host:6379

# JWT Secret
JWT_SECRET=your-super-secure-jwt-secret-key

# TURN/STUN Servers
TURN_SERVER_URL=turn:your-turn-server.com:3478
TURN_USERNAME=your-username
TURN_CREDENTIAL=your-password

# MediaSoup
ANNOUNCED_IP=your-public-ip
```

#### **2. Production Build**
```bash
# Build client for production
cd client
npm run build

# Install production dependencies
npm install --production
```

### **Database Setup**

#### **PostgreSQL Schema**
```sql
-- Sessions table
CREATE TABLE sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id VARCHAR(255) UNIQUE NOT NULL,
    share_code VARCHAR(10) UNIQUE NOT NULL,
    host_id VARCHAR(255) NOT NULL,
    status VARCHAR(50) DEFAULT 'active',
    viewer_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    expires_at TIMESTAMP DEFAULT (NOW() + INTERVAL '24 hours')
);

-- Users table (for future authentication)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE,
    display_name VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Recordings table (for future recording feature)
CREATE TABLE recordings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id VARCHAR(255) NOT NULL,
    storage_url TEXT,
    duration INTEGER,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_sessions_share_code ON sessions(share_code);
CREATE INDEX idx_sessions_status ON sessions(status);
CREATE INDEX idx_sessions_expires_at ON sessions(expires_at);
```

### **Infrastructure Requirements**

#### **Minimum Requirements**:
- **CPU**: 2 cores
- **RAM**: 4GB
- **Storage**: 20GB SSD
- **Bandwidth**: 100Mbps

#### **Recommended for Production**:
- **CPU**: 4+ cores
- **RAM**: 8GB+
- **Storage**: 100GB+ SSD
- **Bandwidth**: 1Gbps+
- **Load Balancer**: Nginx or CloudFlare
- **CDN**: For static assets

### **Docker Production Setup**

#### **1. Production Dockerfile**
```dockerfile
# Multi-stage build for production
FROM node:18-alpine AS builder

WORKDIR /app
COPY client/package*.json ./
RUN npm ci --only=production

COPY client/ ./
RUN npm run build

# Production image
FROM node:18-alpine AS production

WORKDIR /app

# Install server dependencies
COPY server/package*.json ./
RUN npm ci --only=production

# Copy server code
COPY server/ ./

# Copy built client
COPY --from=builder /app/dist ./public

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S sharejor -u 1001

USER sharejor

EXPOSE 3001

CMD ["npm", "start"]
```

#### **2. Docker Compose for Production**
```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3001:3001"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=postgresql://sharejor:password@db:5432/sharejor
      - REDIS_URL=redis://redis:6379
    depends_on:
      - db
      - redis
    restart: unless-stopped

  db:
    image: postgres:15
    environment:
      - POSTGRES_DB=sharejor
      - POSTGRES_USER=sharejor
      - POSTGRES_PASSWORD=your-secure-password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/ssl
    depends_on:
      - app
    restart: unless-stopped

volumes:
  postgres_data:
  redis_data:
```

### **Security Configuration**

#### **1. Nginx Configuration**
```nginx
server {
    listen 80;
    server_name yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com;

    ssl_certificate /etc/ssl/cert.pem;
    ssl_certificate_key /etc/ssl/key.pem;

    # Security headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";

    # WebSocket support
    location /socket.io/ {
        proxy_pass http://app:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }

    # API routes
    location /api/ {
        proxy_pass http://app:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # Static files
    location / {
        proxy_pass http://app:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

#### **2. Firewall Rules**
```bash
# Allow HTTP/HTTPS
ufw allow 80/tcp
ufw allow 443/tcp

# Allow SSH (change port for security)
ufw allow 2222/tcp

# Allow WebRTC ports (if using custom TURN server)
ufw allow 3478/tcp
ufw allow 49152:65535/udp
```

### **Monitoring & Logging**

#### **1. Health Checks**
```bash
# Add to your monitoring system
curl -f http://localhost:3001/api/health || exit 1
```

#### **2. Log Management**
```bash
# Use PM2 for process management
npm install -g pm2

# Start with PM2
pm2 start server/index.js --name sharejor

# Setup log rotation
pm2 install pm2-logrotate
```

#### **3. Performance Monitoring**
- **CPU/Memory**: Use `htop` or cloud monitoring
- **Network**: Monitor bandwidth usage
- **WebRTC**: Monitor connection success rates
- **Database**: Monitor query performance

## 📊 **Performance Testing**

### **Load Testing**
```bash
# Install artillery for load testing
npm install -g artillery

# Create load test configuration
cat > load-test.yml << EOF
config:
  target: 'http://localhost:3001'
  phases:
    - duration: 60
      arrivalRate: 10
scenarios:
  - name: "Create and join sessions"
    flow:
      - post:
          url: "/api/sessions"
          json:
            hostId: "test-user"
      - get:
          url: "/api/health"
EOF

# Run load test
artillery run load-test.yml
```

### **WebRTC Testing**
1. **Multiple Browsers**: Test with Chrome, Firefox, Safari, Edge
2. **Mobile Devices**: Test on iOS and Android
3. **Network Conditions**: Test with slow/fast connections
4. **Firewall**: Test behind corporate firewalls

## 🚨 **Troubleshooting**

### **Common Issues**

#### **1. Port Already in Use**
```bash
# Find process using port 3001
netstat -ano | findstr :3001

# Kill process
taskkill /PID <process_id> /F
```

#### **2. WebRTC Connection Failed**
- Check firewall settings
- Verify TURN/STUN server configuration
- Test with different browsers
- Check network connectivity

#### **3. Session Not Found**
- Verify session hasn't expired
- Check database connection
- Verify share code format

### **Debug Mode**
```bash
# Enable debug logging
DEBUG=* npm run dev

# Or set environment variable
NODE_ENV=development DEBUG=sharejor:* npm start
```

## ✅ **Deployment Checklist**

- [ ] Environment variables configured
- [ ] Database schema created
- [ ] SSL certificates installed
- [ ] Firewall rules configured
- [ ] Monitoring setup
- [ ] Backup strategy implemented
- [ ] Load testing completed
- [ ] Security audit performed
- [ ] Documentation updated
- [ ] Team training completed

## 🎯 **Next Steps**

1. **Test Current P2P Implementation**: Verify all features work
2. **Enable SFU**: Uncomment MediaSoup code for multi-viewer support
3. **Add Recording**: Implement cloud recording feature
4. **User Authentication**: Add user accounts and session history
5. **Mobile Apps**: Create native iOS/Android apps
6. **Enterprise Features**: Add admin panel and analytics

**ShareJor is ready for production deployment!** 🚀
