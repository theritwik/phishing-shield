# Phishing Shield Deployment Guide

This guide covers deploying the Phishing Shield application with:
- **Server**: Railway (Docker deployment)
- **Dashboard**: Vercel (Next.js deployment)

## 🚀 Part 1: Server Deployment to Railway (Docker)

### Prerequisites
- Railway CLI installed: `npm install -g @railway/cli`
- Railway account: https://railway.app
- Docker knowledge (optional - Railway handles Docker build)

### Step 1: Create Dockerfile for Server

Create `server/Dockerfile`:

```dockerfile
# Use official Node.js LTS image with Debian (includes Playwright deps)
FROM node:20-bookworm

# Install Playwright system dependencies for Debian
RUN apt-get update && apt-get install -y \
    libnss3 \
    libnspr4 \
    libatk1.0-0 \
    libatk-bridge2.0-0 \
    libdrm2 \
    libxkbcommon0 \
    libxcomposite1 \
    libxdamage1 \
    libxrandr2 \
    libgbm1 \
    libxss1 \
    libasound2 \
    libatspi2.0-0 \
    libgtk-3-0 \
    libgdk-pixbuf2.0-0 \
    libxshmfence1 \
    && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Install Playwright browsers
RUN npx playwright install chromium --with-deps

# Copy source code
COPY . .

# Build the application
RUN npm run build

# Create non-root user for security
RUN useradd -r -s /bin/false appuser && chown -R appuser:appuser /app
USER appuser

# Expose port
EXPOSE $PORT

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:$PORT/healthz || exit 1

# Start the application
CMD ["npm", "start"]
```

### Step 2: Create .dockerignore

Create `server/.dockerignore`:

```
node_modules
npm-debug.log
.env
.env.local
.env.development.local
.env.test.local
.env.production.local
.git
.gitignore
README.md
Dockerfile
.dockerignore
coverage
.nyc_output
tests
__tests__
test
*.test.js
*.test.ts
.vscode
.idea
```

### Step 3: Update package.json scripts

Ensure your `server/package.json` has the correct start script:

```json
{
  "scripts": {
    "start": "node dist/index.js",
    "build": "tsc"
  }
}
```

### Step 4: Railway Deployment

1. **Login to Railway**:
   ```bash
   railway login
   ```

2. **Initialize Railway project**:
   ```bash
   cd server/
   railway init
   ```

3. **Set up environment variables** in Railway dashboard or CLI:

   **Required Environment Variables:**
   ```bash
   # Core Configuration
   railway variables set NODE_ENV=production
   railway variables set PORT=3000
   
   # CORS Configuration  
   railway variables set CORS_ORIGINS="https://your-dashboard.vercel.app,https://your-domain.com"
   
   # API Configuration
   railway variables set API_BASE_URL="https://your-app.railway.app"
   
   # Rate Limiting (Production)
   railway variables set RATE_LIMIT_WINDOW_MS=900000
   railway variables set RATE_LIMIT_MAX_REQUESTS=100
   railway variables set ANALYSIS_RATE_LIMIT_MAX=20
   
   # Security
   railway variables set HELMET_HSTS_MAX_AGE=31536000
   railway variables set CSP_REPORT_ONLY=false
   
   # Logging
   railway variables set LOG_LEVEL=info
   railway variables set LOG_FORMAT=json
   
   # Performance
   railway variables set REQUEST_TIMEOUT=30000
   railway variables set KEEPALIVE_TIMEOUT=65000
   
   # Playwright Configuration
   railway variables set PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
   railway variables set PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=false
   ```

4. **Deploy to Railway**:
   ```bash
   railway up
   ```

5. **Generate Railway domain**:
   ```bash
   railway domain
   ```

### Step 5: Verify Server Deployment

After deployment, verify your server is working:

1. **Health Check**: 
   ```
   GET https://your-app.railway.app/healthz
   ```

2. **API Documentation**:
   ```
   GET https://your-app.railway.app/docs
   ```

3. **OpenAPI Specification**:
   ```
   GET https://your-app.railway.app/openapi.json
   ```

---

## 🌐 Part 2: Dashboard Deployment to Vercel

### Prerequisites
- Vercel CLI: `npm install -g vercel`
- Vercel account: https://vercel.com

### Step 1: Configure Next.js for Vercel

Create `dashboard/vercel.json`:

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": ".next",
  "framework": "nextjs",
  "regions": ["iad1"],
  "functions": {
    "app/api/*/route.ts": {
      "maxDuration": 30
    }
  },
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "X-Frame-Options",
          "value": "DENY"
        },
        {
          "key": "X-Content-Type-Options", 
          "value": "nosniff"
        },
        {
          "key": "Referrer-Policy",
          "value": "strict-origin-when-cross-origin"
        },
        {
          "key": "Permissions-Policy",
          "value": "camera=(), microphone=(), geolocation=(), interest-cohort=()"
        }
      ]
    }
  ],
  "redirects": [
    {
      "source": "/",
      "destination": "/dashboard",
      "permanent": false
    }
  ]
}
```

### Step 2: Update Environment Configuration

Create `dashboard/.env.example`:

```env
# API Configuration
NEXT_PUBLIC_API_BASE_URL=https://your-app.railway.app
NEXT_PUBLIC_API_TIMEOUT=30000

# Application Configuration
NEXT_PUBLIC_APP_NAME="Phishing Shield"
NEXT_PUBLIC_APP_VERSION="1.0.0"

