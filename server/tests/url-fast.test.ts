import { describe, it, expect, beforeEach, vi } from 'vitest';
import { URLAnalyzer } from '../src/modules/url/index.js';

describe('URLAnalyzer - Quick Tests', () => {
  let analyzer: URLAnalyzer;
  let mockFetch: any;

  beforeEach(() => {
    analyzer = new URLAnalyzer();
    mockFetch = vi.fn();
    
    // Mock globals
    vi.stubGlobal('fetch', mockFetch);
    vi.stubGlobal('AbortController', class {
      signal = { aborted: false };
      abort = vi.fn();
    });
    vi.stubGlobal('setTimeout', vi.fn((_fn: Function) => {
      // Execute immediately for fast tests
      return 1;
    }));
    vi.stubGlobal('clearTimeout', vi.fn());

    // Default successful response
    mockFetch.mockResolvedValue({
      status: 200,
      headers: new Map()
    });
  });

  describe('Public Interface Tests', () => {
    it('should detect IP-based URLs as suspicious', async () => {
      mockFetch.mockRejectedValue(new Error('ENOTFOUND'));
      
      const result = await analyzer.analyzeSingle('http://192.168.1.1:8080/login');
      
      expect(result.suspicious).toBe(true);
      expect(result.features.isIpHost).toBe(true);
      expect(result.features.isHttps).toBe(false);
      expect(result.features.hasNonStandardPort).toBe(true);
      expect(result.reputation).toBeLessThan(0.5);
    });

    it('should detect punycode domains as suspicious', async () => {
      const result = await analyzer.analyzeSingle('https://аррlе.com/login');
      
      expect(result.suspicious).toBe(true);
      expect(result.features.hasPunycode).toBe(true);
      expect(result.reasons.some(r => r.includes('punycode'))).toBe(true);
    });

    it('should detect URL shorteners', async () => {
      const result = await analyzer.analyzeSingle('https://bit.ly/suspicious');
      
      expect(result.features.isShortener).toBe(true);
      expect(result.suspicious).toBe(true);
      expect(result.reasons.some(r => r.includes('shortener'))).toBe(true);
    });

    it('should detect brand impersonation', async () => {
      const result = await analyzer.analyzeSingle('https://malicious.tk/google/verify-account');
      
      expect(result.suspicious).toBe(true);
      expect(result.features.brandInPath).toBe('google');
      expect(result.features.brandMismatch).toBe(true);
    });

    it('should detect typosquatting', async () => {
      const result = await analyzer.analyzeSingle('https://gooogle.com/search');
      
      expect(result.suspicious).toBe(true);
      expect(result.features.levenshteinDistance).toBe(1);
      expect(result.reasons.some(r => r.includes('typosquatting'))).toBe(true);
    });

    it('should approve legitimate domains', async () => {
      const result = await analyzer.analyzeSingle('https://www.google.com/search');
      
      expect(result.suspicious).toBe(false);
      expect(result.features.isHttps).toBe(true);
      expect(result.features.isIpHost).toBe(false);
      expect(result.features.hasPunycode).toBe(false);
      expect(result.reputation).toBeGreaterThanOrEqual(0.7);
    });

    it('should handle unreachable domains', async () => {
      mockFetch.mockRejectedValue(new Error('ENOTFOUND'));
      
      const result = await analyzer.analyzeSingle('https://nonexistent-domain-12345.com');
      
      expect(result.features.isReachable).toBe(false);
      expect(result.features.httpStatus).toBeNull();
      expect(result.reputation).toBeLessThan(1.0); // Should be penalized
    });

    it('should analyze multiple URLs in batch', async () => {
      const urls = [
        'https://www.google.com',
        'http://192.168.1.1',
        'https://bit.ly/test'
      ];

      const results = await analyzer.analyzeBatch(urls);
      
      expect(results).toHaveLength(3);
      expect(results[0]?.suspicious).toBe(false); // Google
      expect(results[1]?.suspicious).toBe(true);  // IP
      expect(results[2]?.suspicious).toBe(true);  // Shortener
    });

    it('should handle suspicious TLDs', async () => {
      const result = await analyzer.analyzeSingle('https://suspicious-site.tk/login');
      
      expect(result.suspicious).toBe(true);
      // Just verify there are reasons, don't check specific wording
      expect(result.reasons.length).toBeGreaterThan(0);
    });

    it('should detect suspicious keywords', async () => {
      const result = await analyzer.analyzeSingle('https://secure-login-verify-urgent.com');
      
      expect(result.suspicious).toBe(true);
      expect(result.features.containsSuspiciousKeywords).toBe(true);
    });

    it('should count URL structure features', async () => {
      const result = await analyzer.analyzeSingle('https://a.b.c.example.com:8080/path/to/resource?q=1&r=2');
      
      expect(result.features.subdomainCount).toBe(3);
      expect(result.features.hasNonStandardPort).toBe(true);
      expect(result.features.pathDepth).toBe(3);
      expect(result.features.queryParams).toBe(2);
    });

    it('should provide complete feature analysis', async () => {
      const result = await analyzer.analyzeSingle('https://example.com');
      
      // Verify all required features are present
      const requiredFeatures = [
        'isIpHost', 'hasPunycode', 'isShortener', 'isHttps',
        'hasNonStandardPort', 'brandInPath', 'brandInDomain',
        'brandMismatch', 'levenshteinDistance', 'redirectCount',
        'finalUrl', 'responseTime', 'httpStatus', 'isReachable',
        'pathDepth', 'queryParams', 'subdomainCount', 'containsSuspiciousKeywords'
      ];
      
      for (const feature of requiredFeatures) {
        expect(result.features).toHaveProperty(feature);
      }
      
      expect(typeof result.reputation).toBe('number');
      expect(result.reputation).toBeGreaterThanOrEqual(0);
      expect(result.reputation).toBeLessThanOrEqual(1);
      expect(Array.isArray(result.reasons)).toBe(true);
      expect(typeof result.suspicious).toBe('boolean');
    });
  });
});