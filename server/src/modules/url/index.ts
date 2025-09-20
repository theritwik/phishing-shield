import { URL } from 'url';
import fetch from 'node-fetch';
import { URLAnalysis, URLFeatures } from '@/types/index.js';

export class URLAnalyzer {
  private static readonly KNOWN_BRANDS = [
    'google', 'microsoft', 'apple', 'amazon', 'facebook', 
    'icici', 'sbi', 'hdfc', 'paytm', 'zoho'
  ];

  private static readonly URL_SHORTENERS = [
    // Popular shorteners
    'bit.ly', 'tinyurl.com', 'short.link', 'ow.ly', 't.co', 'goo.gl',
    'buff.ly', 'rebrand.ly', 'clck.ru', 'is.gd', 'v.gd', 'tr.im',
    
    // Suspicious/less common shorteners  
    'cutt.ly', 'tiny.cc', 'lnkd.in', 'bitly.com', 'su.pr', 'ur1.ca',
    'zip.net', 'snip.ly', 'bl.ink', 'short.cm', 'switchy.io',
    
    // Regional and specialized
    'dwz.cn', 'j.mp', 'youtu.be', 'fb.me', 'amzn.to', 'apple.co'
  ];

  private static readonly SUSPICIOUS_TLD = [
    '.tk', '.ml', '.ga', '.cf', '.top', '.click', '.download', '.win',
    '.loan', '.cricket', '.science', '.work', '.party', '.date', '.racing'
  ];

  private static readonly SUSPICIOUS_KEYWORDS = [
    'login', 'secure', 'verify', 'update', 'account', 'suspended', 
    'locked', 'confirm', 'banking', 'payment', 'wallet', 'crypto',
    'winner', 'prize', 'offer', 'free', 'urgent', 'limited'
  ];

  async analyzeBatch(urls: string[]): Promise<URLAnalysis[]> {
    // Process URLs in parallel with some concurrency control
    const analyses = await Promise.all(
      urls.map(url => this.analyzeSingle(url))
    );
    return analyses;
  }

  async analyzeSingle(urlString: string): Promise<URLAnalysis> {
    try {
      const url = new URL(urlString);
      
      // Initialize analysis structure
      const analysis: URLAnalysis = {
        url: urlString,
        suspicious: false,
        reasons: [],
        reputation: 1.0,
        redirects: [],
        features: this.initializeFeatures()
      };

      // Extract static features from URL structure
      this.extractStaticFeatures(url, analysis);
      
      // Perform live URL analysis (HEAD request with redirects)
      await this.performLiveAnalysis(urlString, analysis);
      
      // Calculate reputation and determine if suspicious
      this.calculateReputation(analysis);

      return analysis;
    } catch (error) {
      return {
        url: urlString,
        suspicious: true,
        reasons: ['Invalid URL format or analysis failed'],
        reputation: 0,
        redirects: [],
        features: this.createErrorFeatures(error instanceof Error ? error.message : 'Unknown error')
      };
    }
  }

  private initializeFeatures(): URLFeatures {
    return {
      isIpHost: false,
      hasPunycode: false,
      isShortener: false,
      isHttps: false,
      hasNonStandardPort: false,
      brandInPath: null,
      brandInDomain: null,
      brandMismatch: false,
      levenshteinDistance: null,
      redirectCount: 0,
      finalUrl: null,
      responseTime: null,
      httpStatus: null,
      isReachable: false,
      pathDepth: 0,
      queryParams: 0,
      subdomainCount: 0,
      containsSuspiciousKeywords: false
    };
  }

  private createErrorFeatures(errorMessage: string): URLFeatures {
    const features = this.initializeFeatures();
    // Mark as unreachable due to error
    features.isReachable = false;
    return features;
  }

