// Integration Tests for Unified Phishing Detection System
// Tests the complete system end-to-end

import { PhishingAnalysis } from '../src/modules/phishing-scorer/unified-analyzer.js';

// Simple test framework functions
const describe = (name: string, fn: () => void) => {
  console.log(`\n📋 ${name}`);
  fn();
};

const test = (name: string, fn: () => Promise<void> | void, timeout?: number) => {
  const runTest = async () => {
    try {
      console.log(`  ✅ Running: ${name}`);
      const start = Date.now();
      
      if (timeout) {
        await Promise.race([
          Promise.resolve(fn()),
          new Promise((_, reject) => setTimeout(() => reject(new Error('Test timeout')), timeout))
        ]);
      } else {
        await Promise.resolve(fn());
      }
      
      const duration = Date.now() - start;
      console.log(`     ✓ Passed (${duration}ms)`);
    } catch (error) {
      console.error(`     ❌ Failed: ${(error as Error).message}`);
      throw error;
    }
  };
  
  // Store test for execution
  if (!(global as any).testQueue) (global as any).testQueue = [];
  (global as any).testQueue.push(runTest);
};

const expect = (actual: any) => ({
  toBe: (expected: any) => {
    if (actual !== expected) {
      throw new Error(`Expected ${actual} to be ${expected}`);
    }
  },
  toBeGreaterThan: (expected: number) => {
    if (actual <= expected) {
      throw new Error(`Expected ${actual} to be greater than ${expected}`);
    }
  },
  toBeGreaterThanOrEqual: (expected: number) => {
    if (actual < expected) {
      throw new Error(`Expected ${actual} to be greater than or equal to ${expected}`);
    }
  },
  toBeLessThan: (expected: number) => {
    if (actual >= expected) {
      throw new Error(`Expected ${actual} to be less than ${expected}`);
    }
  },
  toBeLessThanOrEqual: (expected: number) => {
    if (actual > expected) {
      throw new Error(`Expected ${actual} to be less than or equal to ${expected}`);
    }
  },
  toMatch: (pattern: RegExp) => {
    if (!pattern.test(actual)) {
      throw new Error(`Expected ${actual} to match ${pattern}`);
    }
  },
  not: {
    toBe: (expected: any) => {
      if (actual === expected) {
        throw new Error(`Expected ${actual} not to be ${expected}`);
      }
    }
  },
  toHaveLength: (expected: number) => {
    if (!actual || actual.length !== expected) {
      throw new Error(`Expected array to have length ${expected}, got ${actual?.length}`);
    }
  },
  toBeDefined: () => {
    if (actual === undefined) {
      throw new Error('Expected value to be defined');
    }
  },
  toBeUndefined: () => {
    if (actual !== undefined) {
      throw new Error('Expected value to be undefined');
    }
  }
});

