# Multi-stage build for production
FROM node:20-alpine AS builder

# Set working directory
WORKDIR /app

# Copy client package files
COPY client/package*.json ./
# Install ALL deps including dev (vite) for build
RUN npm ci

# Copy client source code
COPY client/ ./

# Build client
RUN npm run build

# Production stage
FROM node:20-alpine AS production

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Create app directory
WORKDIR /app

# Install build dependencies for mediasoup (python, pip, build tools, headers)
RUN apk add --no-cache python3 py3-pip make g++ pkgconfig linux-headers && \
    ln -sf /usr/bin/python3 /usr/bin/python

# Copy server package files
COPY server/package*.json ./
RUN npm ci --only=production && npm cache clean --force

# Copy server source code
COPY server/ ./

# Copy built client from builder stage into client/dist to match server static path
RUN mkdir -p ./client/dist
COPY --from=builder /app/dist ./client/dist

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S sharejor -u 1001 -G nodejs

# Change ownership of app directory
RUN chown -R sharejor:nodejs /app

# Switch to non-root user
USER sharejor

# Expose port
EXPOSE 3001

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3001/api/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) })"

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]

# Start the application
CMD ["npm", "start"]


