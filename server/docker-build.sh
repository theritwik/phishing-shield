#!/bin/bash

# Phishing Shield Docker Build & Deploy Script
# Usage: ./docker-build.sh [--push] [--deploy] [--tag TAG_NAME]

set -e

# Configuration
IMAGE_NAME="phishing-shield-api"
REGISTRY="your-registry.com" # Change to your container registry
DEFAULT_TAG="latest"
DOCKERFILE="Dockerfile"

# Parse command line arguments
PUSH=false
DEPLOY=false
TAG=$DEFAULT_TAG

while [[ $# -gt 0 ]]; do
  case $1 in
    --push)
      PUSH=true
      shift
      ;;
    --deploy)
      DEPLOY=true
      shift
      ;;
    --tag)
      TAG="$2"
      shift 2
      ;;
    *)
      echo "Unknown option $1"
      echo "Usage: $0 [--push] [--deploy] [--tag TAG_NAME]"
      exit 1
      ;;
  esac
done

echo "🛡️ Building Phishing Shield API Docker Image"
echo "----------------------------------------"

# Get version from package.json
VERSION=$(node -pe "require('./package.json').version")
echo "📦 Package version: $VERSION"

# Build multi-platform image
echo "🔨 Building Docker image..."
docker build \
  --platform linux/amd64,linux/arm64 \
  -t $IMAGE_NAME:$TAG \
  -t $IMAGE_NAME:$VERSION \
  -t $IMAGE_NAME:latest \
  -f $DOCKERFILE \
  . \
  --progress=plain

echo "✅ Build completed successfully!"

# Show image size
echo "📊 Image size:"
docker images $IMAGE_NAME:$TAG --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}"

# Run security scan (if available)
if command -v docker-bench-security &> /dev/null; then
  echo "🔒 Running security scan..."
  docker run --rm -it --net host --pid host --userns host --cap-add audit_control \
    -e DOCKER_CONTENT_TRUST=$DOCKER_CONTENT_TRUST \
    -v /etc:/etc:ro \
    -v /var/lib:/var/lib:ro \
    -v /var/run/docker.sock:/var/run/docker.sock:ro \
    --label docker_bench_security \
    docker/docker-bench-security
fi

# Push to registry if requested
if [ "$PUSH" = true ]; then
  echo "📤 Pushing to registry..."
  docker push $REGISTRY/$IMAGE_NAME:$TAG
  docker push $REGISTRY/$IMAGE_NAME:$VERSION
  docker push $REGISTRY/$IMAGE_NAME:latest
  echo "✅ Push completed!"
fi

# Deploy if requested
if [ "$DEPLOY" = true ]; then
  echo "🚀 Deploying with Docker Compose..."
  
  # Stop existing containers
  docker-compose down --remove-orphans
  
  # Pull latest images (if pushing to registry)
  if [ "$PUSH" = true ]; then
    docker-compose pull
  fi
  
  # Start services
  docker-compose up -d
  
  # Wait for health check
  echo "⏳ Waiting for health check..."
  timeout=60
  count=0
  
  while [ $count -lt $timeout ]; do
    if docker-compose ps | grep -q "healthy"; then
      echo "✅ Service is healthy and ready!"
      break
    fi
    echo "Waiting... ($count/$timeout)"
    sleep 2
    count=$((count + 2))
  done
  
  if [ $count -ge $timeout ]; then
    echo "❌ Health check timeout. Check logs:"
    docker-compose logs phishing-shield-api
    exit 1
  fi
  
  # Show running containers
  echo "📋 Running containers:"
  docker-compose ps
  
  echo "🎉 Deployment completed successfully!"
  echo "🌐 API available at: http://localhost:8080"
  echo "📚 API docs: http://localhost:8080/api/docs"
fi

# Test the image
echo "🧪 Running quick test..."
docker run --rm -d --name test-container -p 8081:8080 $IMAGE_NAME:$TAG

# Wait a few seconds for startup
sleep 5

# Test health endpoint
if curl -f http://localhost:8081/health > /dev/null 2>&1; then
  echo "✅ Health check passed!"
else
  echo "❌ Health check failed!"
  docker logs test-container
fi

# Cleanup test container
docker stop test-container > /dev/null 2>&1 || true

echo ""
echo "🎯 Build Summary:"
echo "  Image: $IMAGE_NAME:$TAG"
echo "  Version: $VERSION"
echo "  Size: $(docker images $IMAGE_NAME:$TAG --format '{{.Size}}')"
echo "  Platform: linux/amd64, linux/arm64"
echo "  Push: $PUSH"
echo "  Deploy: $DEPLOY"

echo ""
echo "🚀 Next steps:"
echo "  • Test: docker run -p 8080:8080 $IMAGE_NAME:$TAG"
echo "  • Deploy: docker-compose up -d"
echo "  • Push: $0 --push --tag production"
echo "  • Full deploy: $0 --push --deploy --tag production"