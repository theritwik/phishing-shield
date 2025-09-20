import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { config } from 'dotenv';

// Import utilities and middleware
import { logger, requestLogger } from '@/utils/logger.js';
import { 
  errorHandler, 
  notFoundHandler, 
  validationErrorHandler, 
  rateLimitHandler, 
  asyncHandler 
} from '@/middleware/error.js';

// Import route handlers
import { scanHandler, safeOpenHandler } from '@/routes/analysis.js';
import { healthCheckHandler } from '@/routes/health.js';
import { analyzeHandler, getRecentScansHandler, getDashboardKPIsHandler } from '@/routes/unified.js';

// Load environment variables
config();

const app = express();

// Trust proxy for accurate IP addresses behind reverse proxies
app.set('trust proxy', 1);

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"]
    }
  },
  crossOriginEmbedderPolicy: false,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
}));

// CORS configuration
const corsOptions = {
  origin: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Origin', 'X-Requested-With'],
  maxAge: 86400 // 24 hours
};

app.use(cors(corsOptions));

// Body parsing middleware
app.use(express.json({ 
  limit: '1mb',
  type: ['application/json', 'text/plain']
}));
app.use(express.urlencoded({ 
  extended: true, 
  limit: '1mb' 
}));

// Request logging
app.use(requestLogger);

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'production' ? 100 : 1000, // limit each IP
  message: rateLimitHandler,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler
});

app.use(limiter);

// Special rate limiting for analysis endpoints (more restrictive)
const analysisLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: process.env.NODE_ENV === 'production' ? 20 : 100,
  message: rateLimitHandler,
  handler: rateLimitHandler,
  skip: (req) => {
    // Skip rate limiting for health checks and OpenAPI docs
    return req.path === '/healthz' || req.path === '/openapi.json';
  }
});

// Routes
app.get('/health', asyncHandler(healthCheckHandler));
app.get('/healthz', asyncHandler(healthCheckHandler));

// Analysis routes with stricter rate limiting
app.post('/scan', analysisLimiter, asyncHandler(scanHandler));
app.get('/safe-open', analysisLimiter, asyncHandler(safeOpenHandler));

// Unified analyzer routes
app.post('/analyze', analysisLimiter, asyncHandler(analyzeHandler));
app.get('/api/scans', asyncHandler(getRecentScansHandler));
app.get('/api/dashboard/kpis', asyncHandler(getDashboardKPIsHandler));

// OpenAPI documentation
app.get('/openapi.json', asyncHandler(async (_req, res) => {
  try {
    const { generateOpenAPISpec } = await import('@/utils/openapi.js');
    const spec = generateOpenAPISpec();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'public, max-age=300'); // Cache for 5 minutes
    res.json(spec);
  } catch (error) {
    logger.error('Failed to generate OpenAPI spec', { error });
    res.status(500).json({ 
      error: 'Internal Server Error',
      message: 'Failed to generate API documentation',
      timestamp: new Date().toISOString()
    });
  }
}));

// API documentation UI (serves Swagger UI)
app.get('/docs', (_req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Phishing Shield API Documentation</title>
      <link rel="stylesheet" type="text/css" href="https://unpkg.com/swagger-ui-dist@5.9.0/swagger-ui.css" />
      <link rel="icon" type="image/png" href="https://unpkg.com/swagger-ui-dist@5.9.0/favicon-32x32.png" sizes="32x32" />
      <style>
        html { box-sizing: border-box; overflow: -moz-scrollbars-vertical; overflow-y: scroll; }
        *, *:before, *:after { box-sizing: inherit; }
        body { margin:0; background: #fafafa; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
        .swagger-ui .topbar { background-color: #1f2937; border-bottom: 3px solid #059669; }
        .swagger-ui .topbar .topbar-wrapper { max-width: none; }
        .swagger-ui .topbar .topbar-wrapper .link { color: #fff; }
        .swagger-ui .info .title { color: #1f2937; font-size: 2.5rem; }
        .swagger-ui .info .description { color: #4b5563; line-height: 1.6; }
        .swagger-ui .opblock.opblock-post { border-color: #059669; }
        .swagger-ui .opblock.opblock-post .opblock-summary-method { background: #059669; }
        .swagger-ui .opblock.opblock-get { border-color: #3b82f6; }
        .swagger-ui .opblock.opblock-get .opblock-summary-method { background: #3b82f6; }
        .swagger-ui .btn.authorize { background-color: #059669; border-color: #059669; }
        .swagger-ui .btn.authorize:hover { background-color: #047857; border-color: #047857; }
        .custom-header {
          background: linear-gradient(135deg, #1f2937 0%, #059669 100%);
          color: white;
          padding: 1rem 2rem;
          text-align: center;
          margin-bottom: 2rem;
        }
        .custom-header h1 {
          margin: 0;
          font-size: 2rem;
          font-weight: 700;
        }
        .custom-header p {
          margin: 0.5rem 0 0 0;
          opacity: 0.9;
          font-size: 1.1rem;
        }
        .risk-indicators {
          display: flex;
          justify-content: center;
          gap: 2rem;
          margin: 1rem 0;
          font-size: 0.9rem;
        }
        .risk-indicator {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.5rem 1rem;
          border-radius: 0.5rem;
          background: rgba(255,255,255,0.1);
        }
      </style>
    </head>
    <body>
      <div class="custom-header">
        <h1>🛡️ Phishing Shield API</h1>
        <p>AI-Powered Email Security & Threat Detection</p>
        <div class="risk-indicators">
          <div class="risk-indicator">🟢 Green: Safe (0.0-0.3)</div>
          <div class="risk-indicator">🟡 Yellow: Suspicious (0.3-0.7)</div>
          <div class="risk-indicator">🔴 Red: Dangerous (0.7-1.0)</div>
        </div>
      </div>
      <div id="swagger-ui"></div>
      <script src="https://unpkg.com/swagger-ui-dist@5.9.0/swagger-ui-bundle.js"></script>
      <script src="https://unpkg.com/swagger-ui-dist@5.9.0/swagger-ui-standalone-preset.js"></script>
      <script>
        window.onload = function() {
          const ui = SwaggerUIBundle({
            url: '/openapi.json',
            dom_id: '#swagger-ui',
            deepLinking: true,
            presets: [
              SwaggerUIBundle.presets.apis,
              SwaggerUIStandalonePreset
            ],
            plugins: [
              SwaggerUIBundle.plugins.DownloadUrl
            ],
            layout: "StandaloneLayout",
            defaultModelsExpandDepth: 2,
            defaultModelExpandDepth: 2,
            defaultModelRendering: 'example',
            displayRequestDuration: true,
            docExpansion: 'list',
            filter: false,
            showExtensions: true,
            showCommonExtensions: true,
            tryItOutEnabled: true,
            requestInterceptor: function(request) {
              // Add custom headers or modify requests here if needed
              request.headers['Accept'] = 'application/json';
              return request;
            },
            responseInterceptor: function(response) {
              // Log responses for debugging if needed
              if (response.status >= 400) {
                console.warn('API Error Response:', response);
              }
              return response;
            }
          });
        };
      </script>
    </body>
    </html>
  `);
});

// Error handling middleware (must be last)
app.use(validationErrorHandler);
app.use(errorHandler);
app.use(notFoundHandler);

export default app;