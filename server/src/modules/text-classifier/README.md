# Lightweight Text Classifier for Phishing Detection

A fast, rule-based text analysis system designed to identify phishing intent in email subject lines and body content using TF-IDF analysis with curated lexicons.

## Features

- **TF-IDF Analysis**: Efficient term frequency-inverse document frequency scoring
- **Curated Lexicons**: Specialized word lists for urgency, scare tactics, credential harvesting, and brand spoofing
- **Fast Spell-Check**: Character substitution and homograph attack detection
- **Rule-Based Classification**: Lightweight alternative to heavy ML models
- **Real-Time Performance**: Optimized for speed with sub-second analysis times

## Usage

```typescript
import { PhishingTextClassifier } from './src/modules/text-classifier/index.js';

const classifier = new PhishingTextClassifier();

const subject = "URGENT: Your PayPal account will be suspended!";
const body = `
  Your account has been compromised. 
  Verify your credentials immediately to prevent closure.
  Click here: http://paypaI-security.tk/verify
`;

const analysis = classifier.analyzeText(subject, body);

console.log(analysis);
// {
//   overallScore: 0.87,
//   riskLevel: 'critical',
//   features: {
//     urgencyScore: 0.92,
//     brandSpoofTerms: ['paypal'],
//     spellingAnomalyScore: 0.65,
//     scareScore: 0.78,
//     credentialHarvestScore: 0.84,
//     suspiciousPatterns: ['suspicious_url', 'excessive_caps_subject']
//   },
//   explanation: [
//     'High urgency indicators detected (92%)',
//     'Scare tactics detected (78%)',
//     'Credential harvesting patterns detected (84%)',
//     'Potential brand spoofing: paypal',
//     'Overall risk score: 87.3%'
//   ],
//   confidence: 0.89,
//   processingTime: 23
// }
```

## Architecture

### Core Components

1. **PhishingTextClassifier** - Main analysis orchestrator
2. **TFIDFAnalyzer** - Text preprocessing and TF-IDF computation  
3. **SpellChecker** - Anomaly detection for intentional misspellings
4. **Lexicons** - Curated word lists for different phishing tactics

### Analysis Pipeline

1. **Text Preprocessing**: Tokenization, normalization, cleanup
2. **Feature Extraction**: TF-IDF scores, text metrics, patterns
3. **Lexicon Matching**: Category-specific term scoring
4. **Spell Analysis**: Character substitution and homograph detection
5. **Rule-Based Scoring**: Weighted feature combination
6. **Risk Classification**: Low/Medium/High/Critical assessment

## Lexicon Categories

### Urgency Terms (20+ terms)
- `urgent`, `immediately`, `expires`, `deadline`, `act now`
- `final notice`, `last chance`, `time sensitive`, `limited time`

### Scare Tactics (25+ terms)  
- `suspended`, `terminated`, `compromised`, `fraud`, `violation`
- `penalty`, `legal action`, `arrest`, `consequences`

### Credential Harvesting (25+ terms)
- `verify`, `confirm`, `update`, `password`, `username`
- `social security`, `credit card`, `bank account`, `pin`

### Brand Spoofing (30+ terms)
- `paypal`, `amazon`, `apple`, `microsoft`, `google`
- `chase`, `wells fargo`, `visa`, `mastercard`, `irs`

### Social Engineering (20+ terms)
- `congratulations`, `winner`, `prize`, `free`, `guaranteed`
- `inheritance`, `lottery`, `investment opportunity`

## Performance Characteristics

- **Speed**: Sub-second analysis (typically 20-100ms)
- **Memory**: Low memory footprint (~2-5MB)
- **Accuracy**: High precision on common phishing patterns
- **Scalability**: Handles concurrent requests efficiently

## Testing

Comprehensive test suite covering:

- Phishing detection scenarios (high/medium/low risk)
- TF-IDF calculation accuracy
- Spell-checking and anomaly detection
- Brand spoofing identification
- Performance benchmarks
- Edge cases and Unicode handling

```bash
npm test
npm run test:coverage
```

## Configuration

The classifier uses pre-tuned weights optimized for phishing detection:

```typescript
const weights = {
  urgency: 0.20,           // Time pressure tactics
  scare: 0.15,             // Threat-based language  
  credentialHarvest: 0.25, // Data collection attempts
  socialEngineering: 0.10, // Manipulation tactics
  financial: 0.08,         // Money-related terms
  brandSpoof: 0.12,        // Impersonation attempts
  spellingAnomaly: 0.10    // Intentional misspellings
};
```

## Implementation Notes

- **No Heavy Dependencies**: Pure TypeScript/JavaScript implementation
- **No ML Training**: Rule-based approach requires no model training
- **Extensible Lexicons**: Easy to add new phishing patterns
- **Production Ready**: Comprehensive error handling and validation

## Future Enhancements

- Dynamic lexicon updates based on emerging threats
- Context-aware scoring (e.g., sender reputation integration)
- Multi-language support expansion
- Advanced homograph attack detection
- Integration with external threat intelligence feeds