  private extractStaticFeatures(url: URL, analysis: URLAnalysis): void {
    const features = analysis.features;
    const hostname = url.hostname.toLowerCase();
    const fullUrl = url.href.toLowerCase();

    // Check if host is an IP address
    features.isIpHost = this.isIpAddress(hostname);
    if (features.isIpHost) {
      analysis.reasons.push('URL uses IP address instead of domain name');
    }

    // Check for punycode/IDN
    features.hasPunycode = this.hasPunycodeChars(hostname) || hostname.includes('xn--');
    if (features.hasPunycode) {
      analysis.reasons.push('URL contains punycode/international characters (potential homograph attack)');
    }

    // Check if it's a known shortener
    features.isShortener = URLAnalyzer.URL_SHORTENERS.some(shortener => 
      hostname === shortener || hostname.endsWith(`.${shortener}`)
    );
    if (features.isShortener) {
      analysis.reasons.push('URL uses a known shortener service');
    }

    // Check protocol
    features.isHttps = url.protocol === 'https:';
    if (!features.isHttps) {
      analysis.reasons.push('URL uses insecure HTTP protocol');
    }

    // Check for non-standard ports
    const port = url.port;
    const defaultPorts = { 'http:': '80', 'https:': '443' };
    features.hasNonStandardPort = port !== '' && port !== defaultPorts[url.protocol];
    if (features.hasNonStandardPort) {
      analysis.reasons.push(`URL uses non-standard port: ${port}`);
    }

    // Count subdomains
    const hostParts = hostname.split('.');
    features.subdomainCount = Math.max(0, hostParts.length - 2);
    if (features.subdomainCount > 3) {
      analysis.reasons.push('URL has excessive number of subdomains');
    }

    // Calculate path depth
    features.pathDepth = url.pathname.split('/').filter(segment => segment.length > 0).length;

    // Count query parameters
    features.queryParams = Array.from(url.searchParams.keys()).length;

    // Check for suspicious keywords
    features.containsSuspiciousKeywords = URLAnalyzer.SUSPICIOUS_KEYWORDS.some(keyword => 
      fullUrl.includes(keyword)
    );
    if (features.containsSuspiciousKeywords) {
      analysis.reasons.push('URL contains suspicious keywords');
    }

    // Brand impersonation analysis
    this.analyzeBrandImpersonation(url, analysis);

    // Check for suspicious TLD
    this.checkSuspiciousTLD(hostname, analysis);
  }

  private isIpAddress(hostname: string): boolean {
    // IPv4 pattern
    const ipv4Regex = /^((25[0-5]|(2[0-4]|1\d|[1-9]|)\d)\.?\b){4}$/;
    // IPv6 pattern (simplified)
    const ipv6Regex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/;
    
    return ipv4Regex.test(hostname) || ipv6Regex.test(hostname);
  }

  private hasPunycodeChars(hostname: string): boolean {
    // Check for non-ASCII characters that could be punycode
    return /[^\x00-\x7F]/.test(hostname);
  }

  private analyzeBrandImpersonation(url: URL, analysis: URLAnalysis): void {
    const features = analysis.features;
    const hostname = url.hostname.toLowerCase();
    const pathname = url.pathname.toLowerCase();

    // Find brands in domain
    for (const brand of URLAnalyzer.KNOWN_BRANDS) {
      if (hostname.includes(brand)) {
        features.brandInDomain = brand;
        break;
      }
    }

    // Find brands in path
    for (const brand of URLAnalyzer.KNOWN_BRANDS) {
      if (pathname.includes(brand)) {
        features.brandInPath = brand;
        break;
      }
    }

    // Check for brand mismatch (brand in path but not in domain)
    if (features.brandInPath && !features.brandInDomain) {
      features.brandMismatch = true;
      
      // Calculate Levenshtein distance between domain and brand
      const domainWords = hostname.split('.').filter(part => part.length > 2);
      let minDistance = Infinity;
      
      for (const domainPart of domainWords) {
        const distance = this.calculateLevenshteinDistance(domainPart, features.brandInPath);
        if (distance < minDistance) {
          minDistance = distance;
        }
      }
      
      features.levenshteinDistance = minDistance === Infinity ? null : minDistance;
      
      analysis.reasons.push(
        `Brand "${features.brandInPath}" found in path but not in domain. ` +
        `Closest domain match distance: ${features.levenshteinDistance}`
      );
    }

    // Check for typosquatting using Levenshtein distance
    if (!features.brandInDomain) {
      for (const brand of URLAnalyzer.KNOWN_BRANDS) {
        const domainWords = hostname.split('.').filter(part => part.length > 2);
        
        for (const domainPart of domainWords) {
          const distance = this.calculateLevenshteinDistance(domainPart, brand);
          
          // If domain part is very close to a brand name (1-2 character difference)
          if (distance <= 2 && distance > 0 && domainPart.length >= 4) {
            features.levenshteinDistance = distance;
            analysis.reasons.push(
              `Potential typosquatting: "${domainPart}" is similar to "${brand}" (distance: ${distance})`
            );
            break;
          }
        }
      }
    }
  }

