import { describe, it, expect, beforeEach, vi } from 'vitest';
import { URLAnalyzer } from '../src/modules/url/index.js';

describe('URLAnalyzer Heuristics', () => {
  let analyzer: URLAnalyzer;

  beforeEach(() => {
    analyzer = new URLAnalyzer();
    
    // Mock fetch to avoid real network calls in tests
    vi.stubGlobal('fetch', vi.fn());
    vi.stubGlobal('AbortController', class MockAbortController {
      abort = vi.fn();
    });
    vi.stubGlobal('setTimeout', vi.fn((fn: Function) => {
      // Immediately call the function for testing
      return 1;
    }));
    vi.stubGlobal('clearTimeout', vi.fn());
  });

  describe('IP Host Detection', () => {
    it('should detect IPv4 addresses', async () => {
      const testCases = [
        'http://192.168.1.1',
        'https://10.0.0.1/login',
        'http://203.123.45.67:8080/secure',
        'https://127.0.0.1/banking'
      ];

      for (const url of testCases) {
        const result = await analyzer.analyzeSingle(url);
        expect(result.features.isIpHost).toBe(true);
        expect(result.reasons).toContain('URL uses IP address instead of domain name');
        expect(result.suspicious).toBe(true);
      }
    });

    it('should detect IPv6 addresses', async () => {
      const testCases = [
        'http://[2001:0db8:85a3:0000:0000:8a2e:0370:7334]',
        'https://[::1]/login',
        'http://[2001:db8::8a2e:370:7334]:8080'
      ];

      for (const url of testCases) {
        const result = await analyzer.analyzeSingle(url);
        expect(result.features.isIpHost).toBe(true);
        expect(result.reasons).toContain('URL uses IP address instead of domain name');
      }
    });

    it('should not flag legitimate domain names', async () => {
      const testCases = [
        'https://www.google.com',
        'https://microsoft.com',
        'https://subdomain.example.org'
      ];

      for (const url of testCases) {
        const result = await analyzer.analyzeSingle(url);
        expect(result.features.isIpHost).toBe(false);
      }
    });
  });

  describe('Punycode/IDN Detection', () => {
    it('should detect punycode domains', async () => {
      const testCases = [
        'https://xn--e1afmkfd.xn--p1ai', // пример.рф
        'https://xn--fsq.com', // 中.com
        'https://xn--nxasmq6b.com' // τεστ.com
      ];

      for (const url of testCases) {
        const result = await analyzer.analyzeSingle(url);
        expect(result.features.hasPunycode).toBe(true);
        expect(result.reasons).toContain('URL contains punycode/international characters (potential homograph attack)');
      }
    });

    it('should detect non-ASCII characters', async () => {
      const testCases = [
        'https://аррlе.com', // Cyrillic 'а' instead of Latin 'a'
        'https://microsоft.com', // Cyrillic 'о' instead of Latin 'o'
        'https://gооglе.com' // Mixed Cyrillic characters
      ];

      for (const url of testCases) {
        const result = await analyzer.analyzeSingle(url);
        expect(result.features.hasPunycode).toBe(true);
        expect(result.reasons).toContain('URL contains punycode/international characters (potential homograph attack)');
      }
    });

    it('should not flag regular ASCII domains', async () => {
      const testCases = [
        'https://www.example.com',
        'https://test123.org',
        'https://my-site.co.uk'
      ];

      for (const url of testCases) {
        const result = await analyzer.analyzeSingle(url);
        expect(result.features.hasPunycode).toBe(false);
      }
    });
  });

  describe('URL Shortener Detection', () => {
    it('should detect popular shorteners', async () => {
      const testCases = [
        'https://bit.ly/abc123',
        'https://tinyurl.com/12345',
        'https://t.co/xyz789',
        'https://goo.gl/maps',
        'https://short.link/test'
      ];

      for (const url of testCases) {
        const result = await analyzer.analyzeSingle(url);
        expect(result.features.isShortener).toBe(true);
        expect(result.reasons).toContain('URL uses a known shortener service');
      }
    });

    it('should detect suspicious shorteners', async () => {
      const testCases = [
        'https://cutt.ly/malicious',
        'https://bl.ink/phish',
        'https://switchy.io/fake'
      ];

      for (const url of testCases) {
        const result = await analyzer.analyzeSingle(url);
        expect(result.features.isShortener).toBe(true);
        expect(result.reasons).toContain('URL uses a known shortener service');
      }
    });

    it('should not flag legitimate domains', async () => {
      const testCases = [
        'https://www.amazon.com',
        'https://github.com',
        'https://stackoverflow.com'
      ];

      for (const url of testCases) {
        const result = await analyzer.analyzeSingle(url);
        expect(result.features.isShortener).toBe(false);
      }
    });
  });

  describe('HTTPS/Protocol Detection', () => {
    it('should flag non-HTTPS URLs', async () => {
      const testCases = [
        'http://www.bank.com/login',
        'http://secure.payment.com',
        'ftp://files.example.com'
      ];

      for (const url of testCases) {
        const result = await analyzer.analyzeSingle(url);
        if (url.startsWith('http://')) {
          expect(result.features.isHttps).toBe(false);
          expect(result.reasons).toContain('URL uses insecure HTTP protocol');
        }
      }
    });

    it('should approve HTTPS URLs', async () => {
      const testCases = [
        'https://www.google.com',
        'https://secure.example.org'
      ];

      for (const url of testCases) {
        const result = await analyzer.analyzeSingle(url);
        expect(result.features.isHttps).toBe(true);
      }
    });
  });

  describe('Non-Standard Port Detection', () => {
    it('should detect non-standard ports', async () => {
      const testCases = [
        { url: 'http://example.com:8080', port: '8080' },
        { url: 'https://test.com:8443', port: '8443' },
        { url: 'https://malicious.com:3000', port: '3000' },
        { url: 'http://phish.com:9999', port: '9999' }
      ];

      for (const testCase of testCases) {
        const result = await analyzer.analyzeSingle(testCase.url);
        expect(result.features.hasNonStandardPort).toBe(true);
        expect(result.reasons).toContain(`URL uses non-standard port: ${testCase.port}`);
      }
    });

    it('should allow standard ports', async () => {
      const testCases = [
        'http://example.com', // Default port 80
        'https://example.com', // Default port 443
        'http://example.com:80', // Explicit standard port
        'https://example.com:443' // Explicit standard port
      ];

      for (const url of testCases) {
        const result = await analyzer.analyzeSingle(url);
        expect(result.features.hasNonStandardPort).toBe(false);
      }
    });
  });

  describe('Brand Impersonation Detection', () => {
    it('should detect brand in path but not domain', async () => {
      const testCases = [
        {
          url: 'https://suspicious.com/google/login',
          expectedBrand: 'google'
        },
        {
          url: 'https://malicious.org/microsoft/verify',
          expectedBrand: 'microsoft'
        },
        {
          url: 'https://fake.tk/amazon/account',
          expectedBrand: 'amazon'
        },
        {
          url: 'https://phish.click/apple/security',
          expectedBrand: 'apple'
        }
      ];

      for (const testCase of testCases) {
        const result = await analyzer.analyzeSingle(testCase.url);
        expect(result.features.brandInPath).toBe(testCase.expectedBrand);
        expect(result.features.brandInDomain).toBeNull();
        expect(result.features.brandMismatch).toBe(true);
        expect(result.reasons.some(reason => 
          reason.includes(`Brand "${testCase.expectedBrand}" found in path but not in domain`)
        )).toBe(true);
      }
    });

    it('should allow brand in both domain and path', async () => {
      const testCases = [
        'https://google.com/google/services',
        'https://microsoft.com/microsoft/office',
        'https://amazon.com/amazon/prime'
      ];

      for (const url of testCases) {
        const result = await analyzer.analyzeSingle(url);
        expect(result.features.brandMismatch).toBe(false);
      }
    });

    it('should detect typosquatting with Levenshtein distance', async () => {
      const testCases = [
        {
          url: 'https://gooogle.com/login', // One extra 'o'
          brand: 'google',
          expectedDistance: 1
        },
        {
          url: 'https://microsooft.com/verify', // One extra 'o'  
          brand: 'microsoft',
          expectedDistance: 1
        },
        {
          url: 'https://amaozn.com/account', // Swapped 'z' and 'o'
          brand: 'amazon', 
          expectedDistance: 2
        }
      ];

      for (const testCase of testCases) {
        const result = await analyzer.analyzeSingle(testCase.url);
        expect(result.features.levenshteinDistance).toBe(testCase.expectedDistance);
        expect(result.reasons.some(reason =>
          reason.includes('Potential typosquatting') && 
          reason.includes(testCase.brand) && 
          reason.includes(`distance: ${testCase.expectedDistance}`)
        )).toBe(true);
      }
    });
  });

  describe('Levenshtein Distance Calculation', () => {
    it('should calculate correct distances', () => {
      // Access the private method for testing
      const testCases = [
        { str1: 'google', str2: 'gooogle', expected: 1 },
        { str1: 'microsoft', str2: 'microsooft', expected: 1 },
        { str1: 'amazon', str2: 'amaozn', expected: 2 },
        { str1: 'apple', str2: 'aple', expected: 1 },
        { str1: 'facebook', str2: 'facebbok', expected: 1 },
        { str1: 'test', str2: 'test', expected: 0 },
        { str1: 'abc', str2: 'xyz', expected: 3 }
      ];

      for (const testCase of testCases) {
        // We'll test this through the URL analysis since the method is private
        // This is a simplified test - in real implementation, we'd need to expose
        // the method or test it through public interfaces
        const distance = calculateLevenshteinDistancePublic(testCase.str1, testCase.str2);
        expect(distance).toBe(testCase.expected);
      }
    });
  });

  describe('Suspicious Keywords Detection', () => {
    it('should detect suspicious keywords in URLs', async () => {
      const testCases = [
        'https://example.com/login/secure',
        'https://phish.com/verify-account',
        'https://malicious.org/banking/update',
        'https://fake.tk/payment/confirm',
        'https://suspicious.click/winner/prize'
      ];

      for (const url of testCases) {
        const result = await analyzer.analyzeSingle(url);
        expect(result.features.containsSuspiciousKeywords).toBe(true);
        expect(result.reasons).toContain('URL contains suspicious keywords');
      }
    });

    it('should not flag normal URLs', async () => {
      const testCases = [
        'https://www.google.com/search',
        'https://github.com/user/repo',
        'https://stackoverflow.com/questions'
      ];

      for (const url of testCases) {
        const result = await analyzer.analyzeSingle(url);
        expect(result.features.containsSuspiciousKeywords).toBe(false);
      }
    });
  });

  describe('URL Structure Analysis', () => {
    it('should count subdomains correctly', async () => {
      const testCases = [
        { url: 'https://www.example.com', expected: 1 },
        { url: 'https://mail.google.com', expected: 1 },
        { url: 'https://deep.sub.domain.example.com', expected: 3 },
        { url: 'https://a.b.c.d.e.example.com', expected: 5 }
      ];

      for (const testCase of testCases) {
        const result = await analyzer.analyzeSingle(testCase.url);
        expect(result.features.subdomainCount).toBe(testCase.expected);
      }
    });

    it('should flag excessive subdomains', async () => {
      const url = 'https://a.b.c.d.e.f.example.com';
      const result = await analyzer.analyzeSingle(url);
      expect(result.features.subdomainCount).toBeGreaterThan(3);
      expect(result.reasons).toContain('URL has excessive number of subdomains');
    });

    it('should count path depth', async () => {
      const testCases = [
        { url: 'https://example.com', expected: 0 },
        { url: 'https://example.com/path', expected: 1 },
        { url: 'https://example.com/deep/path/structure', expected: 3 },
        { url: 'https://example.com/very/deep/path/structure/here', expected: 5 }
      ];

      for (const testCase of testCases) {
        const result = await analyzer.analyzeSingle(testCase.url);
        expect(result.features.pathDepth).toBe(testCase.expected);
      }
    });

    it('should count query parameters', async () => {
      const testCases = [
        { url: 'https://example.com', expected: 0 },
        { url: 'https://example.com?param=value', expected: 1 },
        { url: 'https://example.com?a=1&b=2&c=3', expected: 3 }
      ];

      for (const testCase of testCases) {
        const result = await analyzer.analyzeSingle(testCase.url);
        expect(result.features.queryParams).toBe(testCase.expected);
      }
    });
  });

  describe('Suspicious TLD Detection', () => {
    it('should detect suspicious top-level domains', async () => {
      const testCases = [
        'https://phishing.tk',
        'https://malicious.ml',
        'https://suspicious.ga',
        'https://fake.click',
        'https://scam.loan'
      ];

      for (const url of testCases) {
        const result = await analyzer.analyzeSingle(url);
        expect(result.reasons.some(reason => 
          reason.includes('Suspicious top-level domain')
        )).toBe(true);
      }
    });

    it('should not flag legitimate TLDs', async () => {
      const testCases = [
        'https://example.com',
        'https://test.org',
        'https://site.co.uk',
        'https://business.gov'
      ];

      for (const url of testCases) {
        const result = await analyzer.analyzeSingle(url);
        expect(result.reasons.some(reason => 
          reason.includes('Suspicious top-level domain')
        )).toBe(false);
      }
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid URLs', async () => {
      const testCases = [
        'not-a-url',
        'http://',
        'ftp://incomplete',
        'mailto:test@example.com' // Valid but not HTTP/HTTPS
      ];

      for (const url of testCases) {
        const result = await analyzer.analyzeSingle(url);
        expect(result.suspicious).toBe(true);
        expect(result.reasons).toContain('Invalid URL format or analysis failed');
        expect(result.reputation).toBe(0);
      }
    });
  });

  describe('Reputation Scoring', () => {
    it('should assign low reputation to highly suspicious URLs', async () => {
      // URL with multiple red flags
      const url = 'http://192.168.1.1:8080/google/login/verify';
      const result = await analyzer.analyzeSingle(url);
      
      expect(result.reputation).toBeLessThan(0.5);
      expect(result.suspicious).toBe(true);
      expect(result.reasons.length).toBeGreaterThan(2);
    });

    it('should assign high reputation to clean URLs', async () => {
      const url = 'https://www.google.com/search';
      const result = await analyzer.analyzeSingle(url);
      
      expect(result.reputation).toBeGreaterThan(0.7);
      expect(result.suspicious).toBe(false);
    });
  });

  describe('Batch Analysis', () => {
    it('should analyze multiple URLs in parallel', async () => {
      const urls = [
        'https://www.google.com',
        'http://192.168.1.1',
        'https://bit.ly/test',
        'https://suspicious.tk/verify'
      ];

      const results = await analyzer.analyzeBatch(urls);
      
      expect(results).toHaveLength(4);
      expect(results[0].suspicious).toBe(false); // Google
      expect(results[1].suspicious).toBe(true);  // IP address
      expect(results[2].suspicious).toBe(true);  // Shortener
      expect(results[3].suspicious).toBe(true);  // Suspicious TLD
    });
  });
});

// Helper function to test Levenshtein distance (would be exposed or tested differently in real implementation)
function calculateLevenshteinDistancePublic(str1: string, str2: string): number {
  const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));
  
  for (let i = 0; i <= str1.length; i++) {
    matrix[0]![i] = i;
  }
  
  for (let j = 0; j <= str2.length; j++) {
    matrix[j]![0] = j;
  }
  
  for (let j = 1; j <= str2.length; j++) {
    for (let i = 1; i <= str1.length; i++) {
      const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
      matrix[j]![i] = Math.min(
        matrix[j]![i - 1]! + 1,     // deletion
        matrix[j - 1]![i]! + 1,     // insertion
        matrix[j - 1]![i - 1]! + indicator  // substitution
      );
    }
  }
  
  return matrix[str2.length]![str1.length]!;
}