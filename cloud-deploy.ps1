# Cloud Deployment Script for Railway + Vercel
# PowerShell version for Windows

param(
    [Parameter(Position=0)]
    [ValidateSet("server", "dashboard", "both")]
    [string]$Target = "both",
    
    [switch]$SetupOnly = $false,
    [switch]$EnvOnly = $false,
    [switch]$StatusOnly = $false
)

$ErrorActionPreference = "Stop"

Write-Host "🚀 Phishing Shield Cloud Deployment" -ForegroundColor Cyan
Write-Host "Railway (Server) + Vercel (Dashboard)" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan

# Check if CLI tools are installed
function Test-Prerequisites {
    Write-Host "📋 Checking prerequisites..." -ForegroundColor Yellow

    try {
        railway --version | Out-Null
        Write-Host "✅ Railway CLI found" -ForegroundColor Green
    } catch {
        Write-Host "❌ Railway CLI not found. Install with:" -ForegroundColor Red
        Write-Host "   npm install -g @railway/cli" -ForegroundColor White
        exit 1
    }

    try {
        vercel --version | Out-Null
        Write-Host "✅ Vercel CLI found" -ForegroundColor Green
    } catch {
        Write-Host "❌ Vercel CLI not found. Install with:" -ForegroundColor Red
        Write-Host "   npm install -g vercel" -ForegroundColor White
        exit 1
    }
}

# Deploy server to Railway
function Deploy-Server {
    Write-Host "🚂 Deploying Server to Railway..." -ForegroundColor Cyan
    
    Set-Location server/
    
    Write-Host "🔐 Railway authentication..."
    try {
        railway whoami | Out-Null
        Write-Host "✅ Already logged in to Railway" -ForegroundColor Green
    } catch {
        Write-Host "🔐 Logging into Railway..."
        railway login
    }
    
    Write-Host "🔗 Setting up Railway project..."
    railway init --name "phishing-shield-api"
    
    if (-not $SetupOnly) {
        Write-Host "⚙️ Setting environment variables..." -ForegroundColor Yellow
        
        # Core configuration
        railway variables set NODE_ENV=production
        railway variables set PORT=8080
        railway variables set LOG_LEVEL=info
        
        # Rate limiting
        railway variables set RATE_LIMIT_WINDOW_MS=900000
        railway variables set RATE_LIMIT_MAX_REQUESTS=100
        railway variables set ANALYSIS_RATE_LIMIT_MAX=20
        
        # Performance
        railway variables set REQUEST_TIMEOUT=30000
        railway variables set KEEPALIVE_TIMEOUT=65000
        
        # Playwright configuration
        railway variables set PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
        railway variables set PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=false
        railway variables set DOCKER_CONTAINER=true
        
        Write-Host "🚀 Deploying to Railway..."
        railway up --detach
        
        Write-Host "⏳ Getting Railway domain..."
        Start-Sleep 10
        $railwayUrl = railway domain
        
        if ($railwayUrl) {
            Write-Host "✅ Server deployed: $railwayUrl" -ForegroundColor Green
            
            # Test health endpoint
            Write-Host "🧪 Testing health endpoint..."
            try {
                $response = Invoke-WebRequest "$railwayUrl/healthz" -TimeoutSec 30
                if ($response.StatusCode -eq 200) {
                    Write-Host "✅ Health check passed" -ForegroundColor Green
                }
            } catch {
                Write-Host "⚠️ Health check failed, server may still be starting..." -ForegroundColor Yellow
            }
            
            return $railwayUrl
        } else {
            Write-Host "❌ Failed to get Railway domain" -ForegroundColor Red
            exit 1
        }
    }
    
    Set-Location ..
}

# Deploy dashboard to Vercel
function Deploy-Dashboard {
    param($ServerUrl)
    
    Write-Host "🌐 Deploying Dashboard to Vercel..." -ForegroundColor Cyan
    
    Set-Location dashboard/
    
    Write-Host "🔐 Vercel authentication..."
    try {
        vercel whoami | Out-Null
        Write-Host "✅ Already logged in to Vercel" -ForegroundColor Green
    } catch {
        Write-Host "🔐 Logging into Vercel..."
        vercel login
    }
    
    Write-Host "🔗 Setting up Vercel project..."
    vercel --confirm
    
    if (-not $SetupOnly -and $ServerUrl) {
        Write-Host "⚙️ Setting environment variables..." -ForegroundColor Yellow
        
        # API configuration
        echo $ServerUrl | vercel env add NEXT_PUBLIC_API_BASE_URL production
        echo "30000" | vercel env add NEXT_PUBLIC_API_TIMEOUT production
        
        # App configuration  
        echo "Phishing Shield" | vercel env add NEXT_PUBLIC_APP_NAME production
        echo "1.0.0" | vercel env add NEXT_PUBLIC_APP_VERSION production
        
        # Feature flags
        echo "true" | vercel env add NEXT_PUBLIC_ENABLE_DEMO_MODE production
        echo "false" | vercel env add NEXT_PUBLIC_DEBUG_MODE production
        
        Write-Host "🚀 Deploying to Vercel..."
        $vercelOutput = vercel --prod --confirm --force
        
        $vercelUrl = ($vercelOutput | Select-String -Pattern "https://.*\.vercel\.app").Matches.Value | Select-Object -First 1
        
        if ($vercelUrl) {
            Write-Host "✅ Dashboard deployed: $vercelUrl" -ForegroundColor Green
            return $vercelUrl
        } else {
            Write-Host "❌ Failed to get Vercel URL" -ForegroundColor Red
            exit 1
        }
    }
    
    Set-Location ..
}

