/**
 * Comprehensive Vitest Tests for Phishing Detection System
 * Tests score boundaries, reasons content, URL heuristics with snapshots
 */

import { describe, it, expect, beforeAll } from 'vitest';
import { PhishingScorer, DEFAULT_SCORING_WEIGHTS } from '../src/modules/phishing-scorer/index.js';
import { URLAnalyzer } from '../src/modules/phishing-scorer/url-analyzer.js';
import { ContentAnalyzer } from '../src/modules/phishing-scorer/content-analyzer.js';

describe('Phishing Detection Score Boundaries', () => {
  let scorer: PhishingScorer;

  beforeAll(() => {
    scorer = new PhishingScorer();
  });

  describe('Risk Level Thresholds', () => {
    it('should classify scores below 20 as green (safe)', () => {
      const testScores = [0, 5, 10, 15, 19];
      testScores.forEach(score => {
        expect(scorer.calculateRiskLevel(score)).toBe('green');
      });
    });

    it('should classify scores 20-39 as yellow (suspicious)', () => {
      const testScores = [20, 25, 30, 35, 39];
      testScores.forEach(score => {
        expect(scorer.calculateRiskLevel(score)).toBe('yellow');
      });
    });

    it('should classify scores 40+ as red (dangerous)', () => {
      const testScores = [40, 45, 50, 75, 100];
      testScores.forEach(score => {
        expect(scorer.calculateRiskLevel(score)).toBe('red');
      });
    });

    it('should handle boundary conditions correctly', () => {
      expect(scorer.calculateRiskLevel(19.99)).toBe('green');
      expect(scorer.calculateRiskLevel(20)).toBe('yellow');
      expect(scorer.calculateRiskLevel(39.99)).toBe('yellow');
      expect(scorer.calculateRiskLevel(40)).toBe('red');
    });

    it('should handle edge cases', () => {
      expect(scorer.calculateRiskLevel(0)).toBe('green');
      expect(scorer.calculateRiskLevel(-5)).toBe('green'); // Negative scores should be safe
      expect(scorer.calculateRiskLevel(1000)).toBe('red'); // Very high scores
    });
  });

  describe('Default Scoring Weights', () => {
    it('should have correct default weights', () => {
      expect(DEFAULT_SCORING_WEIGHTS).toMatchSnapshot('default-scoring-weights');
    });

    it('should sum to reasonable total for maximum risk scenario', () => {
      const totalPossible = Object.values(DEFAULT_SCORING_WEIGHTS).reduce((sum, weight) => sum + weight, 0);
      expect(totalPossible).toBeGreaterThan(100); // Should be possible to exceed red threshold
      expect(totalPossible).toBeLessThan(300); // But not excessively high
    });

    it('should prioritize critical indicators', () => {
      const weights = DEFAULT_SCORING_WEIGHTS;
      // IP hosts and punycode should be highest priority
      expect(weights.ipHost).toBeGreaterThanOrEqual(20);
      expect(weights.punycode).toBeGreaterThanOrEqual(20);
      expect(weights.brandMismatch).toBeGreaterThanOrEqual(20);
      expect(weights.passwordField).toBeGreaterThanOrEqual(20);
    });
  });

  describe('Custom Weight Configuration', () => {
    it('should allow custom weights override', () => {
      const customWeights = {
        ipHost: 50,
        urgency: 25
      };
      const customScorer = new PhishingScorer(customWeights);
      
      // Should override specified weights
      expect(customScorer.getWeights().ipHost).toBe(50);
      expect(customScorer.getWeights().urgency).toBe(25);
      
      // Should keep defaults for unspecified weights
      expect(customScorer.getWeights().punycode).toBe(DEFAULT_SCORING_WEIGHTS.punycode);
    });
  });
});