describe('Unified Phishing Detection System', () => {
  let analyzer: any;

  beforeAll(async () => {
    analyzer = PhishingAnalysis.createDefault();
    
    // Verify system health before running tests
    const health = await analyzer.healthCheck();
    if (!health.overall) {
      throw new Error('System health check failed before tests');
    }
  });

  afterAll(async () => {
    if (analyzer) {
      await analyzer.cleanup();
    }
  });

  describe('URL Validation', () => {
    test('should validate legitimate URLs', () => {
      const validUrls = [
        'https://www.google.com',
        'https://github.com/microsoft',
        'https://www.paypal.com'
      ];

      validUrls.forEach(url => {
        const validation = PhishingAnalysis.validateUrl(url);
        expect(validation.valid).toBe(true);
        expect(validation.reason).toBeUndefined();
      });
    });

    test('should reject invalid URLs', () => {
      const invalidUrls = [
        '',
        'not-a-url',
        'ftp://example.com', // Valid format but we might want to handle protocols
        'https://' + 'a'.repeat(2050) // Too long
      ];

      invalidUrls.forEach(url => {
        const validation = PhishingAnalysis.validateUrl(url);
        expect(validation.valid).toBe(false);
        expect(validation.reason).toBeDefined();
      });
    });
  });

  describe('Risk Level Scoring', () => {
    test('should classify benign URLs as green', async () => {
      const result = await analyzer.quickAnalyze('https://www.google.com');
      
      expect(result.riskLevel).toBe('green');
      expect(result.score).toBeLessThan(20);
      expect(result.confidence).toBeGreaterThan(0.3);
      expect(Array.isArray(result.reasons)).toBe(true);
    }, 15000); // Extended timeout for web requests

    test('should detect IP-based URLs as high risk', async () => {
      const result = await analyzer.quickAnalyze('https://192.168.1.100/login');
      
      expect(result.riskLevel).toBe('yellow'); // Should be at least yellow due to IP host
      expect(result.score).toBeGreaterThanOrEqual(25);
      expect(result.reasons.some((r: string) => r.includes('IP address'))).toBe(true);
    });

    test('should detect punycode URLs as high risk', async () => {
      const result = await analyzer.quickAnalyze('https://xn--80ak6aa92e.com/login');
      
      expect(result.score).toBeGreaterThanOrEqual(20);
      expect(result.reasons.some((r: string) => r.includes('punycode') || r.includes('international'))).toBe(true);
    });

    test('should detect URL shorteners', async () => {
      const result = await analyzer.quickAnalyze('https://bit.ly/suspicious');
      
      expect(result.score).toBeGreaterThanOrEqual(10);
      expect(result.reasons.some((r: string) => r.includes('shortened') || r.includes('redirect'))).toBe(true);
    });

    test('should penalize non-HTTPS URLs', async () => {
      const result = await analyzer.quickAnalyze('http://example.com/login');
      
      expect(result.score).toBeGreaterThanOrEqual(10);
      expect(result.reasons.some((r: string) => r.includes('HTTP') || r.includes('secure'))).toBe(true);
    });
  });

  describe('Batch Analysis', () => {
    test('should handle multiple URLs correctly', async () => {
      const testUrls = [
        'https://www.google.com',
        'https://192.168.1.100/login',
        'https://bit.ly/test'
      ];

      const results = await analyzer.analyzeUrls(testUrls, { 
        maxConcurrent: 2,
        headless: true,
        timeoutMs: 5000
      });

      expect(results).toHaveLength(3);
      expect(results[0].riskLevel).toBe('green'); // Google should be safe
      expect(results[1].score).toBeGreaterThanOrEqual(25); // IP host should score high
      expect(results[2].score).toBeGreaterThanOrEqual(10); // Shortener should score points
      
      // All should have analysis IDs and timestamps
      results.forEach((result: any) => {
        expect(result.analysisId).toBeDefined();
        expect(result.performanceMetrics.totalTime).toBeGreaterThan(0);
      });
    }, 30000); // Extended timeout for multiple requests
  });

  describe('Configuration Management', () => {
    test('should allow custom scoring weights', async () => {
      const customAnalyzer = PhishingAnalysis.createWithWeights({
        ipHost: 50, // Double the default
        brandMismatch: 30
      });

      const config = customAnalyzer.getScoringConfig();
      expect(config.weights.ipHost).toBe(50);
      expect(config.weights.brandMismatch).toBe(30);
      
      await customAnalyzer.cleanup();
    });

    test('should have correct default weights', () => {
      const defaults = PhishingAnalysis.getDefaultWeights();
      
      expect(defaults.ipHost).toBe(25);
      expect(defaults.punycode).toBe(20);
      expect(defaults.shortener).toBe(10);
      expect(defaults.multipleRedirects).toBe(10);
      expect(defaults.nonHttps).toBe(10);
      expect(defaults.passwordField).toBe(20);
      expect(defaults.credentialKeywords).toBe(10);
      expect(defaults.brandMismatch).toBe(20);
      expect(defaults.urgency).toBe(10);
      expect(defaults.spellingAnomaly).toBe(5);
    });
  });

  describe('Evidence Collection', () => {
    test('should collect comprehensive evidence', async () => {
      const result = await analyzer.analyzeUrl('https://www.example.com', {
        includeScreenshot: true,
        maxScreenshotSize: 500000 // 500KB limit
      });

      expect(result.evidenceBundle).toBeDefined();
      expect(result.evidenceBundle.finalUrl).toBeDefined();
      expect(result.evidenceBundle.redirectChain).toBeDefined();
      expect(result.evidenceBundle.domSnippet).toBeDefined();
      expect(result.evidenceBundle.domSnippetLength).toBeGreaterThanOrEqual(0);
      expect(result.evidenceBundle.analysisTimestamp).toBeDefined();
      
      // Technical details should be present
      expect(result.evidenceBundle.technicalDetails.responseStatus).toBeGreaterThan(0);
      expect(result.evidenceBundle.technicalDetails.loadTime).toBeGreaterThanOrEqual(0);
    }, 20000); // Extended timeout for full analysis
  });

  describe('Error Handling', () => {
    test('should handle invalid URLs gracefully', async () => {
      const result = await analyzer.analyzeUrl('https://this-domain-does-not-exist-12345.com');
      
      // Should still return a result, even if it's an error
      expect(result.originalUrl).toBe('https://this-domain-does-not-exist-12345.com');
      expect(result.analysisId).toBeDefined();
      expect(result.performanceMetrics.totalTime).toBeGreaterThan(0);
      
      // Should have some error indication
      expect(result.humanReadableReasons.some((r: string) => 
        r.includes('error') || r.includes('failed') || r.includes('timeout')
      )).toBe(true);
    }, 15000);

    test('should handle timeout scenarios', async () => {
      // Use a very short timeout to force timeout
      const quickAnalyzer = PhishingAnalysis.createDefault();
      
      try {
        const result = await quickAnalyzer.analyzeUrl('https://httpbin.org/delay/10', {
          timeoutMs: 1000 // 1 second timeout
        });
        
        // Should complete but might have timeout-related evidence
        expect(result).toBeDefined();
        expect(result.analysisId).toBeDefined();
        
      } finally {
        await quickAnalyzer.cleanup();
      }
    }, 10000);
  });

  describe('Performance Metrics', () => {
    test('should track performance metrics accurately', async () => {
      const result = await analyzer.analyzeUrl('https://www.example.com');
      
      expect(result.performanceMetrics.sandboxTime).toBeGreaterThan(0);
      expect(result.performanceMetrics.analysisTime).toBeGreaterThanOrEqual(0);
      expect(result.performanceMetrics.totalTime).toBeGreaterThan(0);
      
      // Total time should be at least sandbox time
      expect(result.performanceMetrics.totalTime).toBeGreaterThanOrEqual(
        result.performanceMetrics.sandboxTime
      );
      
      // Processing time should match total time
      expect(result.processingTime).toBe(result.performanceMetrics.totalTime);
    }, 15000);
  });

  describe('Feature Detection', () => {
    test('should detect multiple risk features', async () => {
      // Use a URL that should trigger multiple features
      const result = await analyzer.quickAnalyze('http://payp4l-security.suspicious.com/urgent-login');
      
      expect(result.score).toBeGreaterThan(20); // Should be at least yellow
      
      // Should detect multiple suspicious patterns
      const features = result.reasons.join(' ').toLowerCase();
      expect(
        features.includes('http') || // Non-HTTPS
        features.includes('suspicious') || // Suspicious domain
        features.includes('urgent') || // Urgency indicators
        features.includes('brand') // Brand spoofing
      ).toBe(true);
    });
  });
});

