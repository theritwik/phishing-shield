# Phishing Shield API - OpenAPI 3 Documentation & Examples

## Overview
✅ **SUCCESS**: Complete OpenAPI 3 specification with Swagger UI has been implemented!

## 🌐 Swagger UI
- **URL**: http://localhost:8081/docs
- **Features**: Interactive API documentation with examples
- **Status**: ✅ Operational

## 📋 API Endpoints

### 1. POST /scan - Email & URL Analysis

#### Green (Safe) Example:
```bash
curl -X POST http://localhost:8081/scan \
  -H "Content-Type: application/json" \
  -d '{
    "subject": "Weekly Newsletter - March Updates",
    "body": "Hello! Here are this week'\''s updates from our team. Visit our website to learn more about our latest features.",
    "links": ["https://company.com/newsletter", "https://company.com/unsubscribe"]
  }'
```

**Expected Response** (Green - Score: 0.15):
```json
{
  "level": "green",
  "score": 0.15,
  "reasons": [
    "Content appears legitimate",
    "All URLs use HTTPS with valid certificates",
    "Domain reputation is positive",
    "No suspicious keywords detected"
  ],
  "evidence": {
    "timestamp": "2024-03-20T10:30:00Z",
    "scoring": {
      "nlp": 0.12,
      "url": 0.08,
      "sandbox": 0.05,
      "combined": 0.15
    },
    "analysis": {
      "requestId": "req_abc123",
      "processingTime": 1250,
      "linksAnalyzed": 2,
      "confidence": 0.92
    }
  }
}
```

#### Yellow (Suspicious) Example:
```bash
curl -X POST http://localhost:8081/scan \
  -H "Content-Type: application/json" \
  -d '{
    "subject": "Limited Time Offer - Act Now!",
    "body": "Don'\''t miss out! This exclusive offer expires soon. Click the link to claim your reward.",
    "links": ["https://bit.ly/offer123"]
  }'
```

**Expected Response** (Yellow - Score: 0.45):
```json
{
  "level": "yellow",
  "score": 0.45,
  "reasons": [
    "Contains urgency indicators: \"act now\", \"limited time\"",
    "URL shortener detected (bit.ly)",
    "Mixed content quality - some legitimate elements",
    "Sender domain has moderate reputation score"
  ]
}
```

#### Red (Dangerous) Example:
```bash
curl -X POST http://localhost:8081/scan \
  -H "Content-Type: application/json" \
  -d '{
    "subject": "URGENT: Your account will be suspended!",
    "body": "Your PayPal account requires immediate verification. Click here to confirm your password and prevent account suspension within 24 hours.",
    "links": ["https://payp4l-security.com/verify", "http://192.168.1.100/confirm"]
  }'
```

**Expected Response** (Red - Score: 0.87):
```json
{
  "level": "red",
  "score": 0.87,
  "reasons": [
    "Multiple phishing indicators detected",
    "Credential harvesting keywords: \"verify password\", \"confirm account\"",
    "URL uses IP address instead of domain name",
    "Suspicious domain: payp4l-security[.]com (tyrosquatting)",
    "Contains social engineering: fear tactics, urgent action required",
    "Sandbox detected login forms with password fields",
    "Domain created recently with poor reputation"
  ]
}
```

### 2. GET /safe-open - Safe URL Preview

#### Basic Usage:
```bash
curl "http://localhost:8081/safe-open?url=https://github.com/explore"
```

**Response**: Sanitized HTML with security headers and risk assessment banner

#### Suspicious URL Preview:
```bash
curl "http://localhost:8081/safe-open?url=https://payp4l-security.com/login"
```

**Response**: HTML with warning banner indicating high risk

### 3. GET /healthz - System Health Check

```bash
curl http://localhost:8081/healthz
```

**Response**:
```json
{
  "status": "healthy",
  "timestamp": "2024-03-20T10:30:00Z",
  "version": "1.0.0",
  "uptime": 3600,
  "services": {
    "analyzer": "operational",
    "system": "operational"
  }
}
```

### 4. GET /openapi.json - OpenAPI Specification

```bash
curl http://localhost:8081/openapi.json
```

**Response**: Complete OpenAPI 3.0 specification with:
- Comprehensive endpoint documentation
- Request/response schemas
- Examples for green/yellow/red risk levels
- Error response specifications
- Security definitions

## 🎨 Swagger UI Features

### Enhanced UI Components:
- 🛡️ **Custom Header**: Phishing Shield branding with risk indicators
- 🟢🟡🔴 **Risk Level Legend**: Visual guide for score interpretation
- 📚 **Comprehensive Examples**: Real-world scenarios for each risk level
- 🎯 **Interactive Testing**: Try-it-out functionality for all endpoints
- 📊 **Detailed Schemas**: Complete data structure documentation

### Advanced Configuration:
- **Deep Linking**: Direct links to specific endpoints
- **Request Duration**: Performance metrics display
- **Custom Styling**: Professional green security theme
- **Request/Response Interceptors**: Debug and monitoring hooks
- **Expandable Models**: Full schema exploration
- **Try-it-out**: Interactive API testing

## 🔧 Technical Implementation

### OpenAPI 3.0 Specification:
- ✅ Complete endpoint documentation
- ✅ Request/response schemas with validation
- ✅ Comprehensive examples for all risk levels
- ✅ Error handling specifications
- ✅ Security scheme definitions
- ✅ Tags and grouping for organization

### Swagger UI Enhancements:
- ✅ Custom branding and styling
- ✅ Risk level indicators in header
- ✅ Professional security theme
- ✅ Interactive examples and testing
- ✅ Performance metrics display
- ✅ Enhanced user experience

### Documentation Features:
- 📖 Detailed endpoint descriptions
- 🔍 Parameter validation and examples
- 🎯 Real-world use case scenarios
- ⚠️ Error handling documentation
- 🛡️ Security considerations
- 📊 Response schema documentation

## 🚀 Ready for Production

The OpenAPI specification and Swagger UI are fully implemented and ready for:
- **Developer Onboarding**: Complete API documentation
- **Integration Testing**: Interactive endpoint testing
- **Client SDK Generation**: OpenAPI-compliant specification
- **API Monitoring**: Request/response validation
- **Documentation Maintenance**: Living documentation

## 📍 Key Endpoints Summary:

| Method | Endpoint | Purpose | Risk Examples |
|--------|----------|---------|---------------|
| POST | `/scan` | Email/URL Analysis | 🟢 Green, 🟡 Yellow, 🔴 Red |
| GET | `/safe-open` | Safe URL Preview | Sandboxed browsing |
| GET | `/healthz` | Health Check | System status |
| GET | `/docs` | Swagger UI | Interactive docs |
| GET | `/openapi.json` | OpenAPI Spec | API specification |

**🎉 Implementation Complete!** The comprehensive OpenAPI 3 specification with Swagger UI is now serving at http://localhost:8081/docs with complete examples for all risk levels.