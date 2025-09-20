# 🛡️ Phishing Shield - Unified Detection System

[![CI Status](https://github.com/username/phishing-shield/workflows/CI/badge.svg)](https://github.com/username/phishing-shield/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Live Demo](https://img.shields.io/badge/demo-live-brightgreen.svg)](https://phishing-shield-demo.vercel.app)
[![API Docs](https://img.shields.io/badge/docs-API-blue.svg)](https://phishing-shield-api.railway.app/docs)

A comprehensive phishing detection system that combines **Playwright browser automation**, **TF-IDF text analysis**, and **weighted feature scoring** to assess URL safety with transparent, human-readable risk explanations.

## ✨ Core Features

### ✅ **Implemented Components**

1. **🌐 Playwright Sandbox (`probe(url)`)**
   - Hardened Chromium browser with 20+ security flags
   - Evidence collection: screenshots, DOM snapshots, redirect chains
   - Timeout protection, Docker-ready containerization
   - Real webpage rendering and interaction analysis

2. **📝 Lightweight Text Classifier**
   - TF-IDF analysis with 130+ curated phishing terms
   - Urgency scoring, brand spoofing detection, spelling anomaly analysis
   - Fast processing without heavy ML dependencies
   - Character substitution detection (0→O, 1→l, etc.)

3. **🎯 Weighted Scoring System**
   - **IP Host**: +25 points
   - **Punycode**: +20 points  
   - **Password Field**: +20 points
   - **Brand Mismatch**: +20 points
   - **URL Shortener**: +10 points
   - **Multiple Redirects (≥2)**: +10 points
   - **Non-HTTPS**: +10 points
   - **Credential Keywords**: +10 points
   - **Urgency Indicators**: +10 points
   - **Spelling Anomaly**: +5 points

4. **🚦 Risk Level Mapping**
   - **🔴 RED**: Score ≥40 (High Risk)
   - **🟡 YELLOW**: Score 20-39 (Medium Risk)
   - **🟢 GREEN**: Score 0-19 (Low Risk)

5. **📊 Evidence Collection**
   - Redirect chain tracking
   - DOM content snapshots (2000 char limit)
   - Base64 screenshots (1MB limit)
   - Technical metrics and performance data

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    UnifiedPhishingAnalyzer                     │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐    │
│  │ PlaywrightSandbox│ │   URLAnalyzer   │ │ ContentAnalyzer │    │
│  │                 │ │                 │ │                 │    │
│  │ • Browser probe │ │ • IP detection  │ │ • Password fields│    │
│  │ • Screenshots   │ │ • Punycode      │ │ • Brand analysis│    │
│  │ • DOM snapshots │ │ • Shorteners    │ │ • Urgency terms │    │
│  │ • Redirect chain│ │ • HTTPS check   │ │ • Spelling check│    │
│  └─────────────────┘ └─────────────────┘ └─────────────────┘    │
│                                   │                             │
│                         ┌─────────▼─────────┐                   │
│                         │  PhishingScorer   │                   │
│                         │                   │                   │
│                         │ • Weighted total  │                   │
│                         │ • Risk levels     │                   │
│                         │ • Evidence bundle │                   │
│                         │ • Human reasons   │                   │
│                         └───────────────────┘                   │
└─────────────────────────────────────────────────────────────────┘
```

## 📁 File Structure

```
server/src/modules/
├── sandbox/
│   └── index.ts              # Playwright browser automation
├── text-classifier/
│   └── index.ts              # TF-IDF phishing text analysis
└── phishing-scorer/
    ├── index.ts              # Main scoring system
    ├── url-analyzer.ts       # URL-based feature detection
    ├── content-analyzer.ts   # Content-based feature detection
    └── unified-analyzer.ts   # Master integration class

examples/
└── phishing-detection-usage.ts  # Complete usage examples

tests/
└── unified-analyzer.test.ts     # Integration test suite
```

## 🚀 Quick Start

### Basic Analysis
```typescript
import { PhishingAnalysis } from './src/modules/phishing-scorer/unified-analyzer.js';

const analyzer = PhishingAnalysis.createDefault();

// Full analysis with browser sandbox
const result = await analyzer.analyzeUrl('https://suspicious-site.com');

console.log(`Risk: ${result.riskLevel} (${result.totalScore} points)`);
console.log(`Reasons: ${result.humanReadableReasons.join(', ')}`);

await analyzer.cleanup();
```

### Quick Analysis (No Sandbox)
```typescript
// Faster analysis without browser automation
const quick = await analyzer.quickAnalyze('https://test.com');
console.log(`Risk: ${quick.riskLevel} (${quick.score} points)`);
```

### Custom Scoring Weights
```typescript
const customAnalyzer = PhishingAnalysis.createWithWeights({
  ipHost: 50,      // Double penalty for IP hosts
  brandMismatch: 30 // Higher brand protection
});
```

### Batch Processing
```typescript
const urls = ['https://site1.com', 'https://site2.com'];
const results = await analyzer.analyzeUrls(urls, { maxConcurrent: 3 });
```

## 📊 Sample Output

```javascript
{
  totalScore: 45,
  riskLevel: "red",
  confidence: 0.87,
  humanReadableReasons: [
    "🚨 HIGH RISK: Uses IP address instead of domain name",
    "⚠️ Password field detected on suspicious site",
    "🎭 Contains brand name 'PayPal' but hosted elsewhere",
    "⏰ Uses urgency words: 'urgent', 'immediately'",
    "🔒 RECOMMENDATION: Do not enter credentials"
  ],
  evidenceBundle: {
    finalUrl: "https://192.168.1.100/paypal-login",
    redirectChain: ["https://bit.ly/abc123"],
    domSnippet: "<form><input type='password'>...",
    screenshot: "data:image/png;base64,iVBOR...",
    technicalDetails: { responseStatus: 200, loadTime: 1247 }
  },
  performanceMetrics: {
    sandboxTime: 2134,
    analysisTime: 23,
    totalTime: 2157
  }
}
```

## 🚢 Deployment

### Railway Deployment

```bash
# Install Railway CLI
npm install -g @railway/cli

# Deploy server
cd server
railway login
railway init
railway up

# Set environment variables
railway variables set NODE_ENV=production
railway variables set DATABASE_URL=${{Postgres.DATABASE_URL}}
```

### Render Deployment

1. Connect your GitHub repository to Render
2. Create a new Web Service
3. Set build command: `cd server && npm install && npm run build`
4. Set start command: `cd server && npm start`
5. Add environment variables from `.env.example`

### Vercel Deployment (Dashboard)

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy dashboard
cd dashboard
vercel

# Set environment variables
vercel env add NEXT_PUBLIC_API_URL production
```

### Docker Production

```bash
# Build production images
docker-compose -f docker-compose.prod.yml build

# Deploy with production config
docker-compose -f docker-compose.prod.yml up -d
```

## 🔒 Security & Privacy

### Privacy Guarantees

- **No Real Email Access**: Extension works only on demo pages
- **Local Processing**: Email content analyzed locally when possible  
- **Encrypted Transit**: All API communications use HTTPS/TLS
- **No Data Retention**: Scan results automatically purged after 30 days
- **Anonymized Analytics**: No personally identifiable information stored

### Security Features

- Rate limiting and DDoS protection
- Input sanitization and validation
- Secure sandbox isolation
- JWT-based authentication
- CORS protection
- Security headers enforcement

### Compliance Notes

⚠️ **Important**: This is a demonstration project only. The browser extension is designed to work with demo/test pages to avoid violating email service Terms of Service. For production use, consider official API integrations with email providers.

## 🛠️ Development

### Project Structure

```
server/
├── src/
│   ├── modules/
│   │   ├── nlp/           # Email content analysis
│   │   ├── url/           # URL validation & scanning  
│   │   ├── sandbox/       # Headless browser automation
│   │   └── score/         # Risk assessment engine
│   ├── routes/            # API endpoints
│   ├── middleware/        # Auth, validation, etc.
│   └── utils/             # Shared utilities
├── tests/                 # Unit & integration tests
└── docker/                # Container configurations

dashboard/
├── src/
│   ├── components/        # React components
│   ├── pages/             # Next.js pages
│   ├── hooks/             # Custom React hooks
│   ├── lib/               # Utility functions
│   └── styles/            # Tailwind configurations
└── public/                # Static assets

extension/
├── src/
│   ├── background/        # Service worker
│   ├── content/           # Content scripts
│   ├── popup/             # Extension popup
│   └── types/             # TypeScript definitions
├── manifest.json          # Chrome extension manifest
└── build/                 # Compiled extension
```

### Running Tests

```bash
# Run all tests
npm test

# Server tests
cd server && npm test

# Dashboard tests  
cd dashboard && npm test

# Extension tests
cd extension && npm test
```

### Development Commands

```bash
# Start development servers
npm run dev

# Build for production
npm run build

# Lint code
npm run lint

# Format code
npm run format
```

## 📈 Roadmap

- [ ] Advanced AI models for better detection accuracy
- [ ] Support for additional email providers (API-based)
- [ ] Mobile app for threat notifications
- [ ] Enterprise SSO integration
- [ ] Custom rule engine for organizations
- [ ] Threat intelligence feeds integration
- [ ] Multi-language support

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guidelines](CONTRIBUTING.md) for details.

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## 📜 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🔗 Links

- [Live Demo](https://phishing-shield-demo.vercel.app)
- [API Documentation](https://phishing-shield-api.railway.app/docs)
- [Chrome Web Store](https://chrome.google.com/webstore) (Coming Soon)
- [Security Whitepaper](docs/security.md)
- [Architecture Guide](docs/architecture.md)

## 📞 Support

- 📧 Email: support@phishing-shield.com
- 💬 Discord: [Join our community](https://discord.gg/phishing-shield)
- 🐛 Issues: [GitHub Issues](https://github.com/username/phishing-shield/issues)
- 📖 Documentation: [Wiki](https://github.com/username/phishing-shield/wiki)

---

<div align="center">
  <strong>⚡ Stay protected. Stay informed. ⚡</strong>
  <br>
  Made with ❤️ by the Phishing Shield team
</div>