  private calculateLevenshteinDistance(str1: string, str2: string): number {
    const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));
    
    for (let i = 0; i <= str1.length; i++) {
      matrix[0][i] = i;
    }
    
    for (let j = 0; j <= str2.length; j++) {
      matrix[j][0] = j;
    }
    
    for (let j = 1; j <= str2.length; j++) {
      for (let i = 1; i <= str1.length; i++) {
        const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
        matrix[j][i] = Math.min(
          matrix[j][i - 1] + 1,     // deletion
          matrix[j - 1][i] + 1,     // insertion
          matrix[j - 1][i - 1] + indicator  // substitution
        );
      }
    }
    
    return matrix[str2.length][str1.length];
  }

  private checkSuspiciousTLD(hostname: string, analysis: URLAnalysis): void {
    for (const tld of URLAnalyzer.SUSPICIOUS_TLD) {
      if (hostname.endsWith(tld)) {
        analysis.reasons.push(`Suspicious top-level domain: ${tld}`);
        break;
      }
    }
  }

  private async performLiveAnalysis(urlString: string, analysis: URLAnalysis): Promise<void> {
    const startTime = Date.now();
    const features = analysis.features;
    
    try {
      const response = await this.performHeadRequestWithRedirects(urlString);
      
      features.responseTime = Date.now() - startTime;
      features.isReachable = true;
      features.httpStatus = response.status;
      features.finalUrl = response.finalUrl;
      features.redirectCount = response.redirects.length;
      
      // Store redirect chain
      analysis.redirects = response.redirects;
      
      // Analyze redirects
      if (features.redirectCount > 0) {
        analysis.reasons.push(`URL redirects ${features.redirectCount} times`);
        
        // Check if redirects go through suspicious domains
        for (const redirectUrl of response.redirects) {
          try {
            const redirectDomain = new URL(redirectUrl).hostname.toLowerCase();
            
            // Check if redirect goes through a shortener
            if (URLAnalyzer.URL_SHORTENERS.some(shortener => 
              redirectDomain === shortener || redirectDomain.endsWith(`.${shortener}`))
            ) {
              analysis.reasons.push(`Redirects through shortener: ${redirectDomain}`);
            }
            
            // Check for suspicious TLDs in redirect chain
            for (const tld of URLAnalyzer.SUSPICIOUS_TLD) {
              if (redirectDomain.endsWith(tld)) {
                analysis.reasons.push(`Redirect chain includes suspicious TLD: ${tld}`);
                break;
              }
            }
          } catch (redirectError) {
            // Invalid redirect URL
            analysis.reasons.push('Invalid URL in redirect chain');
          }
        }
      }
      
      // Check response time
      if (features.responseTime > 10000) {
        analysis.reasons.push('Extremely slow response time (>10s)');
      }
      
    } catch (error) {
      features.isReachable = false;
      features.responseTime = Date.now() - startTime;
      
      if (error instanceof Error) {
        if (error.message.includes('timeout')) {
          analysis.reasons.push('URL request timed out (>5s)');
        } else if (error.message.includes('ENOTFOUND')) {
          analysis.reasons.push('Domain does not exist or is unreachable');
        } else {
          analysis.reasons.push(`Network error: ${error.message}`);
        }
      }
    }
  }

  private async performHeadRequestWithRedirects(
    url: string, 
    maxRedirects = 10
  ): Promise<{
    status: number;
    finalUrl: string;
    redirects: string[];
  }> {
    const redirects: string[] = [];
    let currentUrl = url;
    
    for (let i = 0; i < maxRedirects; i++) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000); // 2s timeout
      
      try {
        const response = await fetch(currentUrl, {
          method: 'HEAD',
          redirect: 'manual',
          signal: controller.signal,
          headers: {
            'User-Agent': 'PhishingShield/1.0 (Security Scanner)',
          },
        });
        
        clearTimeout(timeoutId);
        
        // Check if it's a redirect
        if (response.status >= 300 && response.status < 400) {
          const location = response.headers.get('location');
          if (location) {
            // Handle relative URLs
            const redirectUrl = new URL(location, currentUrl).href;
            redirects.push(redirectUrl);
            currentUrl = redirectUrl;
            continue;
          }
        }
        
        // Final response
        return {
          status: response.status,
          finalUrl: currentUrl,
          redirects
        };
        
      } catch (error) {
        clearTimeout(timeoutId);
        throw error;
      }
    }
    
    throw new Error(`Too many redirects (>${maxRedirects})`);
  }

  private calculateReputation(analysis: URLAnalysis): void {
    const features = analysis.features;
    let score = 1.0; // Start with perfect score
    
    // Apply penalties for suspicious features
    if (features.isIpHost) score -= 0.3;
    if (features.hasPunycode) score -= 0.2;
    if (features.isShortener) score -= 0.15;
    if (!features.isHttps) score -= 0.1;
    if (features.hasNonStandardPort) score -= 0.1;
    if (features.brandMismatch) score -= 0.4;
    if (features.containsSuspiciousKeywords) score -= 0.2;
    if (!features.isReachable) score -= 0.3;
    if (features.redirectCount > 3) score -= 0.2;
    if (features.subdomainCount > 3) score -= 0.15;
    
    // Additional penalties based on Levenshtein distance
    if (features.levenshteinDistance !== null && features.levenshteinDistance <= 2) {
      score -= 0.3;
    }
    
    // Ensure score stays within bounds
    analysis.reputation = Math.max(0, Math.min(1, score));
    analysis.suspicious = analysis.reputation < 0.7;
  }

  // Method to expand shortened URLs (would require actual HTTP requests in production)
  async expandURL(url: string): Promise<string[]> {
    try {
      const response = await this.performHeadRequestWithRedirects(url);
      return [url, ...response.redirects, response.finalUrl].filter((u, i, arr) => 
        arr.indexOf(u) === i // Remove duplicates
      );
    } catch (error) {
      return [url];
    }
  }
}

export const urlAnalyzer = new URLAnalyzer();