const http = require('http');

const server = http.createServer((req, res) => {
  console.log(`📥 Request: ${req.method} ${req.url}`);
  
  res.writeHead(200, { 
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  
  const response = {
    message: '🛡️ Phishing Shield API is working!',
    timestamp: new Date().toISOString(),
    url: req.url,
    method: req.method,
    status: 'healthy'
  };
  
  res.end(JSON.stringify(response, null, 2));
});

const PORT = 8080;
const HOST = '0.0.0.0';

server.listen(PORT, HOST, () => {
  console.log(`🛡️ Simple server running on http://${HOST}:${PORT}`);
  console.log(`🧪 Test: http://localhost:${PORT}/test`);
  console.log(`🏥 Health: http://localhost:${PORT}/healthz`);
});

server.on('error', (err) => {
  console.error('❌ Server error:', err);
  if (err.code === 'EADDRINUSE') {
    console.log(`❌ Port ${PORT} is already in use`);
  }
});

server.on('listening', () => {
  console.log('✅ Server is successfully listening');
});

// Handle process termination gracefully
process.on('SIGINT', () => {
  console.log('\n🔄 Gracefully shutting down server...');
  server.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});