// Additional utility tests
describe('System Utilities', () => {
  test('should generate unique analysis IDs', async () => {
    const analyzer1 = PhishingAnalysis.createDefault();
    const analyzer2 = PhishingAnalysis.createDefault();
    
    try {
      const result1 = await analyzer1.analyzeUrl('https://example.com');
      const result2 = await analyzer2.analyzeUrl('https://example.com');
      
      expect(result1.analysisId).not.toBe(result2.analysisId);
      expect(result1.analysisId).toMatch(/^analysis_/);
      expect(result2.analysisId).toMatch(/^analysis_/);
      
    } finally {
      await analyzer1.cleanup();
      await analyzer2.cleanup();
    }
  }, 20000);

  test('should provide meaningful confidence scores', async () => {
    const testAnalyzer = PhishingAnalysis.createDefault();
    
    try {
      const result = await testAnalyzer.quickAnalyze('https://www.google.com');
      
      expect(result.confidence).toBeGreaterThanOrEqual(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
      
      // For a well-known safe site, confidence should be reasonably high
      expect(result.confidence).toBeGreaterThan(0.3);
    } finally {
      await testAnalyzer.cleanup();
    }
  });
});

// Test execution runner
async function runAllTests() {
  console.log('🧪 Starting Phishing Detection System Tests\n');
  
  try {
    // Run beforeAll hooks
    if ((global as any).beforeAllQueue) {
      for (const hook of (global as any).beforeAllQueue) {
        await hook();
      }
    }
    
    // Run all tests
    if ((global as any).testQueue) {
      let passed = 0;
      let failed = 0;
      
      for (const test of (global as any).testQueue) {
        try {
          await test();
          passed++;
        } catch (error) {
          failed++;
          console.error(`❌ Test failed: ${(error as Error).message}`);
        }
      }
      
      console.log(`\n📊 Test Results: ${passed} passed, ${failed} failed`);
    }
    
    // Run afterAll hooks
    if ((global as any).afterAllQueue) {
      for (const hook of (global as any).afterAllQueue) {
        await hook();
      }
    }
    
  } catch (error) {
    console.error('❌ Test execution failed:', error);
  }
}

// Export for external use
export { runAllTests };

// Auto-run if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runAllTests().catch(console.error);
}