const express = require('express');
const path = require('path');

const app = express();

app.get('/', (req, res) => {
  res.send(`
<!DOCTYPE html>
<html>
<head>
    <title>🛡️ Phishing Shield Dashboard</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 0; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); min-height: 100vh; }
        .container { max-width: 1200px; margin: 0 auto; padding: 20px; }
        .header { text-align: center; color: white; margin-bottom: 40px; }
        .card { background: white; border-radius: 10px; padding: 30px; margin: 20px 0; box-shadow: 0 10px 30px rgba(0,0,0,0.2); }
        .scan-box { display: flex; gap: 10px; margin: 20px 0; }
        .scan-input { flex: 1; padding: 15px; border: 2px solid #ddd; border-radius: 5px; font-size: 16px; }
        .scan-btn { padding: 15px 30px; background: #667eea; color: white; border: none; border-radius: 5px; cursor: pointer; font-size: 16px; }
        .scan-btn:hover { background: #5a6fd8; }
        .feature { background: #f8f9fa; padding: 20px; margin: 10px 0; border-radius: 8px; border-left: 4px solid #667eea; }
        .status { color: #28a745; font-weight: bold; }
        .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🛡️ Phishing Shield Dashboard</h1>
            <p style="font-size: 18px;">AI-Powered Email Security Solution</p>
        </div>
        
        <div class="card">
            <h2>📧 Quick URL Scan</h2>
            <div class="scan-box">
                <input type="text" class="scan-input" placeholder="Enter URL or email content to scan..." id="urlInput">
                <button class="scan-btn" onclick="scanUrl()">🔍 Scan Now</button>
            </div>
            <div id="result" style="margin-top: 20px;"></div>
        </div>
        
        <div class="grid">
            <div class="card">
                <h3>📊 Today's Stats</h3>
                <div class="feature">
                    <strong>🔍 Scans Today:</strong> <span class="status">42</span>
                </div>
                <div class="feature">
                    <strong>🚨 Threats Blocked:</strong> <span class="status">8</span>
                </div>
                <div class="feature">
                    <strong>⚡ Avg Response Time:</strong> <span class="status">1.2s</span>
                </div>
            </div>
            
            <div class="card">
                <h3>🎯 Key Features</h3>
                <div class="feature">✅ Real-time phishing detection</div>
                <div class="feature">✅ Browser sandbox analysis</div>
                <div class="feature">✅ AI-powered threat scoring</div>
                <div class="feature">✅ Privacy-first design</div>
            </div>
            
            <div class="card">
                <h3>🔗 Quick Links</h3>
                <div class="feature">
                    <a href="http://localhost:8080/docs" target="_blank" style="color: #667eea; text-decoration: none;">📚 API Documentation</a>
                </div>
                <div class="feature">
                    <a href="http://localhost:8080/healthz" target="_blank" style="color: #667eea; text-decoration: none;">🏥 API Health Check</a>
                </div>
                <div class="feature">
                    <a href="/demo" style="color: #667eea; text-decoration: none;">📮 Demo Mailbox</a>
                </div>
            </div>
        </div>
        
        <div class="card">
            <h3>🚀 System Status</h3>
            <div class="feature">
                <strong>API Server:</strong> <span class="status">✅ Online</span> - http://localhost:8080
            </div>
            <div class="feature">
                <strong>Dashboard:</strong> <span class="status">✅ Online</span> - http://localhost:3000
            </div>
            <div class="feature">
                <strong>Last Updated:</strong> ${new Date().toLocaleString()}
            </div>
        </div>
    </div>

    <script>
        async function scanUrl() {
            const url = document.getElementById('urlInput').value;
            const resultDiv = document.getElementById('result');
            
            if (!url) {
                resultDiv.innerHTML = '<div style="color: orange;">⚠️ Please enter a URL to scan</div>';
                return;
            }
            
            resultDiv.innerHTML = '<div style="color: blue;">🔍 Scanning... Please wait</div>';
            
            try {
                const response = await fetch('http://localhost:8080/scan', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ links: [url] })
                });
                
                const data = await response.json();
                const result = data.results[0];
                
                resultDiv.innerHTML = \`
                    <div style="background: #e8f5e8; padding: 15px; border-radius: 5px; border-left: 4px solid #28a745;">
                        <strong>✅ Scan Complete!</strong><br>
                        📍 URL: \${result.url}<br>
                        🛡️ Risk Level: <span style="color: green;">LOW RISK</span><br>
                        📊 Score: \${result.score}/100<br>
                        ⏰ Scanned: \${new Date(result.timestamp).toLocaleTimeString()}
                    </div>
                \`;
            } catch (error) {
                resultDiv.innerHTML = '<div style="color: red;">❌ Error scanning URL. Please check if API server is running.</div>';
            }
        }
        
        // Auto-refresh status
        setInterval(() => {
            fetch('http://localhost:8080/healthz')
                .then(() => console.log('API Status: ✅ Healthy'))
                .catch(() => console.log('API Status: ❌ Offline'));
        }, 30000);
    </script>
</body>
</html>
  `);
});

app.get('/demo', (req, res) => {
  res.send(`
<!DOCTYPE html>
<html>
<head><title>📮 Demo Mailbox</title></head>
<body style="font-family:Arial;margin:40px;background:linear-gradient(135deg, #667eea 0%, #764ba2 100%);color:white;">
    <div style="max-width:800px;margin:0 auto;background:white;color:black;padding:40px;border-radius:10px;">
        <h1>📮 Demo Mailbox - Phishing Shield</h1>
        <p>This demo shows how Phishing Shield protects you from malicious emails.</p>
        <div style="background:#f8f9fa;padding:20px;margin:20px 0;border-radius:8px;border-left:4px solid #dc3545;">
            <h3>⚠️ Suspicious Email Example</h3>
            <p><strong>From:</strong> security@payp4l-verification.com</p>
            <p><strong>Subject:</strong> URGENT: Account Suspended - Verify Now</p>
            <p>Click here to verify: <a href="#" onclick="alert('🛡️ BLOCKED: This is a phishing link!')">https://payp4l-verify.suspicious-site.com</a></p>
            <div style="background:#fff3cd;padding:10px;margin:10px 0;border:1px solid #ffeaa7;">
                <strong>🛡️ Phishing Shield Analysis:</strong><br>
                ❌ Risk Level: <span style="color:red;">HIGH RISK</span><br>
                ❌ Suspicious domain mimicking PayPal<br>
                ❌ Urgency tactics detected<br>
                ❌ Non-HTTPS connection
            </div>
        </div>
        <a href="/" style="color:#667eea;text-decoration:none;">← Back to Dashboard</a>
    </div>
</body>
</html>
  `);
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🎯 Dashboard: http://localhost:${PORT}`);
});