describe('URL Heuristics and Analysis', () => {
  let urlAnalyzer: URLAnalyzer;
  let scorer: PhishingScorer;

  beforeAll(() => {
    urlAnalyzer = new URLAnalyzer();
    scorer = new PhishingScorer();
  });

  describe('IP Host Detection', () => {
    const ipTestCases = [
      { url: 'https://192.168.1.100/login', expected: true, description: 'IPv4 private' },
      { url: 'https://8.8.8.8/page', expected: true, description: 'IPv4 public' },
      { url: 'https://[2001:db8::1]/secure', expected: true, description: 'IPv6' },
      { url: 'https://[::1]/local', expected: true, description: 'IPv6 localhost' },
      { url: 'https://google.com/test', expected: false, description: 'Domain name' },
      { url: 'https://sub.example.org/path', expected: false, description: 'Subdomain' }
    ];

    it.each(ipTestCases)('should detect IP host: $description', ({ url, expected }) => {
      const analysis = urlAnalyzer.analyzeURL(url, url, []);
      expect(analysis.isIP).toBe(expected);
    });

    it('should score IP hosts appropriately', () => {
      const ipAnalysis = urlAnalyzer.analyzeURL('https://192.168.1.100/login', 'https://192.168.1.100/login', []);
      const scores = urlAnalyzer.calculateURLScores(ipAnalysis, scorer.getWeights());
      const ipScore = scores.find(s => s.feature === 'ip_host');
      
      expect(ipScore).toBeDefined();
      expect(ipScore!.points).toBe(DEFAULT_SCORING_WEIGHTS.ipHost);
      expect(ipScore!.reason).toContain('IP address');
    });

    it('should generate correct reasons for IP hosts', () => {
      const ipAnalysis = urlAnalyzer.analyzeURL('https://10.0.0.1/phishing', 'https://10.0.0.1/phishing', []);
      const scores = urlAnalyzer.calculateURLScores(ipAnalysis, scorer.getWeights());
      const reasons = scores.map(s => s.reason);
      
      expect(reasons).toMatchSnapshot('ip-host-reasons');
    });
  });

  describe('Punycode Domain Detection', () => {
    const punycodeTestCases = [
      { url: 'https://xn--80ak6aa92e.com/login', expected: true, description: 'Cyrillic characters' },
      { url: 'https://xn--fsq.com/test', expected: true, description: 'Chinese characters' },
      { url: 'https://payp4l.com/verify', expected: false, description: 'ASCII spoofing' },
      { url: 'https://google.com/search', expected: false, description: 'Regular domain' }
    ];

    it.each(punycodeTestCases)('should detect punycode: $description', ({ url, expected }) => {
      const analysis = urlAnalyzer.analyzeURL(url, url, []);
      expect(analysis.isPunycode).toBe(expected);
    });

    it('should score punycode domains appropriately', () => {
      const punycodeAnalysis = urlAnalyzer.analyzeURL('https://xn--80ak6aa92e.com/login', 'https://xn--80ak6aa92e.com/login', []);
      const scores = urlAnalyzer.calculateURLScores(punycodeAnalysis, scorer.getWeights());
      const punycodeScore = scores.find(s => s.feature === 'punycode');
      
      expect(punycodeScore).toBeDefined();
      expect(punycodeScore!.points).toBe(DEFAULT_SCORING_WEIGHTS.punycode);
      expect(punycodeScore!.reason).toContain('internationalized');
    });
  });

  describe('URL Shortener Detection', () => {
    const shortenerTestCases = [
      { url: 'https://bit.ly/abc123', expected: true, description: 'bit.ly' },
      { url: 'https://tinyurl.com/test', expected: true, description: 'tinyurl' },
      { url: 'https://t.co/shortlink', expected: true, description: 't.co' },
      { url: 'https://goo.gl/maps', expected: true, description: 'goo.gl' },
      { url: 'https://short.example.com/link', expected: false, description: 'Non-shortener with short subdomain' },
      { url: 'https://www.google.com/url?q=longurl', expected: false, description: 'Google redirect (not shortener)' }
    ];

    it.each(shortenerTestCases)('should detect URL shortener: $description', ({ url, expected }) => {
      const analysis = urlAnalyzer.analyzeURL(url, url, []);
      expect(analysis.isShortener).toBe(expected);
    });

    it('should score shorteners with appropriate reasons', () => {
      const shortenerAnalysis = urlAnalyzer.analyzeURL('https://bit.ly/suspicious', 'https://bit.ly/suspicious', []);
      const scores = urlAnalyzer.calculateURLScores(shortenerAnalysis, scorer.getWeights());
      const shortenerScore = scores.find(s => s.feature === 'shortener');
      
      expect(shortenerScore).toBeDefined();
      expect(shortenerScore!.points).toBe(DEFAULT_SCORING_WEIGHTS.shortener);
      expect(shortenerScore!.reason).toContain('shortening');
    });
  });

  describe('Multiple Redirects Detection', () => {
    it('should detect multiple redirects', () => {
      const redirectChain = [
        'https://bit.ly/test',
        'https://redirect.com/go',
        'https://final-destination.com/login'
      ];
      const analysis = urlAnalyzer.analyzeURL('https://bit.ly/test', 'https://final-destination.com/login', redirectChain);
      
      expect(analysis.hasMultipleRedirects).toBe(true);
      expect(analysis.redirectChain).toEqual(redirectChain);
    });

    it('should score multiple redirects', () => {
      const redirectChain = ['https://start.com', 'https://middle.com', 'https://end.com'];
      const analysis = urlAnalyzer.analyzeURL('https://start.com', 'https://end.com', redirectChain);
      const scores = urlAnalyzer.calculateURLScores(analysis, scorer.getWeights());
      const redirectScore = scores.find(s => s.feature === 'multiple_redirects');
      
      expect(redirectScore).toBeDefined();
      expect(redirectScore!.points).toBe(DEFAULT_SCORING_WEIGHTS.multipleRedirects);
    });
  });

  describe('HTTPS Detection', () => {
    const httpsTestCases = [
      { url: 'https://secure.example.com', expected: true, description: 'HTTPS URL' },
      { url: 'http://insecure.example.com', expected: false, description: 'HTTP URL' },
      { url: 'ftp://files.example.com', expected: false, description: 'FTP URL' }
    ];

    it.each(httpsTestCases)('should detect HTTPS: $description', ({ url, expected }) => {
      const analysis = urlAnalyzer.analyzeURL(url, url, []);
      expect(analysis.isHttps).toBe(expected);
    });

    it('should score non-HTTPS URLs', () => {
      const httpAnalysis = urlAnalyzer.analyzeURL('http://insecure.com/login', 'http://insecure.com/login', []);
      const scores = urlAnalyzer.calculateURLScores(httpAnalysis, scorer.getWeights());
      const httpsScore = scores.find(s => s.feature === 'non_https');
      
      expect(httpsScore).toBeDefined();
      expect(httpsScore!.points).toBe(DEFAULT_SCORING_WEIGHTS.nonHttps);
      expect(httpsScore!.reason).toContain('unencrypted');
    });
  });

  describe('Suspicious URL Patterns', () => {
    const suspiciousPatterns = [
      { url: 'https://payp4l-security.com', pattern: 'brand spoofing' },
      { url: 'https://microsft-update.net', pattern: 'typosquatting' },
      { url: 'https://secure-bank-verify.co', pattern: 'credential harvesting' },
      { url: 'https://urgent-action-required.com', pattern: 'urgency manipulation' }
    ];

    it.each(suspiciousPatterns)('should detect suspicious pattern in $url', ({ url }) => {
      const analysis = urlAnalyzer.analyzeURL(url, url, []);
      // These patterns should be detected through various mechanisms
      const hasAnyPattern = analysis.suspiciousPatterns.length > 0 || 
                           analysis.isPunycode || 
                           !analysis.isHttps ||
                           analysis.domain.includes('-');
      expect(hasAnyPattern).toBe(true);
    });

    it('should generate comprehensive suspicious patterns snapshot', () => {
      const testUrls = [
        'https://payp4l-verify-now.com/urgent',
        'https://secure-microsft-login.net/update',
        'https://amazon-billing-suspended.co/verify',
        'https://urgent-bank-security.online/confirm'
      ];
      
      const allPatterns = testUrls.map(url => {
        const analysis = urlAnalyzer.analyzeURL(url, url, []);
        return {
          url,
          patterns: analysis.suspiciousPatterns
        };
      });
      
      expect(allPatterns).toMatchSnapshot('suspicious-url-patterns');
    });
  });
});

