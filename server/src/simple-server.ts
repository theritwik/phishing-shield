import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/healthz', (req, res) => {
  res.status(200).json({ 
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'phishing-shield-api',
    version: '1.0.0'
  });
});

// Simple scan endpoint
app.post('/scan', (req, res) => {
  const { links } = req.body;
  
  if (!links || !Array.isArray(links)) {
    return res.status(400).json({ error: 'Links array is required' });
  }

  // Simple mock response for now
  const results = links.map((link: string) => ({
    url: link,
    riskLevel: 'green',
    score: Math.floor(Math.random() * 30), // 0-30 for green
    analysis: {
      nlp: { suspicious: false, score: 0.1 },
      url: { suspicious: false, score: 0.1 },
      sandbox: { suspicious: false, score: 0.1 }
    },
    timestamp: new Date().toISOString()
  }));

  res.json({
    results,
    summary: {
      totalScanned: links.length,
      highRisk: 0,
      mediumRisk: 0,
      lowRisk: links.length
    }
  });
});

// API documentation endpoint
app.get('/docs', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Phishing Shield API Documentation</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 40px; }
        .endpoint { background: #f5f5f5; padding: 20px; margin: 20px 0; border-radius: 8px; }
        .method { color: #007bff; font-weight: bold; }
      </style>
    </head>
    <body>
      <h1>🛡️ Phishing Shield API</h1>
      <p>Simple phishing detection API for testing purposes</p>
      
      <div class="endpoint">
        <h3><span class="method">GET</span> /healthz</h3>
        <p>Health check endpoint</p>
      </div>
      
      <div class="endpoint">
        <h3><span class="method">POST</span> /scan</h3>
        <p>Scan URLs for phishing indicators</p>
        <pre>{ "links": ["https://example.com"] }</pre>
      </div>
      
      <p><strong>Status:</strong> ✅ Server is running correctly!</p>
    </body>
    </html>
  `);
});

const PORT = process.env.PORT || 8080;

const server = app.listen(PORT, () => {
  console.log(`🛡️ Phishing Shield API Server started on port ${PORT}`);
  console.log(`📚 API Documentation: http://localhost:${PORT}/docs`);
  console.log(`🏥 Health Check: http://localhost:${PORT}/healthz`);
});

export default app;