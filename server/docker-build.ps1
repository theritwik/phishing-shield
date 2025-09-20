# Phishing Shield Docker Build & Deploy Script (PowerShell)
# Usage: .\docker-build.ps1 [-Push] [-Deploy] [-Tag "TAG_NAME"]

param(
    [switch]$Push = $false,
    [switch]$Deploy = $false,
    [string]$Tag = "latest",
    [string]$Registry = "your-registry.com"
)

$ErrorActionPreference = "Stop"

# Configuration
$ImageName = "phishing-shield-api"
$Dockerfile = "Dockerfile"

Write-Host "🛡️ Building Phishing Shield API Docker Image" -ForegroundColor Cyan
Write-Host "----------------------------------------" -ForegroundColor Cyan

# Get version from package.json
try {
    $packageJson = Get-Content "package.json" | ConvertFrom-Json
    $Version = $packageJson.version
    Write-Host "📦 Package version: $Version" -ForegroundColor Green
} catch {
    Write-Host "❌ Could not read package.json" -ForegroundColor Red
    exit 1
}

# Build Docker image
Write-Host "🔨 Building Docker image..." -ForegroundColor Yellow
try {
    docker build `
        -t "${ImageName}:${Tag}" `
        -t "${ImageName}:${Version}" `
        -t "${ImageName}:latest" `
        -f $Dockerfile `
        . `
        --progress=plain

    Write-Host "✅ Build completed successfully!" -ForegroundColor Green
} catch {
    Write-Host "❌ Docker build failed: $_" -ForegroundColor Red
    exit 1
}

# Show image size
Write-Host "📊 Image size:" -ForegroundColor Cyan
docker images "${ImageName}:${Tag}" --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}"

# Push to registry if requested
if ($Push) {
    Write-Host "📤 Pushing to registry..." -ForegroundColor Yellow
    try {
        docker tag "${ImageName}:${Tag}" "${Registry}/${ImageName}:${Tag}"
        docker tag "${ImageName}:${Version}" "${Registry}/${ImageName}:${Version}" 
        docker tag "${ImageName}:latest" "${Registry}/${ImageName}:latest"
        
        docker push "${Registry}/${ImageName}:${Tag}"
        docker push "${Registry}/${ImageName}:${Version}"
        docker push "${Registry}/${ImageName}:latest"
        
        Write-Host "✅ Push completed!" -ForegroundColor Green
    } catch {
        Write-Host "❌ Push failed: $_" -ForegroundColor Red
        exit 1
    }
}

# Deploy if requested
if ($Deploy) {
    Write-Host "🚀 Deploying with Docker Compose..." -ForegroundColor Yellow
    
    try {
        # Stop existing containers
        docker-compose down --remove-orphans
        
        # Pull latest images if pushing to registry
        if ($Push) {
            docker-compose pull
        }
        
        # Start services
        docker-compose up -d
        
        # Wait for health check
        Write-Host "⏳ Waiting for health check..." -ForegroundColor Yellow
        $timeout = 60
        $count = 0
        
        while ($count -lt $timeout) {
            $healthStatus = docker-compose ps --format json | ConvertFrom-Json | Where-Object { $_.Health -eq "healthy" }
            if ($healthStatus) {
                Write-Host "✅ Service is healthy and ready!" -ForegroundColor Green
                break
            }
            Write-Host "Waiting... ($count/$timeout)" -ForegroundColor Yellow
            Start-Sleep 2
            $count += 2
        }
        
        if ($count -ge $timeout) {
            Write-Host "❌ Health check timeout. Check logs:" -ForegroundColor Red
            docker-compose logs phishing-shield-api
            exit 1
        }
        
        # Show running containers
        Write-Host "📋 Running containers:" -ForegroundColor Cyan
        docker-compose ps
        
        Write-Host "🎉 Deployment completed successfully!" -ForegroundColor Green
        Write-Host "🌐 API available at: http://localhost:8080" -ForegroundColor Cyan
        Write-Host "📚 API docs: http://localhost:8080/api/docs" -ForegroundColor Cyan
        
    } catch {
        Write-Host "❌ Deployment failed: $_" -ForegroundColor Red
        exit 1
    }
}

# Test the image
Write-Host "🧪 Running quick test..." -ForegroundColor Yellow
try {
    $testContainer = docker run --rm -d --name test-container -p 8081:8080 "${ImageName}:${Tag}"
    
    # Wait for startup
    Start-Sleep 5
    
    # Test health endpoint
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:8081/health" -TimeoutSec 10
        if ($response.StatusCode -eq 200) {
            Write-Host "✅ Health check passed!" -ForegroundColor Green
        } else {
            Write-Host "❌ Health check failed with status: $($response.StatusCode)" -ForegroundColor Red
        }
    } catch {
        Write-Host "❌ Health check failed: $_" -ForegroundColor Red
        docker logs test-container
    }
    
    # Cleanup test container
    docker stop test-container | Out-Null
    
} catch {
    Write-Host "❌ Test failed: $_" -ForegroundColor Red
}

Write-Host ""
Write-Host "🎯 Build Summary:" -ForegroundColor Cyan
Write-Host "  Image: ${ImageName}:${Tag}" -ForegroundColor White
Write-Host "  Version: $Version" -ForegroundColor White
$imageSize = docker images "${ImageName}:${Tag}" --format "{{.Size}}"
Write-Host "  Size: $imageSize" -ForegroundColor White
Write-Host "  Push: $Push" -ForegroundColor White
Write-Host "  Deploy: $Deploy" -ForegroundColor White

Write-Host ""
Write-Host "🚀 Next steps:" -ForegroundColor Cyan
Write-Host "  • Test: docker run -p 8080:8080 ${ImageName}:${Tag}" -ForegroundColor Yellow
Write-Host "  • Deploy: docker-compose up -d" -ForegroundColor Yellow
Write-Host "  • Push: .\docker-build.ps1 -Push -Tag production" -ForegroundColor Yellow
Write-Host "  • Full deploy: .\docker-build.ps1 -Push -Deploy -Tag production" -ForegroundColor Yellow