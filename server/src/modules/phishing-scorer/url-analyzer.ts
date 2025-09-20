// URL Analysis Features for Phishing Detection
// Analyzes URL characteristics for suspicious patterns and infrastructure anomalies

import { FeatureScore, ScoringWeights } from './index.js';

export interface URLAnalysis {
  originalUrl: string;
  finalUrl: string;
  redirectChain: string[];
  domain: string;
  isIP: boolean;
  isPunycode: boolean;
  isShortener: boolean;
  isHttps: boolean;
  hasMultipleRedirects: boolean;
  suspiciousPatterns: string[];
}

export class URLAnalyzer {
  private knownShorteners: Set<string>;
  private suspiciousTlds: Set<string>;

  constructor() {
    // Common URL shortening services
    this.knownShorteners = new Set([
      'bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly',
      'short.link', 'cutt.ly', 'rebrand.ly', 'clickmeter.com', 'tiny.cc',
      'lnkd.in', 'fb.me', 'youtu.be', 'amzn.to', 'go.shr.lc', 'bitly.com'
    ]);

    // Suspicious or commonly abused TLDs
    this.suspiciousTlds = new Set([
      'tk', 'ml', 'ga', 'cf', 'xyz', 'top', 'click', 'download', 'stream',
      'science', 'work', 'party', 'trade', 'webcam', 'loan', 'win', 'bid'
    ]);
  }

  /**
   * Analyze URL for suspicious characteristics
   */
  public analyzeURL(originalUrl: string, finalUrl: string, redirectChain: string[]): URLAnalysis {
    const analysis: URLAnalysis = {
      originalUrl,
      finalUrl,
      redirectChain,
      domain: this.extractDomain(finalUrl),
      isIP: this.isIPAddress(finalUrl),
      isPunycode: this.isPunycodeUrl(finalUrl),
      isShortener: this.isUrlShortener(originalUrl),
      isHttps: finalUrl.toLowerCase().startsWith('https://'),
      hasMultipleRedirects: redirectChain.length >= 2,
      suspiciousPatterns: []
    };

    // Detect additional suspicious patterns
    analysis.suspiciousPatterns = this.detectSuspiciousPatterns(finalUrl, analysis.domain);

    return analysis;
  }

  /**
   * Calculate URL-based feature scores
   */
  public calculateURLScores(analysis: URLAnalysis, weights: ScoringWeights): FeatureScore[] {
    const scores: FeatureScore[] = [];

    // IP Host scoring
    if (analysis.isIP) {
      scores.push({
        feature: 'ip_host',
        points: weights.ipHost,
        reason: 'URL uses raw IP address instead of domain name',
        evidence: { finalUrl: analysis.finalUrl, domain: analysis.domain }
      });
    }

    // Punycode/IDN scoring
    if (analysis.isPunycode) {
      scores.push({
        feature: 'punycode',
        points: weights.punycode,
        reason: 'URL contains internationalized domain (potential spoofing)',
        evidence: { originalDomain: analysis.domain }
      });
    }

    // URL shortener scoring
    if (analysis.isShortener) {
      scores.push({
        feature: 'shortener',
        points: weights.shortener,
        reason: 'URL uses shortening service to hide destination',
        evidence: { originalUrl: analysis.originalUrl, finalUrl: analysis.finalUrl }
      });
    }

    // Multiple redirects scoring
    if (analysis.hasMultipleRedirects) {
      scores.push({
        feature: 'multiple_redirects',
        points: weights.multipleRedirects,
        reason: `URL redirects ${analysis.redirectChain.length} times (suspicious chain)`,
        evidence: { redirectChain: analysis.redirectChain }
      });
    }

    // Non-HTTPS scoring
    if (!analysis.isHttps) {
      scores.push({
        feature: 'non_https',
        points: weights.nonHttps,
        reason: 'URL uses unencrypted HTTP connection',
        evidence: { finalUrl: analysis.finalUrl }
      });
    }

    // Additional suspicious pattern scoring
    if (analysis.suspiciousPatterns.length > 0) {
      const patternPoints = Math.min(15, analysis.suspiciousPatterns.length * 3);
      scores.push({
        feature: 'suspicious_url_patterns',
        points: patternPoints,
        reason: `URL contains suspicious patterns: ${analysis.suspiciousPatterns.join(', ')}`,
        evidence: { patterns: analysis.suspiciousPatterns, domain: analysis.domain }
      });
    }

    return scores;
  }