# Update CORS settings
function Update-CORS {
    param($DashboardUrl)
    
    if ($DashboardUrl) {
        Write-Host "🔧 Updating CORS settings..." -ForegroundColor Yellow
        Set-Location server/
        railway variables set CORS_ORIGINS="$DashboardUrl"
        Set-Location ..
        Write-Host "✅ CORS updated" -ForegroundColor Green
    }
}

# Show deployment status
function Show-Status {
    Write-Host "📊 Deployment Status:" -ForegroundColor Cyan
    
    # Railway status
    Write-Host ""
    Write-Host "🚂 Railway (Server):" -ForegroundColor Yellow
    Set-Location server/
    try {
        $railwayUrl = railway domain
        Write-Host "   URL: $railwayUrl" -ForegroundColor White
        Write-Host "   Status: " -NoNewline -ForegroundColor White
        
        $response = Invoke-WebRequest "$railwayUrl/healthz" -TimeoutSec 10
        if ($response.StatusCode -eq 200) {
            Write-Host "✅ Healthy" -ForegroundColor Green
        }
    } catch {
        Write-Host "❌ Not healthy" -ForegroundColor Red
    }
    Set-Location ..
    
    # Vercel status
    Write-Host ""
    Write-Host "🌐 Vercel (Dashboard):" -ForegroundColor Yellow
    Set-Location dashboard/
    try {
        vercel ls | Select-String -Pattern "https://.*\.vercel\.app" | ForEach-Object {
            Write-Host "   URL: $($_.Matches.Value)" -ForegroundColor White
        }
    } catch {
        Write-Host "   No deployments found" -ForegroundColor Red
    }
    Set-Location ..
}

# Main deployment logic
function Main {
    Test-Prerequisites
    
    if ($StatusOnly) {
        Show-Status
        return
    }
    
    if ($EnvOnly) {
        Write-Host "⚙️ Environment variables only mode" -ForegroundColor Yellow
        
        if ($Target -eq "server" -or $Target -eq "both") {
            Set-Location server/
            Write-Host "Setting Railway environment variables..."
            railway variables set NODE_ENV=production
            railway variables set PORT=8080
            railway variables set LOG_LEVEL=info
            Set-Location ..
        }
        
        if ($Target -eq "dashboard" -or $Target -eq "both") {
            Set-Location dashboard/
            Write-Host "Setting Vercel environment variables..."
            $serverUrl = Read-Host "Enter your Railway server URL"
            echo $serverUrl | vercel env add NEXT_PUBLIC_API_BASE_URL production
            Set-Location ..
        }
        
        return
    }
    
    $railwayUrl = $null
    $vercelUrl = $null
    
    # Deploy server
    if ($Target -eq "server" -or $Target -eq "both") {
        $railwayUrl = Deploy-Server
    }
    
    # Deploy dashboard
    if ($Target -eq "dashboard" -or $Target -eq "both") {
        if (-not $railwayUrl -and $Target -eq "dashboard") {
            $railwayUrl = Read-Host "Enter your Railway server URL for dashboard configuration"
        }
        $vercelUrl = Deploy-Dashboard -ServerUrl $railwayUrl
    }
    
    # Update CORS if both deployed
    if ($railwayUrl -and $vercelUrl) {
        Update-CORS -DashboardUrl $vercelUrl
    }
    
    # Show final status
    Write-Host ""
    Write-Host "🎉 Deployment Complete!" -ForegroundColor Green
    Write-Host "========================" -ForegroundColor Green
    
    if ($railwayUrl) {
        Write-Host "🔧 Server API: $railwayUrl" -ForegroundColor Cyan
        Write-Host "📚 API Docs: $railwayUrl/docs" -ForegroundColor Cyan
    }
    
    if ($vercelUrl) {
        Write-Host "🌐 Dashboard: $vercelUrl" -ForegroundColor Cyan
    }
    
    Write-Host ""
    Write-Host "🧪 Test commands:" -ForegroundColor Yellow
    if ($railwayUrl) {
        Write-Host "   Invoke-WebRequest $railwayUrl/healthz" -ForegroundColor White
    }
    if ($vercelUrl) {
        Write-Host "   Start-Process $vercelUrl" -ForegroundColor White
    }
}

# Run main function with error handling
try {
    Main
} catch {
    Write-Host ""
    Write-Host "❌ Deployment failed: $_" -ForegroundColor Red
    Write-Host "💡 Try running with specific target: .\cloud-deploy.ps1 server" -ForegroundColor Yellow
    exit 1
}