# Deployment Scripts for Railway and Vercel

## 🐳 Docker Compose (Local/Production)

### Production Deployment
```bash
# Deploy both services with health checks
docker-compose -f docker-compose.prod.yml up -d

# Check service health
docker-compose -f docker-compose.prod.yml ps
docker-compose -f docker-compose.prod.yml logs -f
```

## ☁️ GitHub Actions (Auto-Deploy)

The `.github/workflows/deploy.yml` automatically:
- Builds and tests on every push to main
- Creates Docker images and pushes to GitHub Registry
- Deploys API to Railway
- Deploys Dashboard to Vercel
- Updates CORS settings
- Runs health checks

### Required Secrets:
```
RAILWAY_TOKEN - Railway API token
VERCEL_TOKEN - Vercel API token
VERCEL_ORG_ID - Vercel organization ID
VERCEL_PROJECT_ID - Vercel project ID
```

## 🚂 Railway Server Deployment

### Quick Deploy
```bash
cd server/
railway login
railway init
railway up
```

### Using Railway.yml Configuration
```bash
# Deploy with railway.yml configuration
railway up --config railway.yml
```

### Set Environment Variables
```bash
# Core Configuration
railway variables set NODE_ENV=production
railway variables set PORT=8080
railway variables set CORS_ORIGINS="https://your-dashboard.vercel.app"
railway variables set API_BASE_URL="https://your-app.railway.app"

# Rate Limiting
railway variables set RATE_LIMIT_WINDOW_MS=900000
railway variables set RATE_LIMIT_MAX_REQUESTS=100
railway variables set ANALYSIS_RATE_LIMIT_MAX=20

# Playwright
railway variables set PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
railway variables set PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=false

# Security
railway variables set LOG_LEVEL=info
railway variables set REQUEST_TIMEOUT=30000
```

### Get Railway URL
```bash
railway domain
# Copy the generated URL for use in Vercel dashboard configuration
```

## Vercel Dashboard Deployment

### Quick Deploy
```bash
cd dashboard/
vercel login
vercel
```

### Set Environment Variables
```bash
# Set your Railway server URL (replace with actual URL from railway domain command)
vercel env add NEXT_PUBLIC_API_BASE_URL production
# Enter: https://your-app.railway.app

vercel env add NEXT_PUBLIC_APP_NAME production
# Enter: "Phishing Shield"

vercel env add NEXT_PUBLIC_ENABLE_DEMO_MODE production
# Enter: true
```

### Deploy to Production
```bash
vercel --prod
```

## Update CORS After Vercel Deployment

After getting your Vercel URL, update Railway CORS:
```bash
# Replace with your actual Vercel URL
railway variables set CORS_ORIGINS="https://your-dashboard.vercel.app"
```

## Testing Deployment

### Test Server
```bash
curl https://your-app.railway.app/healthz
curl https://your-app.railway.app/docs
```

### Test Dashboard
Visit: https://your-dashboard.vercel.app

## Domain Configuration (Optional)

### Railway Custom Domain
1. Railway Dashboard → Project → Settings → Domains
2. Add custom domain and configure DNS

### Vercel Custom Domain  
1. Vercel Dashboard → Project → Settings → Domains
2. Add custom domain and configure DNS

## 🔧 Kubernetes Deployment

### Deploy to Kubernetes Cluster
```bash
# Apply all Kubernetes resources
kubectl apply -f k8s-deployment.yml

# Check deployment status
kubectl get pods -n phishing-shield
kubectl get services -n phishing-shield
kubectl get ingress -n phishing-shield

# View logs
kubectl logs -f deployment/phishing-shield-api -n phishing-shield
kubectl logs -f deployment/phishing-shield-dashboard -n phishing-shield
```

## ☁️ Azure Container Instances

### Deploy to Azure
```bash
# Create resource group
az group create --name phishing-shield-rg --location eastus

# Deploy container group
az container create --resource-group phishing-shield-rg --file azure-container-instances.yml

# Check status
az container show --resource-group phishing-shield-rg --name phishing-shield --query instanceView.state
```

## 📊 Available Configurations

| Platform | File | Ports | Health Checks | Auto-Deploy |
|----------|------|--------|--------------|-------------|
| Docker Compose | `docker-compose.prod.yml` | 8080, 3000 | ✅ | Manual |
| GitHub Actions | `.github/workflows/deploy.yml` | 8080, 3000 | ✅ | ✅ main branch |
| Railway | `railway.yml` | 8080, 3000 | ✅ | ✅ main branch |
| Kubernetes | `k8s-deployment.yml` | 8080, 3000 | ✅ | Manual |
| Azure ACI | `azure-container-instances.yml` | 8080, 3000 | ✅ | Manual |