const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/healthz', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

app.post('/scan', (req, res) => {
  const { links } = req.body;
  const results = (links || []).map(url => ({
    url,
    riskLevel: 'green',
    score: 15,
    analysis: { suspicious: false },
    timestamp: new Date().toISOString()
  }));
  res.json({ results, summary: { totalScanned: links?.length || 0 }});
});

app.get('/docs', (req, res) => {
  res.send(`<html><head><title>API</title></head><body style="font-family:Arial;margin:40px;"><h1>🛡️ Phishing Shield API</h1><p>✅ Working!</p><div style="background:#f5f5f5;padding:20px;margin:20px 0;"><h3>GET /healthz</h3></div><div style="background:#f5f5f5;padding:20px;margin:20px 0;"><h3>POST /scan</h3></div></body></html>`);
});

const PORT = 8080;
app.listen(PORT, () => {
  console.log(`🛡️ API: http://localhost:${PORT}`);
  console.log(`📚 Docs: http://localhost:${PORT}/docs`);
});