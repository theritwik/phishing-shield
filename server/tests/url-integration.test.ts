import { describe, it, expect, beforeEach, vi } from 'vitest';
import { URLAnalyzer } from '../src/modules/url/index.js';

// Mock fetch for testing without network calls
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);
vi.stubGlobal('AbortController', class {
  abort = vi.fn();
});
vi.stubGlobal('setTimeout', vi.fn((fn: any) => 1));
vi.stubGlobal('clearTimeout', vi.fn());

describe('URLAnalyzer Integration Tests', () => {
  let analyzer: URLAnalyzer;

  beforeEach(() => {
    analyzer = new URLAnalyzer();
    mockFetch.mockClear();
  });

  describe('Real-world Phishing Examples', () => {
    it('should detect IP-based phishing', async () => {
      const url = 'http://192.168.1.100:8080/secure/login.php';
      
      // Mock network failure for IP address
      mockFetch.mockRejectedValue(new Error('ENOTFOUND'));
      
      const result = await analyzer.analyzeSingle(url);
      
      expect(result.suspicious).toBe(true);
      expect(result.features.isIpHost).toBe(true);
      expect(result.features.isHttps).toBe(false);
      expect(result.features.hasNonStandardPort).toBe(true);
      expect(result.features.containsSuspiciousKeywords).toBe(true);
      expect(result.reputation).toBeLessThan(0.3);
    });

    it('should detect shortener-based phishing', async () => {
      const url = 'https://bit.ly/urgent-verify';
      
      // Mock redirect chain
      mockFetch
        .mockResolvedValueOnce({
          status: 302,
          headers: new Map([['location', 'https://suspicious.tk/verify-account']]),
        })
        .mockResolvedValueOnce({
          status: 200,
          headers: new Map(),
        });

      const result = await analyzer.analyzeSingle(url);
      
      expect(result.features.isShortener).toBe(true);
      expect(result.features.containsSuspiciousKeywords).toBe(true);
      expect(result.suspicious).toBe(true);
    });

    it('should detect punycode homograph attack', async () => {
      const url = 'https://аррlе.com/login'; // Cyrillic 'а' instead of 'a'
      
      mockFetch.mockResolvedValue({
        status: 200,
        headers: new Map(),
      });
      
      const result = await analyzer.analyzeSingle(url);
      
      expect(result.features.hasPunycode).toBe(true);
      expect(result.features.brandInPath).toBe(null); // 'login' not in brand list
      expect(result.suspicious).toBe(true);
    });

    it('should detect brand impersonation', async () => {
      const url = 'https://secure-verification.tk/google/account/verify';
      
      mockFetch.mockResolvedValue({
        status: 200,
        headers: new Map(),
      });
      
      const result = await analyzer.analyzeSingle(url);
      
      expect(result.features.brandInPath).toBe('google');
      expect(result.features.brandInDomain).toBeNull();
      expect(result.features.brandMismatch).toBe(true);
      expect(result.features.containsSuspiciousKeywords).toBe(true);
      expect(result.suspicious).toBe(true);
    });

    it('should detect typosquatting', async () => {
      const url = 'https://gooogle.com/search';
      
      mockFetch.mockResolvedValue({
        status: 200,
        headers: new Map(),
      });
      
      const result = await analyzer.analyzeSingle(url);
      
      expect(result.features.levenshteinDistance).toBe(1);
      expect(result.reasons.some(reason => 
        reason.includes('Potential typosquatting')
      )).toBe(true);
      expect(result.suspicious).toBe(true);
    });
  });

  describe('Legitimate URL Examples', () => {
    it('should approve legitimate banking sites', async () => {
      const urls = [
        'https://www.icicibank.com/personal-banking',
        'https://www.sbi.co.in/web/personal-banking',
        'https://www.hdfcbank.com/personal/accounts'
      ];

      mockFetch.mockResolvedValue({
        status: 200,
        headers: new Map(),
      });

      for (const url of urls) {
        const result = await analyzer.analyzeSingle(url);
        expect(result.features.isHttps).toBe(true);
        expect(result.features.isIpHost).toBe(false);
        expect(result.features.hasPunycode).toBe(false);
        expect(result.features.isShortener).toBe(false);
        expect(result.suspicious).toBe(false);
        expect(result.reputation).toBeGreaterThan(0.7);
      }
    });

    it('should approve major tech companies', async () => {
      const urls = [
        'https://www.google.com/search',
        'https://www.microsoft.com/office',
        'https://www.apple.com/iphone',
        'https://www.amazon.com/prime'
      ];

      mockFetch.mockResolvedValue({
        status: 200,
        headers: new Map(),
      });

      for (const url of urls) {
        const result = await analyzer.analyzeSingle(url);
        expect(result.suspicious).toBe(false);
        expect(result.reputation).toBeGreaterThan(0.8);
      }
    });
  });

  describe('Edge Cases', () => {
    it('should handle unreachable URLs', async () => {
      const url = 'https://nonexistent-domain-12345.com';
      
      mockFetch.mockRejectedValue(new Error('ENOTFOUND'));
      
      const result = await analyzer.analyzeSingle(url);
      
      expect(result.features.isReachable).toBe(false);
      expect(result.reasons.some(reason => 
        reason.includes('Domain does not exist')
      )).toBe(true);
    });

    it('should handle timeout scenarios', async () => {
      const url = 'https://slow-response.example.com';
      
      mockFetch.mockRejectedValue(new Error('timeout'));
      
      const result = await analyzer.analyzeSingle(url);
      
      expect(result.features.isReachable).toBe(false);
      expect(result.reasons.some(reason => 
        reason.includes('timed out')
      )).toBe(true);
    });

    it('should handle complex redirect chains', async () => {
      const url = 'https://short.ly/chain';
      
      // Mock multiple redirects
      mockFetch
        .mockResolvedValueOnce({
          status: 302,
          headers: new Map([['location', 'https://bit.ly/redirect1']]),
        })
        .mockResolvedValueOnce({
          status: 302,
          headers: new Map([['location', 'https://tinyurl.com/redirect2']]),
        })
        .mockResolvedValueOnce({
          status: 302,
          headers: new Map([['location', 'https://malicious.tk/final']]),
        })
        .mockResolvedValueOnce({
          status: 200,
          headers: new Map(),
        });

      const result = await analyzer.analyzeSingle(url);
      
      expect(result.features.redirectCount).toBeGreaterThan(0);
      expect(result.features.isShortener).toBe(true);
      expect(result.reasons.some(reason => 
        reason.includes('Redirects through shortener')
      )).toBe(true);
    });
  });

  describe('Features JSON Response', () => {
    it('should return complete features object', async () => {
      const url = 'https://example.com:8080/path/to/resource?param=value';
      
      mockFetch.mockResolvedValue({
        status: 200,
        headers: new Map(),
      });
      
      const result = await analyzer.analyzeSingle(url);
      
      // Verify all feature fields are present
      expect(result.features).toHaveProperty('isIpHost');
      expect(result.features).toHaveProperty('hasPunycode');
      expect(result.features).toHaveProperty('isShortener');
      expect(result.features).toHaveProperty('isHttps');
      expect(result.features).toHaveProperty('hasNonStandardPort');
      expect(result.features).toHaveProperty('brandInPath');
      expect(result.features).toHaveProperty('brandInDomain');
      expect(result.features).toHaveProperty('brandMismatch');
      expect(result.features).toHaveProperty('levenshteinDistance');
      expect(result.features).toHaveProperty('redirectCount');
      expect(result.features).toHaveProperty('finalUrl');
      expect(result.features).toHaveProperty('responseTime');
      expect(result.features).toHaveProperty('httpStatus');
      expect(result.features).toHaveProperty('isReachable');
      expect(result.features).toHaveProperty('pathDepth');
      expect(result.features).toHaveProperty('queryParams');
      expect(result.features).toHaveProperty('subdomainCount');
      expect(result.features).toHaveProperty('containsSuspiciousKeywords');
      
      // Verify calculated values
      expect(result.features.hasNonStandardPort).toBe(true);
      expect(result.features.pathDepth).toBe(3);
      expect(result.features.queryParams).toBe(1);
      expect(result.features.subdomainCount).toBe(0);
    });
  });

  describe('Performance Tests', () => {
    it('should handle batch analysis efficiently', async () => {
      const urls = [
        'https://www.google.com',
        'https://www.microsoft.com',
        'https://suspicious.tk',
        'http://192.168.1.1',
        'https://bit.ly/test'
      ];

      mockFetch.mockResolvedValue({
        status: 200,
        headers: new Map(),
      });

      const startTime = Date.now();
      const results = await analyzer.analyzeBatch(urls);
      const endTime = Date.now();
      
      expect(results).toHaveLength(5);
      expect(endTime - startTime).toBeLessThan(5000); // Should complete in under 5 seconds
    });
  });
});