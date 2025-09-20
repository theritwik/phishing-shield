# 🐳 Docker Deployment Guide

This directory contains optimized Docker configurations for the Phishing Shield API server.

## 📋 Files Overview

- **`Dockerfile`** - Multi-stage optimized Docker image
- **`docker-compose.yml`** - Complete deployment with reverse proxy
- **`nginx.conf`** - Production-ready Nginx configuration
- **`.dockerignore`** - Build optimization exclusions
- **`docker-build.sh`** - Linux/macOS build script
- **`docker-build.ps1`** - Windows PowerShell build script

## 🚀 Quick Start

### Option 1: Docker Compose (Recommended)

```bash
# Start all services
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f phishing-shield-api

# Stop services
docker-compose down
```

### Option 2: Docker Build & Run

**Windows PowerShell:**
```powershell
# Build image
.\docker-build.ps1

# Run with custom port
.\docker-build.ps1 -Deploy

# Build and push to registry
.\docker-build.ps1 -Push -Tag production
```

**Linux/macOS:**
```bash
# Make executable
chmod +x docker-build.sh

# Build and deploy
./docker-build.sh --deploy

# Full production build
./docker-build.sh --push --deploy --tag production
```

## 🔧 Configuration

### Environment Variables

Create a `.env` file or set environment variables:

```bash
# Server Configuration
NODE_ENV=production
PORT=8080
LOG_LEVEL=info

# Security
CORS_ORIGINS=https://your-frontend.com

# Performance
PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
```

### Resource Limits

The Docker Compose includes resource limits:
- **Memory**: 1GB limit, 512MB reserved
- **CPU**: 0.5 cores limit, 0.25 cores reserved

Adjust in `docker-compose.yml` as needed:
```yaml
deploy:
  resources:
    limits:
      memory: 2G      # Increase for heavy usage
      cpus: '1.0'
    reservations:
      memory: 1G
      cpus: '0.5'
```

## 🛡️ Security Features

### Container Security
- **Non-root user**: Runs as `phishingshield` user
- **Minimal privileges**: Drops all capabilities except required ones
- **Read-only filesystem**: Application directory is read-only
- **Security headers**: Nginx adds security headers

### Network Security
- **Rate limiting**: 10 requests/second with burst capacity
- **CORS protection**: Configurable origin restrictions
- **Reverse proxy**: Nginx shields the Node.js application

## 🔍 Image Optimization

### Multi-stage Build
1. **Builder stage**: Installs all dependencies and compiles TypeScript
2. **Runtime stage**: Only production dependencies and compiled JS

### Size Optimizations
- Uses Alpine-based Playwright image
- Excludes dev dependencies in final image
- Leverages Docker layer caching
- Comprehensive `.dockerignore`

Expected image size: ~800MB (includes Chromium browser)

## 📊 Health Monitoring

### Health Check Endpoints
- `GET /health` - Detailed health status
- `GET /healthz` - Simple health check for Kubernetes

### Docker Health Check
```bash
# Check container health
docker ps

# View health check logs
docker inspect phishing-shield-api | grep -A5 Health
```

### Monitoring Integration
Works with:
- **Prometheus**: Metrics via health endpoints
- **Kubernetes**: Built-in health checks
- **Docker Swarm**: Service health monitoring

## 🚀 Production Deployment

### Container Registry

**Docker Hub:**
```bash
docker tag phishing-shield-api your-username/phishing-shield-api
docker push your-username/phishing-shield-api
```

**AWS ECR:**
```bash
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin your-account.dkr.ecr.us-east-1.amazonaws.com
docker tag phishing-shield-api your-account.dkr.ecr.us-east-1.amazonaws.com/phishing-shield-api:latest
docker push your-account.dkr.ecr.us-east-1.amazonaws.com/phishing-shield-api:latest
```

### Kubernetes Deployment

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: phishing-shield-api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: phishing-shield-api
  template:
    metadata:
      labels:
        app: phishing-shield-api
    spec:
      containers:
      - name: api
        image: your-registry/phishing-shield-api:latest
        ports:
        - containerPort: 8080
        env:
        - name: NODE_ENV
          value: "production"
        - name: PORT
          value: "8080"
        livenessProbe:
          httpGet:
            path: /health
            port: 8080
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health
            port: 8080
          initialDelaySeconds: 5
          periodSeconds: 5
        resources:
          requests:
            memory: "512Mi"
            cpu: "250m"
          limits:
            memory: "1Gi"
            cpu: "500m"
```

## 🐛 Troubleshooting

### Common Issues

**1. Permission Denied**
```bash
# Fix ownership
sudo chown -R $(id -u):$(id -g) ./logs
```

**2. Port Already in Use**
```bash
# Change port in docker-compose.yml
ports:
  - "8081:8080"  # Changed from 8080:8080
```

**3. Memory Issues**
```bash
# Increase Docker memory limit
# Docker Desktop: Settings > Resources > Memory > 4GB+
```

**4. Build Fails**
```bash
# Clean Docker cache
docker system prune -a

# Rebuild without cache
docker-compose build --no-cache
```

### Debug Mode

```bash
# Run with debug logs
docker-compose up -d
docker-compose exec phishing-shield-api sh

# Inside container
node -e "console.log(process.env)"
ls -la /app
```

## 📝 Maintenance

### Updates
```bash
# Update image
git pull
docker-compose build --no-cache
docker-compose up -d

# Verify deployment
docker-compose logs -f phishing-shield-api
```

### Backups
```bash
# Export container data
docker run --rm -v phishing-shield-logs:/data -v $(pwd):/backup alpine tar czf /backup/logs-backup.tar.gz /data

# Restore
docker run --rm -v phishing-shield-logs:/data -v $(pwd):/backup alpine tar xzf /backup/logs-backup.tar.gz -C /
```

### Log Management
```bash
# View logs
docker-compose logs -f --tail=100 phishing-shield-api

# Rotate logs (add to crontab)
docker-compose exec phishing-shield-api logrotate /etc/logrotate.conf
```

---

## 🎯 Performance Tuning

For high-traffic deployments:

1. **Horizontal Scaling**: Deploy multiple instances behind a load balancer
2. **Resource Allocation**: Increase memory/CPU limits based on usage
3. **Browser Pool**: Configure Playwright with connection pooling
4. **Caching**: Add Redis for analysis result caching
5. **CDN**: Use CDN for static assets and API responses where appropriate

Ready to ship! 🚀