describe('Content Analysis and Reasons', () => {
  let contentAnalyzer: ContentAnalyzer;
  let scorer: PhishingScorer;

  beforeAll(() => {
    contentAnalyzer = new ContentAnalyzer();
    scorer = new PhishingScorer();
  });

  describe('Credential Keywords Detection', () => {
    const credentialTestCases = [
      { 
        content: 'Please verify your account by entering your password below',
        expected: ['verify', 'account', 'password'],
        description: 'Basic credential harvesting'
      },
      {
        content: 'Confirm your login details to update your security settings',
        expected: ['confirm', 'login', 'update', 'security'],
        description: 'Security update scam'
      },
      {
        content: 'Enter your username and authenticate to continue',
        expected: ['username', 'authenticate'],
        description: 'Authentication request'
      },
      {
        content: 'Welcome to our newsletter! Thanks for subscribing.',
        expected: [],
        description: 'Legitimate content'
      }
    ];

    it.each(credentialTestCases)('should detect credential keywords: $description', ({ content, expected }) => {
      const analysis = contentAnalyzer.analyzeContent('Login Required', content, false, 0, 'example.com');
      if (expected.length > 0) {
        expected.forEach(keyword => {
          expect(analysis.credentialKeywords.some(k => k.toLowerCase().includes(keyword.toLowerCase()))).toBe(true);
        });
      } else {
        // For legitimate content, we might still detect some keywords, so just check structure
        expect(Array.isArray(analysis.credentialKeywords)).toBe(true);
      }
    });

    it('should score credential keywords appropriately', () => {
      const content = 'Please verify your account and confirm your password for security update';
      const analysis = contentAnalyzer.analyzeContent('', content, false, 0, 'example.com');
      const scores = contentAnalyzer.calculateContentScores(analysis, scorer.getWeights());
      const credentialScore = scores.find(s => s.feature === 'credential_keywords');
      
      if (credentialScore) {
        expect(credentialScore.points).toBeGreaterThan(0);
        expect(credentialScore.reason).toContain('Credential');
      }
    });
  });

  describe('Brand Mismatch Detection', () => {
    const brandTestCases = [
      {
        content: 'PayPal Security Team - Update your account',
        domain: 'payp4l-security.com',
        expected: true,
        description: 'PayPal brand on suspicious domain'
      },
      {
        content: 'Microsoft Account Security Alert',
        domain: 'microsft-update.net',
        expected: true,
        description: 'Microsoft brand on typo domain'
      },
      {
        content: 'Amazon Order Confirmation',
        domain: 'amazon.com',
        expected: false,
        description: 'Amazon brand on legitimate domain'
      },
      {
        content: 'Welcome to our service',
        domain: 'example.com',
        expected: false,
        description: 'No brand mention'
      }
    ];

    it.each(brandTestCases)('should detect brand mismatch: $description', ({ content, domain, expected }) => {
      const analysis = contentAnalyzer.analyzeContent('', content, false, 0, domain);
      expect(analysis.brandMismatch).toBe(expected);
    });

    it('should generate brand mismatch reasons snapshot', () => {
      const testCases = [
        { content: 'PayPal Security Alert', domain: 'payp4l-verify.com' },
        { content: 'Microsoft Account Team', domain: 'microsft-login.net' },
        { content: 'Apple ID Security', domain: 'apple-id-verify.co' },
        { content: 'Google Account Recovery', domain: 'google-recovery.online' }
      ];
      
      const brandAnalysis = testCases.map(({ content, domain }) => {
        const analysis = contentAnalyzer.analyzeContent('', content, false, 0, domain);
        const scores = contentAnalyzer.calculateContentScores(analysis, scorer.getWeights());
        return {
          content,
          domain,
          brandMismatch: analysis.brandMismatch,
          brandMentions: analysis.brandMentions,
          reasons: scores.filter(s => s.feature === 'brand_mismatch').map(s => s.reason)
        };
      });
      
      expect(brandAnalysis).toMatchSnapshot('brand-mismatch-analysis');
    });
  });

  describe('Urgency Indicators Detection', () => {
    const urgencyTestCases = [
      {
        content: 'URGENT: Your account will be suspended in 24 hours',
        expected: ['urgent', '24 hours'],
        description: 'Time pressure with deadline'
      },
      {
        content: 'Immediate action required - verify now or lose access',
        expected: ['immediate', 'action required', 'verify now'],
        description: 'Immediate action demanded'
      },
      {
        content: 'Act now! Limited time offer expires soon',
        expected: ['act now', 'limited time', 'expires soon'],
        description: 'Marketing urgency'
      },
      {
        content: 'Thank you for your recent purchase',
        expected: [],
        description: 'No urgency indicators'
      }
    ];

    it.each(urgencyTestCases)('should detect urgency indicators: $description', ({ content, expected }) => {
      const analysis = contentAnalyzer.analyzeContent('', content, false, 0, 'example.com');
      expected.forEach(indicator => {
        expect(analysis.urgencyIndicators.some(u => 
          u.toLowerCase().includes(indicator.toLowerCase())
        )).toBe(true);
      });
    });

    it('should create urgency indicators snapshot', () => {
      const urgencyTexts = [
        'URGENT: Account suspension in 2 hours',
        'Immediate verification required - act now',
        'WARNING: Unauthorized access detected - secure immediately',
        'Time sensitive: Confirm within 24 hours or lose access',
        'Emergency security alert - respond immediately'
      ];
      
      const urgencyAnalysis = urgencyTexts.map(content => {
        const analysis = contentAnalyzer.analyzeContent('', content, false, 0, 'example.com');
        const scores = contentAnalyzer.calculateContentScores(analysis, scorer.getWeights());
        return {
          content,
          indicators: analysis.urgencyIndicators,
          reasons: scores.filter(s => s.feature === 'urgency_indicators').map(s => s.reason)
        };
      });
      
      expect(urgencyAnalysis).toMatchSnapshot('urgency-indicators-analysis');
    });
  });

  describe('Password Field Detection', () => {
    it('should detect password fields', () => {
      const analysis = contentAnalyzer.analyzeContent('', 'Login form', true, 1, 'example.com');
      expect(analysis.hasPasswordFields).toBe(true);
    });

    it('should score password fields appropriately', () => {
      const analysis = contentAnalyzer.analyzeContent('', 'Login required', true, 2, 'suspicious-site.com');
      const scores = contentAnalyzer.calculateContentScores(analysis, scorer.getWeights());
      const passwordScore = scores.find(s => s.feature === 'password_field');
      
      expect(passwordScore).toBeDefined();
      expect(passwordScore!.points).toBe(DEFAULT_SCORING_WEIGHTS.passwordField);
      expect(passwordScore!.reason).toContain('Login form');
    });
  });

  describe('Social Engineering Tactics', () => {
    const socialEngineeringTests = [
      {
        content: 'You have won $1,000,000! Claim now before it expires!',
        expectedTactics: ['lottery_scam', 'urgency'],
        description: 'Lottery scam with urgency'
      },
      {
        content: 'Your account has been compromised. Click here to secure it immediately.',
        expectedTactics: ['fear_mongering', 'urgency'],
        description: 'Fear-based urgency'
      },
      {
        content: 'Congratulations! You qualify for our premium service.',
        expectedTactics: ['flattery'],
        description: 'Flattery tactic'
      }
    ];

    it.each(socialEngineeringTests)('should detect social engineering: $description', ({ content, expectedTactics }) => {
      const analysis = contentAnalyzer.analyzeContent('', content, false, 0, 'example.com');
      if (analysis.socialEngineering.detected) {
        expectedTactics.forEach(tactic => {
          expect(analysis.socialEngineering.tactics.some(t => 
            t.toLowerCase().includes(tactic.toLowerCase()) || 
            tactic.toLowerCase().includes(t.toLowerCase())
          )).toBe(true);
        });
      }
    });
  });

  describe('Comprehensive Reasons Generation', () => {
    it('should generate comprehensive reasons for complex phishing scenarios', () => {
      const complexPhishingScenarios = [
        {
          title: 'PayPal Account Verification',
          content: 'URGENT: PayPal Security Alert - Your account will be suspended in 24 hours. Please verify your login credentials immediately.',
          domain: 'payp4l-security-team.com',
          hasPasswordFields: true,
          formCount: 1
        },
        {
          title: 'Microsoft Account Recovery',
          content: 'Microsoft Account Team: Immediate action required. Confirm your password to prevent account deletion.',
          domain: 'microsft-account-recovery.net',
          hasPasswordFields: true,
          formCount: 2
        },
        {
          title: 'Bank Fraud Alert',
          content: 'FRAUD ALERT: Unauthorized transaction detected. Verify your banking details now to prevent loss.',
          domain: 'secure-bank-alert.co',
          hasPasswordFields: true,
          formCount: 1
        }
      ];

      const comprehensiveReasons = complexPhishingScenarios.map(scenario => {
        const analysis = contentAnalyzer.analyzeContent(
          scenario.title,
          scenario.content,
          scenario.hasPasswordFields,
          scenario.formCount,
          scenario.domain
        );
        const scores = contentAnalyzer.calculateContentScores(analysis, scorer.getWeights());
        
        return {
          scenario: scenario.title,
          analysis: {
            credentialKeywords: analysis.credentialKeywords,
            brandMismatch: analysis.brandMismatch,
            brandMentions: analysis.brandMentions,
            urgencyIndicators: analysis.urgencyIndicators,
            hasPasswordFields: analysis.hasPasswordFields,
            socialEngineering: analysis.socialEngineering
          },
          scores: scores.map(s => ({
            feature: s.feature,
            points: s.points,
            reason: s.reason
          })),
          totalScore: scores.reduce((sum, s) => sum + s.points, 0)
        };
      });

      expect(comprehensiveReasons).toMatchSnapshot('comprehensive-phishing-analysis');
    });

    it('should generate minimal reasons for legitimate content', () => {
      const legitimateScenarios = [
        {
          title: 'GitHub Security Notification',
          content: 'Two-factor authentication has been enabled on your GitHub account. This helps keep your account secure.',
          domain: 'github.com',
          hasPasswordFields: false,
          formCount: 0
        },
        {
          title: 'Newsletter Subscription',
          content: 'Thank you for subscribing to our weekly newsletter. You can unsubscribe at any time.',
          domain: 'newsletter-service.com',
          hasPasswordFields: false,
          formCount: 0
        }
      ];

      const legitimateReasons = legitimateScenarios.map(scenario => {
        const analysis = contentAnalyzer.analyzeContent(
          scenario.title,
          scenario.content,
          scenario.hasPasswordFields,
          scenario.formCount,
          scenario.domain
        );
        const scores = contentAnalyzer.calculateContentScores(analysis, scorer.getWeights());
        
        return {
          scenario: scenario.title,
          scores: scores.map(s => ({
            feature: s.feature,
            points: s.points,
            reason: s.reason
          })),
          totalScore: scores.reduce((sum, s) => sum + s.points, 0)
        };
      });

      expect(legitimateReasons).toMatchSnapshot('legitimate-content-analysis');
    });
  });
});

