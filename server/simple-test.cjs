const http = require('http');

const server = http.createServer((req, res) => {
  res.writeHead(200, { 
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(JSON.stringify({ 
    message: 'Phishing Shield API is working!',
    timestamp: new Date().toISOString(),
    url: req.url,
    method: req.method
  }));
});

const PORT = 8080;
server.listen(PORT, () => {
  console.log(`🛡️ Simple server running on http://localhost:${PORT}`);
  console.log('🧪 Test: http://localhost:8080/test');
  console.log('🏥 Health: http://localhost:8080/health');
});

server.on('error', (err) => {
  console.error('❌ Server error:', err);
});