# Feature Flags
NEXT_PUBLIC_ENABLE_DEMO_MODE=true
NEXT_PUBLIC_ENABLE_ANALYTICS=false
NEXT_PUBLIC_ENABLE_ERROR_REPORTING=false

# Security
NEXT_PUBLIC_CSP_NONCE=""

# Development
NEXT_PUBLIC_DEBUG_MODE=false
```

### Step 3: Configure API Base URL

Update your dashboard configuration to use environment variables. Check if you have a config file:

```typescript
// dashboard/src/config/api.ts
export const API_CONFIG = {
  baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8081',
  timeout: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT || '30000'),
  endpoints: {
    scan: '/scan',
    safeOpen: '/safe-open',
    health: '/healthz',
    analyze: '/analyze',
    recentScans: '/api/scans',
    dashboardKpis: '/api/dashboard/kpis'
  }
} as const;
```

### Step 4: Vercel Deployment

1. **Login to Vercel**:
   ```bash
   vercel login
   ```

2. **Deploy from dashboard directory**:
   ```bash
   cd dashboard/
   vercel
   ```

3. **Set environment variables** (via Vercel dashboard or CLI):

   **Production Environment Variables:**
   ```bash
   # Set your Railway server URL
   vercel env add NEXT_PUBLIC_API_BASE_URL production
   # Enter: https://your-app.railway.app
   
   # Optional: Set API timeout
   vercel env add NEXT_PUBLIC_API_TIMEOUT production  
   # Enter: 30000
   
   # App Configuration
   vercel env add NEXT_PUBLIC_APP_NAME production
   # Enter: "Phishing Shield"
   
   vercel env add NEXT_PUBLIC_ENABLE_DEMO_MODE production
   # Enter: true
   ```

4. **Deploy to production**:
   ```bash
   vercel --prod
   ```

### Step 5: Update Server CORS Settings

After getting your Vercel domain, update Railway environment variables:

```bash
# Update CORS to include your Vercel domain
railway variables set CORS_ORIGINS="https://your-dashboard.vercel.app,https://your-custom-domain.com"
```

---

## 🔧 Part 3: Post-Deployment Configuration

### Update Server Environment Variables

Go to your Railway dashboard and ensure these variables are set:

```env
NODE_ENV=production
PORT=3000
CORS_ORIGINS=https://your-dashboard.vercel.app
API_BASE_URL=https://your-app.railway.app
LOG_LEVEL=info
PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
```

### Update Dashboard Environment Variables

In your Vercel dashboard, set:

```env
NEXT_PUBLIC_API_BASE_URL=https://your-app.railway.app
NEXT_PUBLIC_APP_NAME="Phishing Shield"
NEXT_PUBLIC_ENABLE_DEMO_MODE=true
```

### Domain Configuration (Optional)

#### Custom Domain for Railway:
1. Go to Railway dashboard → Your project → Settings → Domains
2. Add your custom domain
3. Configure DNS records as shown

#### Custom Domain for Vercel:
1. Go to Vercel dashboard → Your project → Settings → Domains  
2. Add your custom domain
3. Configure DNS records as shown

---

## 🧪 Part 4: Testing Deployment

### Test Server Endpoints:

```bash
# Health check
curl https://your-app.railway.app/healthz

# API documentation  
curl https://your-app.railway.app/docs

# Test scan endpoint
curl -X POST https://your-app.railway.app/scan \
  -H "Content-Type: application/json" \
  -d '{"links":["https://example.com"]}'
```

### Test Dashboard:

1. Visit `https://your-dashboard.vercel.app`
2. Test the demo mailbox functionality
3. Verify API connections in browser dev tools
4. Test the phishing analysis features

---

## 📋 Part 5: Environment Variables Summary

### Railway (Server) Environment Variables:

```env
NODE_ENV=production
PORT=3000
CORS_ORIGINS=https://your-dashboard.vercel.app
API_BASE_URL=https://your-app.railway.app
LOG_LEVEL=info
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
ANALYSIS_RATE_LIMIT_MAX=20
REQUEST_TIMEOUT=30000
PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=false
```

### Vercel (Dashboard) Environment Variables:

```env
NEXT_PUBLIC_API_BASE_URL=https://your-app.railway.app
NEXT_PUBLIC_API_TIMEOUT=30000
NEXT_PUBLIC_APP_NAME="Phishing Shield"
NEXT_PUBLIC_ENABLE_DEMO_MODE=true
```

---

## 🚨 Troubleshooting

### Common Railway Issues:

1. **Playwright Dependencies**: The Dockerfile includes all required Debian packages
2. **Build Failures**: Ensure `npm run build` works locally
3. **Port Issues**: Railway automatically sets PORT, don't hardcode it
4. **Memory Issues**: Upgrade to higher Railway plan if needed

### Common Vercel Issues:

1. **API Connection**: Verify NEXT_PUBLIC_API_BASE_URL is correct
2. **CORS Errors**: Ensure Railway CORS_ORIGINS includes Vercel domain
3. **Build Failures**: Check Node.js version compatibility

### Health Checks:

- **Server**: `GET /healthz` should return `200 OK`
- **Dashboard**: Should load without console errors
- **API Integration**: Demo mailbox should work end-to-end

---

## 🎉 Deployment Complete!

Your Phishing Shield application is now deployed:

- **🔧 Server API**: `https://your-app.railway.app`
- **🌐 Dashboard**: `https://your-dashboard.vercel.app` 
- **📚 API Docs**: `https://your-app.railway.app/docs`

Both services are production-ready with proper security headers, CORS configuration, and environment-specific settings.