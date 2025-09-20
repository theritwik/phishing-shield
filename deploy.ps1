# Phishing Shield Full Stack Deployment Script (PowerShell)
# Usage: .\deploy.ps1 [-Build] [-Logs] [-Down] [-Clean]

param(
    [switch]$Build = $false,
    [switch]$Logs = $false,
    [switch]$Down = $false,
    [switch]$Clean = $false
)

$ErrorActionPreference = "Stop"

# Configuration
$ComposeFile = "docker-compose.yml"
$ProjectName = "phishing-shield"

Write-Host "🛡️ Phishing Shield Deployment Manager" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

# Function to check if Docker is running
function Test-Docker {
    try {
        docker info | Out-Null
        Write-Host "✅ Docker is running" -ForegroundColor Green
        return $true
    }
    catch {
        Write-Host "❌ Docker is not running. Please start Docker first." -ForegroundColor Red
        exit 1
    }
}

# Function to check if required files exist
function Test-Requirements {
    $missingFiles = @()
    
    if (-not (Test-Path $ComposeFile)) {
        $missingFiles += $ComposeFile
    }
    
    if (-not (Test-Path "server\Dockerfile")) {
        $missingFiles += "server\Dockerfile"
    }
    
    if (-not (Test-Path "dashboard\Dockerfile")) {
        $missingFiles += "dashboard\Dockerfile"
    }
    
    if ($missingFiles.Count -gt 0) {
        Write-Host "❌ Missing required files:" -ForegroundColor Red
        $missingFiles | ForEach-Object { Write-Host "  $_" -ForegroundColor Red }
        exit 1
    }
    
    Write-Host "✅ All required files present" -ForegroundColor Green
}

# Function to clean up everything
function Invoke-Cleanup {
    Write-Host "🧹 Cleaning up containers, volumes, and images..." -ForegroundColor Yellow
    
    try {
        # Stop and remove containers
        docker-compose -f $ComposeFile down --remove-orphans --volumes
        
        # Remove project images
        $images = docker images --format "{{.Repository}}:{{.Tag}}" | Where-Object { $_ -match $ProjectName }
        if ($images) {
            $images | ForEach-Object { docker rmi -f $_ }
        }
        
        # Remove dangling images and volumes
        docker system prune -f --volumes
        
        Write-Host "✅ Cleanup completed" -ForegroundColor Green
    }
    catch {
        Write-Host "❌ Cleanup failed: $_" -ForegroundColor Red
        exit 1
    }
}

# Function to build services
function Invoke-Build {
    Write-Host "🔨 Building services..." -ForegroundColor Yellow
    
    try {
        # Build with no cache to ensure fresh builds
        docker-compose -f $ComposeFile build --no-cache --parallel
        Write-Host "✅ Build completed" -ForegroundColor Green
    }
    catch {
        Write-Host "❌ Build failed: $_" -ForegroundColor Red
        exit 1
    }
}

# Function to deploy services
function Invoke-Deploy {
    Write-Host "🚀 Deploying services..." -ForegroundColor Yellow
    
    try {
        # Start services
        docker-compose -f $ComposeFile up -d
        
        Write-Host "⏳ Waiting for services to be healthy..." -ForegroundColor Yellow
        
        # Wait for API health check
        Write-Host "Waiting for API service..." -ForegroundColor Yellow
        $timeout = 120
        $count = 0
        
        do {
            $apiStatus = docker-compose -f $ComposeFile ps | Select-String "phishing-shield-api.*healthy"
            if ($apiStatus) {
                Write-Host "✅ API service is healthy" -ForegroundColor Green
                break
            }
            Write-Host "." -NoNewline -ForegroundColor Yellow
            Start-Sleep 2
            $count += 2
        } while ($count -lt $timeout)
        
        if ($count -ge $timeout) {
            Write-Host "❌ API service failed to become healthy" -ForegroundColor Red
            Write-Host "API logs:" -ForegroundColor Yellow
            docker-compose -f $ComposeFile logs phishing-shield-api
            exit 1
        }
        
        # Wait for Dashboard health check
        Write-Host "Waiting for Dashboard service..." -ForegroundColor Yellow
        $count = 0
        
        do {
            $dashboardStatus = docker-compose -f $ComposeFile ps | Select-String "phishing-shield-dashboard.*healthy"
            if ($dashboardStatus) {
                Write-Host "✅ Dashboard service is healthy" -ForegroundColor Green
                break
            }
            Write-Host "." -NoNewline -ForegroundColor Yellow
            Start-Sleep 2
            $count += 2
        } while ($count -lt $timeout)
        
        if ($count -ge $timeout) {
            Write-Host "❌ Dashboard service failed to become healthy" -ForegroundColor Red
            Write-Host "Dashboard logs:" -ForegroundColor Yellow
            docker-compose -f $ComposeFile logs phishing-shield-dashboard
            exit 1
        }
        
        Write-Host "✅ All services deployed successfully!" -ForegroundColor Green
    }
    catch {
        Write-Host "❌ Deployment failed: $_" -ForegroundColor Red
        exit 1
    }
}

# Function to show service status
function Show-Status {
    Write-Host ""
    Write-Host "📊 Service Status:" -ForegroundColor Cyan
    docker-compose -f $ComposeFile ps
    
    Write-Host ""
    Write-Host "💾 Volume Usage:" -ForegroundColor Cyan
    $volumes = docker volume ls | Select-String $ProjectName
    if ($volumes) {
        $volumes
    } else {
        Write-Host "No volumes found"
    }
    
    Write-Host ""
    Write-Host "🌐 Service URLs:" -ForegroundColor Cyan
    Write-Host "API: http://localhost:8080" -ForegroundColor White
    Write-Host "API Health: http://localhost:8080/health" -ForegroundColor White
    Write-Host "Dashboard: http://localhost:3000" -ForegroundColor White
    Write-Host "Dashboard Health: http://localhost:3000/api/health" -ForegroundColor White
}

# Function to show logs
function Show-Logs {
    Write-Host "📋 Service Logs:" -ForegroundColor Cyan
    docker-compose -f $ComposeFile logs -f --tail=50
}

# Main execution
function Main {
    Test-Docker
    
    if ($Clean) {
        Invoke-Cleanup
        return
    }
    
    if ($Down) {
        Write-Host "⬇️ Stopping services..." -ForegroundColor Yellow
        docker-compose -f $ComposeFile down
        Write-Host "✅ Services stopped" -ForegroundColor Green
        return
    }
    
    Test-Requirements
    
    if ($Build) {
        Invoke-Build
    }
    
    Invoke-Deploy
    Show-Status
    
    if ($Logs) {
        Show-Logs
    } else {
        Write-Host ""
        Write-Host "💡 Tips:" -ForegroundColor Yellow
        Write-Host "• View logs: .\deploy.ps1 -Logs" -ForegroundColor White
        Write-Host "• Stop services: .\deploy.ps1 -Down" -ForegroundColor White
        Write-Host "• Clean everything: .\deploy.ps1 -Clean" -ForegroundColor White
        Write-Host "• Rebuild: .\deploy.ps1 -Build" -ForegroundColor White
    }
}

# Run main function
Main