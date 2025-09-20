# 🐳 Docker Compose Setup

Complete Docker deployment configuration for the Phishing Shield full-stack application.

## 📋 Services Overview

### 🔧 API Service
- **Image**: Built from `server/Dockerfile`
- **Port**: 8080
- **Environment**: 
  - `PORT=8080`
  - `NODE_ENV=production`
  - `PLAYWRIGHT_BROWSERS_PATH=/ms-playwright-cache`
- **Features**:
  - Playwright browser automation
  - Phishing detection APIs
  - Health monitoring
  - Persistent browser cache

### 🎨 Dashboard Service  
- **Image**: Built from `dashboard/Dockerfile`
- **Port**: 3000
- **Environment**:
  - `NEXT_PUBLIC_API_BASE=http://localhost:8080`
  - `NODE_ENV=production`
- **Features**:
  - Next.js React frontend
  - Real-time monitoring dashboard
  - API integration
  - Health endpoints

### 💾 Named Volumes
- **`playwright-cache`**: Persistent storage for Playwright browser binaries
- **`api-logs`**: API application logs storage

## 🚀 Quick Start

### Option 1: Automated Deployment (Recommended)

**Windows PowerShell:**
```powershell
# Full deployment with build
.\deploy.ps1 -Build

# View real-time logs
.\deploy.ps1 -Logs

# Stop all services
.\deploy.ps1 -Down

# Complete cleanup
.\deploy.ps1 -Clean
```

**Linux/macOS:**
```bash
# Make executable
chmod +x deploy.sh

# Full deployment
./deploy.sh --build

# View logs
./deploy.sh --logs

# Stop services
./deploy.sh --down

# Complete cleanup
./deploy.sh --clean
```

### Option 2: Manual Docker Compose

```bash
# Build and start services
docker-compose up -d --build

# View service status
docker-compose ps

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Complete cleanup (removes volumes)
docker-compose down -v --remove-orphans
```

## 🔗 Access URLs

Once deployed, access the services at:

- **API Server**: http://localhost:8080
- **API Health**: http://localhost:8080/health  
- **Dashboard**: http://localhost:3000
- **Dashboard Health**: http://localhost:3000/api/health

## ⚙️ Configuration

### Environment Variables

Create a `.env` file in the project root for custom configuration:

```bash
# API Configuration
PORT=8080
NODE_ENV=production
LOG_LEVEL=info

# Dashboard Configuration  
NEXT_PUBLIC_API_BASE=http://localhost:8080

# Playwright Configuration
PLAYWRIGHT_BROWSERS_PATH=/ms-playwright-cache

# Security
CORS_ORIGINS=http://localhost:3000

# Docker
DOCKER_CONTAINER=true
```

### Resource Limits

Current resource allocation per service:

**API Service:**
- Memory: 1.5GB limit, 512MB reserved
- CPU: 0.75 cores limit, 0.25 cores reserved

**Dashboard Service:**
- Memory: 512MB limit, 256MB reserved  
- CPU: 0.5 cores limit, 0.1 cores reserved

Modify in `docker-compose.yml` as needed:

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
- **Non-root users**: Both services run as non-privileged users
- **Minimal capabilities**: Only required Linux capabilities enabled
- **Security options**: `no-new-privileges` prevents privilege escalation
- **Chromium sandbox**: API service has SYS_ADMIN for browser sandboxing

### Network Security
- **Isolated network**: Services communicate on dedicated bridge network
- **Internal communication**: Dashboard connects to API via container names
- **Health monitoring**: Both services include health check endpoints

## 📊 Health Monitoring

### Health Check Endpoints

**API Service:**
```bash
curl http://localhost:8080/health
```

Response:
```json
{
  "status": "healthy",
  "timestamp": "2025-09-20T10:30:00.000Z",
  "uptime": 3600,
  "services": {
    "analyzer": "operational",
    "system": "operational"
  }
}
```

**Dashboard Service:**
```bash  
curl http://localhost:3000/api/health
```

Response:
```json
{
  "status": "healthy",
  "service": "phishing-shield-dashboard",
  "apiBase": "http://localhost:8080"
}
```

### Container Health Checks

Docker automatically monitors service health:

```bash
# Check container health status
docker-compose ps

# View health check logs
docker inspect phishing-shield-api | grep -A10 Health
```

