#!/bin/bash

# Phishing Shield Full Stack Deployment Script
# Usage: ./deploy.sh [--build] [--logs] [--down] [--clean]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
COMPOSE_FILE="docker-compose.yml"
PROJECT_NAME="phishing-shield"

echo -e "${BLUE}🛡️ Phishing Shield Deployment Manager${NC}"
echo "========================================"

# Parse command line arguments
BUILD=false
LOGS=false
DOWN=false
CLEAN=false

while [[ $# -gt 0 ]]; do
  case $1 in
    --build)
      BUILD=true
      shift
      ;;
    --logs)
      LOGS=true
      shift
      ;;
    --down)
      DOWN=true
      shift
      ;;
    --clean)
      CLEAN=true
      shift
      ;;
    *)
      echo -e "${RED}Unknown option $1${NC}"
      echo "Usage: $0 [--build] [--logs] [--down] [--clean]"
      exit 1
      ;;
  esac
done

# Function to check if Docker is running
check_docker() {
  if ! docker info > /dev/null 2>&1; then
    echo -e "${RED}❌ Docker is not running. Please start Docker first.${NC}"
    exit 1
  fi
  echo -e "${GREEN}✅ Docker is running${NC}"
}

# Function to check if required files exist
check_requirements() {
  local missing_files=()
  
  if [[ ! -f "$COMPOSE_FILE" ]]; then
    missing_files+=("$COMPOSE_FILE")
  fi
  
  if [[ ! -f "server/Dockerfile" ]]; then
    missing_files+=("server/Dockerfile")
  fi
  
  if [[ ! -f "dashboard/Dockerfile" ]]; then
    missing_files+=("dashboard/Dockerfile")
  fi
  
  if [[ ${#missing_files[@]} -gt 0 ]]; then
    echo -e "${RED}❌ Missing required files:${NC}"
    printf '%s\n' "${missing_files[@]}"
    exit 1
  fi
  
  echo -e "${GREEN}✅ All required files present${NC}"
}

# Function to clean up everything
cleanup() {
  echo -e "${YELLOW}🧹 Cleaning up containers, volumes, and images...${NC}"
  
  # Stop and remove containers
  docker-compose -f $COMPOSE_FILE down --remove-orphans --volumes
  
  # Remove project images
  docker images --format "table {{.Repository}}:{{.Tag}}" | grep "$PROJECT_NAME" | xargs -r docker rmi -f
  
  # Remove dangling images and volumes
  docker system prune -f --volumes
  
  echo -e "${GREEN}✅ Cleanup completed${NC}"
}

# Function to build services
build_services() {
  echo -e "${YELLOW}🔨 Building services...${NC}"
  
  # Build with no cache to ensure fresh builds
  docker-compose -f $COMPOSE_FILE build --no-cache --parallel
  
  echo -e "${GREEN}✅ Build completed${NC}"
}

# Function to deploy services
deploy_services() {
  echo -e "${YELLOW}🚀 Deploying services...${NC}"
  
  # Start services
  docker-compose -f $COMPOSE_FILE up -d
  
  echo -e "${YELLOW}⏳ Waiting for services to be healthy...${NC}"
  
  # Wait for API health check
  echo "Waiting for API service..."
  timeout=120
  count=0
  
  while [ $count -lt $timeout ]; do
    if docker-compose -f $COMPOSE_FILE ps | grep -q "phishing-shield-api.*healthy"; then
      echo -e "${GREEN}✅ API service is healthy${NC}"
      break
    fi
    echo -n "."
    sleep 2
    count=$((count + 2))
  done
  
  if [ $count -ge $timeout ]; then
    echo -e "${RED}❌ API service failed to become healthy${NC}"
    echo "API logs:"
    docker-compose -f $COMPOSE_FILE logs phishing-shield-api
    exit 1
  fi
  
  # Wait for Dashboard health check
  echo "Waiting for Dashboard service..."
  count=0
  
  while [ $count -lt $timeout ]; do
    if docker-compose -f $COMPOSE_FILE ps | grep -q "phishing-shield-dashboard.*healthy"; then
      echo -e "${GREEN}✅ Dashboard service is healthy${NC}"
      break
    fi
    echo -n "."
    sleep 2
    count=$((count + 2))
  done
  
  if [ $count -ge $timeout ]; then
    echo -e "${RED}❌ Dashboard service failed to become healthy${NC}"
    echo "Dashboard logs:"
    docker-compose -f $COMPOSE_FILE logs phishing-shield-dashboard
    exit 1
  fi
  
  echo -e "${GREEN}✅ All services deployed successfully!${NC}"
}

# Function to show service status
show_status() {
  echo -e "${BLUE}📊 Service Status:${NC}"
  docker-compose -f $COMPOSE_FILE ps
  
  echo -e "\n${BLUE}💾 Volume Usage:${NC}"
  docker volume ls | grep "$PROJECT_NAME" || echo "No volumes found"
  
  echo -e "\n${BLUE}🌐 Service URLs:${NC}"
  echo "API: http://localhost:8080"
  echo "API Health: http://localhost:8080/health"
  echo "Dashboard: http://localhost:3000"
  echo "Dashboard Health: http://localhost:3000/api/health"
}

# Function to show logs
show_logs() {
  echo -e "${BLUE}📋 Service Logs:${NC}"
  docker-compose -f $COMPOSE_FILE logs -f --tail=50
}

# Main execution
main() {
  check_docker
  
  if [ "$CLEAN" = true ]; then
    cleanup
    return
  fi
  
  if [ "$DOWN" = true ]; then
    echo -e "${YELLOW}⬇️ Stopping services...${NC}"
    docker-compose -f $COMPOSE_FILE down
    echo -e "${GREEN}✅ Services stopped${NC}"
    return
  fi
  
  check_requirements
  
  if [ "$BUILD" = true ]; then
    build_services
  fi
  
  deploy_services
  show_status
  
  if [ "$LOGS" = true ]; then
    show_logs
  else
    echo -e "\n${YELLOW}💡 Tips:${NC}"
    echo "• View logs: $0 --logs"
    echo "• Stop services: $0 --down"
    echo "• Clean everything: $0 --clean"
    echo "• Rebuild: $0 --build"
  fi
}

# Run main function
main "$@"