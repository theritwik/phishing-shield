# Multi-stage build for optimized Playwright-based phishing detection
FROM mcr.microsoft.com/playwright:v1.46.0-jammy as builder

# Set build environment
ENV NODE_ENV=production
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1

WORKDIR /build

# Copy package files for dependency caching
COPY package*.json tsconfig.json ./

# Install ALL dependencies (including devDependencies for build)
RUN npm ci --include=dev

# Copy source code
COPY src/ ./src/

# Build TypeScript to JavaScript
RUN npm run build

# Production stage - minimal runtime image
FROM mcr.microsoft.com/playwright:v1.46.0-jammy as runtime

# Production environment variables
ENV NODE_ENV=production
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
ENV DOCKER_CONTAINER=true
ENV PORT=8080

# Create app directory
WORKDIR /app

# Create non-root user early for security
RUN groupadd -r phishingshield && \
    useradd -r -g phishingshield -G audio,video phishingshield && \
    mkdir -p /home/phishingshield/.cache /home/phishingshield/tmp && \
    chown -R phishingshield:phishingshield /home/phishingshield && \
    chown -R phishingshield:phishingshield /app

# Copy package files for production dependencies only
COPY package*.json ./

# Install only production dependencies
RUN npm ci --only=production --no-audit --no-fund && \
    npm cache clean --force

# Copy built application from builder stage
COPY --from=builder /build/dist ./dist

# Set ownership for non-root user
RUN chown -R phishingshield:phishingshield /app

# Switch to non-root user
USER phishingshield

# Expose port 8080 as requested
EXPOSE 8080

# Add health check for container orchestration
HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
    CMD node -e "const http=require('http');const options={hostname:'localhost',port:process.env.PORT||8080,path:'/health',timeout:8000};const req=http.request(options,(res)=>{process.exit(res.statusCode===200?0:1);});req.on('error',()=>process.exit(1));req.on('timeout',()=>process.exit(1));req.setTimeout(8000);req.end();"

# Start the application
CMD ["node", "dist/index.js"]

# Add labels for better container management
LABEL org.opencontainers.image.title="Phishing Shield API"
LABEL org.opencontainers.image.description="Unified phishing detection system with Playwright sandbox"
LABEL org.opencontainers.image.version="1.0.0"
LABEL org.opencontainers.image.authors="Phishing Shield Team"
LABEL org.opencontainers.image.source="https://github.com/username/phishing-shield"