## 🔧 Development

### Local Development with Docker

```bash
# Start services in development mode
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d

# Attach to running containers for debugging
docker-compose exec api sh
docker-compose exec dashboard sh

# View real-time logs
docker-compose logs -f api
docker-compose logs -f dashboard
```

### Hot Reload Setup

For development with hot reload, create `docker-compose.dev.yml`:

```yaml
version: '3.8'
services:
  api:
    volumes:
      - ./server/src:/app/src:ro
    environment:
      - NODE_ENV=development
    command: npm run dev
  
  dashboard:
    volumes:
      - ./dashboard/pages:/app/pages:ro
      - ./dashboard/components:/app/components:ro
    environment:
      - NODE_ENV=development
    command: npm run dev
```

## 🐛 Troubleshooting

### Common Issues

**1. Port Conflicts**
```bash
# Check if ports are in use
netstat -tulpn | grep :8080
netstat -tulpn | grep :3000

# Change ports in docker-compose.yml
ports:
  - "8081:8080"  # API on different port
  - "3001:3000"  # Dashboard on different port
```

**2. Build Failures**
```bash
# Clear Docker cache
docker system prune -a

# Rebuild without cache
docker-compose build --no-cache

# Check build logs
docker-compose build api 2>&1 | tee build.log
```

**3. Service Health Issues**
```bash
# Check service logs
docker-compose logs api
docker-compose logs dashboard

# Check resource usage
docker stats

# Restart individual service
docker-compose restart api
```

**4. Volume Issues**
```bash
# List all volumes
docker volume ls

# Inspect volume details
docker volume inspect phishing-shield_playwright-cache

# Remove and recreate volumes
docker-compose down -v
docker-compose up -d
```

### Debug Mode

Enable debug logging:

```bash
# Set debug environment
export COMPOSE_LOG_LEVEL=DEBUG

# Run with verbose output
docker-compose --log-level DEBUG up -d

# Access container shells
docker-compose exec api sh
docker-compose exec dashboard sh
```

## 📈 Scaling

### Horizontal Scaling

Scale services for high availability:

```bash
# Scale API service to 3 instances
docker-compose up -d --scale api=3

# Add load balancer (nginx)
# See docker-compose.prod.yml for configuration
```

### Performance Tuning

For production deployments:

1. **Increase resource limits** based on usage patterns
2. **Use external volumes** for better I/O performance  
3. **Add Redis caching** for analysis results
4. **Implement health check retries** for resilience
5. **Configure log rotation** to manage disk usage

## 🚀 Production Deployment

### Container Registry

Push to your registry:

```bash
# Tag images
docker tag phishing-shield_api:latest your-registry.com/phishing-shield-api:v1.0.0
docker tag phishing-shield_dashboard:latest your-registry.com/phishing-shield-dashboard:v1.0.0

# Push images
docker push your-registry.com/phishing-shield-api:v1.0.0  
docker push your-registry.com/phishing-shield-dashboard:v1.0.0
```

### Production Compose

Create `docker-compose.prod.yml`:

```yaml
version: '3.8'
services:
  api:
    image: your-registry.com/phishing-shield-api:v1.0.0
    environment:
      - LOG_LEVEL=warn
      - NODE_ENV=production
    
  dashboard:
    image: your-registry.com/phishing-shield-dashboard:v1.0.0
    environment:
      - NEXT_PUBLIC_API_BASE=https://api.yourdomain.com
```

Deploy:
```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

---

## 📝 Maintenance

### Regular Maintenance Tasks

```bash
# Update images
docker-compose pull
docker-compose up -d

# View system resource usage
docker system df

# Cleanup unused resources weekly
docker system prune -f

# Backup volumes
docker run --rm -v phishing-shield_playwright-cache:/data -v $(pwd):/backup alpine tar czf /backup/cache-backup.tar.gz /data
```

### Log Management

```bash
# View recent logs
docker-compose logs --tail=100 -f

# Export logs
docker-compose logs > deployment.log

# Configure log rotation in docker-compose.yml
logging:
  driver: "json-file"
  options:
    max-size: "10m"
    max-file: "3"
```

Ready to deploy your full-stack phishing detection system! 🛡️🚀