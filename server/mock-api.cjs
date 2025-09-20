const express = require('express');
const cors = require('cors');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/healthz', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    service: 'phishing-shield-api'
  });
});

app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString()
  });
});

// Mock scan endpoint
app.post('/api/analyze', (req, res) => {
  const { url } = req.body;
  
  // Mock response
  const riskLevel = Math.random() > 0.6 ? 'green' : Math.random() > 0.3 ? 'yellow' : 'red';
  const score = riskLevel === 'green' ? Math.floor(Math.random() * 20) : 
                riskLevel === 'yellow' ? 20 + Math.floor(Math.random() * 20) :
                40 + Math.floor(Math.random() * 60);

  res.json({
    id: `scan-${Date.now()}`,
    url,
    subject: 'URL Analysis',
    riskLevel,
    totalScore: score,
    confidence: 0.85,
    timestamp: new Date().toISOString(),
    humanReadableReasons: [
      riskLevel === 'red' ? '🚨 HIGH RISK: Suspicious patterns detected' : 
      riskLevel === 'yellow' ? '⚠️ MEDIUM RISK: Some concerning elements found' :
      '✅ LOW RISK: URL appears safe'
    ],
    evidenceBundle: {
      finalUrl: url,
      redirectChain: [url],
      domSnippet: '<html><body><h1>Sample Page</h1></body></html>',
      domSnippetLength: 45,
      analysisTimestamp: new Date().toISOString(),
      technicalDetails: {
        responseStatus: 200,
        loadTime: 1500,
        hasPasswordFields: false,
        formCount: 0,
        jsErrors: []
      }
    },
    performanceMetrics: {
      sandboxTime: 2000,
      analysisTime: 50,
      totalTime: 2050
    }
  });
});

// Mock dashboard KPIs
app.get('/api/dashboard/kpis', (req, res) => {
  res.json({
    data: {
      scansToday: 42,
      redFlags: 8,
      avgScore: 15.7,
      totalScans: 1247,
      trendsUp: true
    }
  });
});

// Mock recent scans
app.get('/api/scans', (req, res) => {
  const limit = parseInt(req.query.limit) || 10;
  const scans = [];
  
  for (let i = 0; i < limit; i++) {
    const riskLevel = Math.random() > 0.6 ? 'green' : Math.random() > 0.3 ? 'yellow' : 'red';
    scans.push({
      id: `scan-${Date.now()}-${i}`,
      url: `https://example${i}.com`,
      subject: `Test Scan ${i}`,
      riskLevel,
      totalScore: riskLevel === 'green' ? Math.floor(Math.random() * 20) : 
                  riskLevel === 'yellow' ? 20 + Math.floor(Math.random() * 20) :
                  40 + Math.floor(Math.random() * 60),
      confidence: 0.85,
      timestamp: new Date(Date.now() - Math.random() * 86400000).toISOString(),
      humanReadableReasons: ['Sample reason'],
      evidenceBundle: {
        finalUrl: `https://example${i}.com`,
        redirectChain: [`https://example${i}.com`],
        domSnippet: '<html>Sample</html>',
        domSnippetLength: 18,
        analysisTimestamp: new Date().toISOString(),
        technicalDetails: {
          responseStatus: 200,
          loadTime: 1000,
          hasPasswordFields: false,
          formCount: 0,
          jsErrors: []
        }
      },
      performanceMetrics: {
        sandboxTime: 1500,
        analysisTime: 30,
        totalTime: 1530
      }
    });
  }
  
  res.json({ data: scans });
});

const PORT = 8080;
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`🛡️ Phishing Shield Mock API running on http://localhost:${PORT}`);
  console.log(`📚 Health check: http://localhost:${PORT}/healthz`);
});

server.on('error', (err) => {
  console.error('❌ Server error:', err);
});