  /**
   * Extract domain from URL
   */
  private extractDomain(url: string): string {
    try {
      const urlObj = new URL(url.toLowerCase());
      return urlObj.hostname;
    } catch {
      // If URL parsing fails, try to extract domain manually
      const match = url.match(/^https?:\/\/([^\/\s]+)/i);
      return match?.[1]?.toLowerCase() || url;
    }
  }

  /**
   * Check if URL points to an IP address
   */
  private isIPAddress(url: string): boolean {
    const domain = this.extractDomain(url);
    
    // IPv4 pattern
    const ipv4Pattern = /^(\d{1,3}\.){3}\d{1,3}$/;
    
    // IPv6 pattern (simplified)
    const ipv6Pattern = /^(\[)?[\da-f]*:[\da-f:]*(\])?$/i;
    
    // Remove brackets for IPv6 if present
    const cleanDomain = domain.replace(/^\[|\]$/g, '');
    
    return ipv4Pattern.test(cleanDomain) || ipv6Pattern.test(cleanDomain);
  }

  /**
   * Check if URL contains punycode (internationalized domain)
   */
  private isPunycodeUrl(url: string): boolean {
    const domain = this.extractDomain(url);
    
    // Check for xn-- prefix (punycode indicator)
    if (domain.includes('xn--')) {
      return true;
    }
    
    // Check for non-ASCII characters that might be homographs
    const suspiciousChars = /[а-яё́αβγδεζηθικλμνξοπρστυφχψωάέήίόύώΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩΆΈΉΊΌΎΏ]/;
    
    return suspiciousChars.test(domain);
  }

  /**
   * Check if URL is a known shortening service
   */
  private isUrlShortener(url: string): boolean {
    const domain = this.extractDomain(url);
    return this.knownShorteners.has(domain);
  }

  /**
   * Detect various suspicious URL patterns
   */
  private detectSuspiciousPatterns(url: string, domain: string): string[] {
    const patterns: string[] = [];
    
    // Suspicious TLD
    const tld = domain.split('.').pop();
    if (tld && this.suspiciousTlds.has(tld)) {
      patterns.push('suspicious_tld');
    }
    
    // Excessive subdomains
    const subdomains = domain.split('.');
    if (subdomains.length > 4) {
      patterns.push('excessive_subdomains');
    }
    
    // Random-looking domain
    if (this.isRandomDomain(domain)) {
      patterns.push('random_domain');
    }
    
    // Homograph/typosquatting patterns
    if (this.hasTyposquattingPatterns(domain)) {
      patterns.push('typosquatting');
    }
    
    // URL contains suspicious parameters
    if (this.hasSuspiciousParameters(url)) {
      patterns.push('suspicious_parameters');
    }
    
    // Long URL (often used to hide malicious content)
    if (url.length > 200) {
      patterns.push('unusually_long_url');
    }
    
    // Multiple hyphens (common in phishing domains)
    if (domain.split('-').length > 3) {
      patterns.push('excessive_hyphens');
    }
    
    // Numeric domain or IP-like pattern
    if (/\d{8,}/.test(domain) || /\d+\.\d+/.test(domain)) {
      patterns.push('numeric_domain');
    }

    return patterns;
  }