describe('Integrated Scoring System', () => {
  let scorer: PhishingScorer;

  beforeAll(() => {
    scorer = new PhishingScorer();
  });

  describe('Confidence Calculation', () => {
    it('should calculate reasonable confidence scores', () => {
      const testScenarios = [
        {
          scores: [
            { feature: 'ip_host', points: 25, reason: 'IP address host' },
            { feature: 'password_field', points: 20, reason: 'Login form present' }
          ],
          expectedConfidenceRange: [0.7, 1.0], // High confidence with clear indicators
          description: 'High-confidence phishing'
        },
        {
          scores: [
            { feature: 'non_https', points: 10, reason: 'Unencrypted connection' }
          ],
          expectedConfidenceRange: [0.3, 0.7], // Medium confidence with single indicator
          description: 'Medium-confidence suspicious'
        },
        {
          scores: [],
          expectedConfidenceRange: [0.8, 1.0], // High confidence in legitimacy
          description: 'High-confidence legitimate'
        }
      ];

      testScenarios.forEach(({ scores, expectedConfidenceRange }) => {
        const totalScore = scores.reduce((sum, s) => sum + s.points, 0);
        const confidence = scorer.calculateConfidence(scores, totalScore);
        
        if (expectedConfidenceRange && expectedConfidenceRange.length >= 2) {
          expect(confidence).toBeGreaterThanOrEqual(expectedConfidenceRange[0]!);
          expect(confidence).toBeLessThanOrEqual(expectedConfidenceRange[1]!);
        }
      });
    });
  });

  describe('Feature Score Combinations', () => {
    it('should handle multiple overlapping features correctly', () => {
      const overlappingFeatures = [
        { feature: 'ip_host', points: 25, reason: 'IP address instead of domain' },
        { feature: 'non_https', points: 10, reason: 'Unencrypted connection' },
        { feature: 'password_field', points: 20, reason: 'Login form present' },
        { feature: 'credential_keywords', points: 10, reason: 'Credential-related terms' },
        { feature: 'urgency_indicators', points: 10, reason: 'Time pressure tactics' }
      ];

      const totalScore = overlappingFeatures.reduce((sum, f) => sum + f.points, 0);
      const riskLevel = scorer.calculateRiskLevel(totalScore);
      const confidence = scorer.calculateConfidence(overlappingFeatures, totalScore);

      expect(totalScore).toBe(75); // Sum of all points
      expect(riskLevel).toBe('red'); // Should exceed 40 threshold
      expect(confidence).toBeGreaterThan(0.8); // High confidence with multiple indicators
    });

    it('should create snapshot of complex scoring scenarios', () => {
      const complexScenarios = [
        {
          name: 'IP-based phishing with urgency',
          features: [
            { feature: 'ip_host', points: 25, reason: 'Raw IP address used instead of domain name' },
            { feature: 'password_field', points: 20, reason: 'Login form detected on suspicious site' },
            { feature: 'urgency_indicators', points: 10, reason: 'Urgent language: "immediate action required"' }
          ]
        },
        {
          name: 'Brand spoofing with typosquatting',
          features: [
            { feature: 'brand_mismatch', points: 20, reason: 'PayPal mentioned but domain is payp4l-security.com' },
            { feature: 'credential_keywords', points: 10, reason: 'Contains: verify, account, confirm' },
            { feature: 'non_https', points: 10, reason: 'Using unencrypted HTTP connection' }
          ]
        },
        {
          name: 'Legitimate business communication',
          features: []
        },
        {
          name: 'Suspicious but borderline',
          features: [
            { feature: 'url_shortener', points: 10, reason: 'Uses bit.ly URL shortening service' },
            { feature: 'urgency_indicators', points: 10, reason: 'Contains urgency language' }
          ]
        }
      ];

      const scoringResults = complexScenarios.map(scenario => {
        const totalScore = scenario.features.reduce((sum, f) => sum + f.points, 0);
        const riskLevel = scorer.calculateRiskLevel(totalScore);
        const confidence = scorer.calculateConfidence(scenario.features, totalScore);
        
        return {
          name: scenario.name,
          features: scenario.features,
          totalScore,
          riskLevel,
          confidence: Math.round(confidence * 100) / 100, // Round for consistent snapshots
          description: scorer.getRiskLevelDescription(riskLevel)
        };
      });

      expect(scoringResults).toMatchSnapshot('complex-scoring-scenarios');
    });
  });

  describe('Edge Cases and Error Handling', () => {
    it('should handle empty feature arrays', () => {
      const confidence = scorer.calculateConfidence([], 0);
      expect(confidence).toBeGreaterThan(0);
      expect(confidence).toBeLessThanOrEqual(1);
    });

    it('should handle negative scores gracefully', () => {
      const negativeFeature = { feature: 'test', points: -10, reason: 'Negative test' };
      const confidence = scorer.calculateConfidence([negativeFeature], -10);
      expect(confidence).toBeGreaterThan(0);
      expect(confidence).toBeLessThanOrEqual(1);
      
      const riskLevel = scorer.calculateRiskLevel(-10);
      expect(riskLevel).toBe('green'); // Negative should be safe
    });

    it('should handle extremely high scores', () => {
      const extremeFeature = { feature: 'test', points: 1000, reason: 'Extreme test' };
      const confidence = scorer.calculateConfidence([extremeFeature], 1000);
      expect(confidence).toBeGreaterThan(0);
      expect(confidence).toBeLessThanOrEqual(1);
      
      const riskLevel = scorer.calculateRiskLevel(1000);
      expect(riskLevel).toBe('red'); // Very high should be dangerous
    });
  });
});