  /**
   * Check if domain looks randomly generated
   */
  private isRandomDomain(domain: string): boolean {
    const domainParts = domain.split('.');
    const mainDomain = domainParts[0];
    
    if (!mainDomain || mainDomain.length < 4) {
      return false;
    }
    
    // Very short random-looking strings
    if (mainDomain.length >= 8 && mainDomain.length <= 12) {
      const consonantCount = (mainDomain.match(/[bcdfghjklmnpqrstvwxz]/gi) || []).length;
      const vowelCount = (mainDomain.match(/[aeiou]/gi) || []).length;
      
      // High consonant-to-vowel ratio suggests randomness
      if (consonantCount > 0 && vowelCount / consonantCount < 0.3) {
        return true;
      }
    }
    
    // Contains many consecutive consonants
    if (/[bcdfghjklmnpqrstvwxz]{4,}/i.test(mainDomain)) {
      return true;
    }
    
    return false;
  }

  /**
   * Check for common typosquatting patterns
   */
  private hasTyposquattingPatterns(domain: string): boolean {
    const commonBrands = [
      'amazon', 'paypal', 'microsoft', 'google', 'apple', 'facebook', 
      'instagram', 'twitter', 'linkedin', 'netflix', 'ebay'
    ];
    
    for (const brand of commonBrands) {
      // Check for character substitutions
      if (this.isTyposquattingVariant(domain, brand)) {
        return true;
      }
    }
    
    return false;
  }

  /**
   * Check if domain is a typosquatting variant of a brand
   */
  private isTyposquattingVariant(domain: string, brand: string): boolean {
    const domainParts = domain.toLowerCase().replace(/[^a-z0-9]/g, '');
    
    // Common substitutions
    const substitutions = {
      'o': ['0', 'ο'], // zero, greek omicron
      'a': ['@', 'а'], // at sign, cyrillic a
      'e': ['3', 'е'], // number 3, cyrillic e
      'i': ['1', '!', 'і'], // number 1, exclamation, cyrillic i
      'l': ['1', 'І'], // number 1, cyrillic I
      'm': ['rn'], // rn can look like m
      'n': ['ո'] // armenian n
    };
    
    // Check if domain contains brand with substitutions
    let pattern = brand;
    for (const [original, subs] of Object.entries(substitutions)) {
      for (const sub of subs) {
        pattern = pattern.replace(new RegExp(original, 'g'), `[${original}${sub}]`);
      }
    }
    
    const regex = new RegExp(pattern, 'i');
    return regex.test(domainParts) && domainParts !== brand;
  }

  /**
   * Check for suspicious URL parameters
   */
  private hasSuspiciousParameters(url: string): boolean {
    const suspiciousParams = [
      'redirect', 'goto', 'url', 'link', 'src', 'target', 'dest',
      'continue', 'next', 'return', 'callback', 'forward'
    ];
    
    try {
      const urlObj = new URL(url.toLowerCase());
      const params = urlObj.searchParams;
      
      for (const param of suspiciousParams) {
        if (params.has(param)) {
          const value = params.get(param) || '';
          // Check if parameter value looks like a URL
          if (value.includes('http') || value.includes('.com') || value.includes('://')) {
            return true;
          }
        }
      }
    } catch {
      // If URL parsing fails, check for parameter patterns manually
      return /[\?&](redirect|goto|url|link)=/i.test(url);
    }
    
    return false;
  }

  /**
   * Add custom shortener domain
   */
  public addShortener(domain: string): void {
    this.knownShorteners.add(domain.toLowerCase());
  }

  /**
   * Add custom suspicious TLD
   */
  public addSuspiciousTld(tld: string): void {
    this.suspiciousTlds.add(tld.toLowerCase());
  }

  /**
   * Get known shorteners list
   */
  public getKnownShorteners(): string[] {
    return Array.from(this.knownShorteners).sort();
  }

  /**
   * Get suspicious TLDs list
   */
  public getSuspiciousTlds(): string[] {
    return Array.from(this.suspiciousTlds).sort();
  }
}