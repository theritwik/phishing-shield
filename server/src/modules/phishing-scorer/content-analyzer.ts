// Content Analysis Features for Phishing Detection
// Analyzes page content and text for credential harvesting and social engineering patterns

import { FeatureScore, ScoringWeights } from './index.js';
import { PhishingTextClassifier } from '../text-classifier/index.js';

export interface ContentAnalysis {
  hasPasswordFields: boolean;
  formCount: number;
  credentialKeywords: string[];
  brandMentions: string[];
  brandMismatch: boolean;
  urgencyIndicators: string[];
  spellingAnomalies: {
    score: number;
    suspiciousWords: string[];
    patterns: string[];
  };
  socialEngineering: {
    detected: boolean;
    tactics: string[];
  };
  textMetrics: {
    totalWords: number;
    uniqueWords: number;
    capsRatio: number;
    exclamationCount: number;
  };
}

export interface BrandMismatchAnalysis {
  mentionedBrands: string[];
  expectedDomains: string[];
  actualDomain: string;
  isMismatch: boolean;
  confidence: number;
}

export class ContentAnalyzer {
  private textClassifier: PhishingTextClassifier;
  private brandDomainMap: Map<string, string[]> = new Map();
  private credentialKeywords: Set<string> = new Set();

  constructor() {
    this.textClassifier = new PhishingTextClassifier();
    this.initializeBrandDomainMap();
    this.initializeCredentialKeywords();
  }

  /**
   * Analyze page content for phishing indicators
   */
  public analyzeContent(
    pageTitle: string,
    textContent: string,
    hasPasswordFields: boolean,
    formCount: number,
    actualDomain: string
  ): ContentAnalysis {
    // Combine title and content for analysis
    const combinedText = `${pageTitle} ${textContent}`;
    
    // Run text classification
    const textAnalysis = this.textClassifier.analyzeText(pageTitle, textContent);
    
    // Extract specific content features
    const credentialKeywords = this.extractCredentialKeywords(combinedText);
    const brandMentions = this.extractBrandMentions(combinedText);
    const brandMismatchAnalysis = this.analyzeBrandMismatch(brandMentions, actualDomain);
    const urgencyIndicators = this.extractUrgencyIndicators(combinedText);
    const socialEngineering = this.analyzeSocialEngineering(textAnalysis);
    const textMetrics = this.calculateTextMetrics(combinedText);

    return {
      hasPasswordFields,
      formCount,
      credentialKeywords,
      brandMentions,
      brandMismatch: brandMismatchAnalysis.isMismatch,
      urgencyIndicators,
      spellingAnomalies: {
        score: textAnalysis.features.spellingAnomalyScore,
        suspiciousWords: textAnalysis.features.brandSpoofTerms,
        patterns: textAnalysis.features.suspiciousPatterns
      },
      socialEngineering,
      textMetrics
    };
  }

  /**
   * Calculate content-based feature scores
   */
  public calculateContentScores(analysis: ContentAnalysis, weights: ScoringWeights): FeatureScore[] {
    const scores: FeatureScore[] = [];

    // Password field scoring
    if (analysis.hasPasswordFields) {
      scores.push({
        feature: 'password_field',
        points: weights.passwordField,
        reason: 'Login form with password field detected',
        evidence: { 
          hasPasswordFields: true, 
          formCount: analysis.formCount 
        }
      });
    }

    // Credential keywords scoring
    if (analysis.credentialKeywords.length > 0) {
      const keywordPoints = Math.min(weights.credentialKeywords, analysis.credentialKeywords.length * 3);
      scores.push({
        feature: 'credential_keywords',
        points: keywordPoints,
        reason: `Credential harvesting keywords detected: ${analysis.credentialKeywords.slice(0, 3).join(', ')}${analysis.credentialKeywords.length > 3 ? '...' : ''}`,
        evidence: { keywords: analysis.credentialKeywords }
      });
    }

    // Brand mismatch scoring
    if (analysis.brandMismatch) {
      scores.push({
        feature: 'brand_mismatch',
        points: weights.brandMismatch,
        reason: `Brand mentioned but domain doesn't match: ${analysis.brandMentions.join(', ')}`,
        evidence: { 
          mentionedBrands: analysis.brandMentions,
          actualDomain: 'detected from context'
        }
      });
    }

    // Urgency scoring
    if (analysis.urgencyIndicators.length > 0) {
      const urgencyPoints = Math.min(weights.urgency, Math.floor(analysis.urgencyIndicators.length * 2.5));
      scores.push({
        feature: 'urgency',
        points: urgencyPoints,
        reason: `Urgency tactics detected: ${analysis.urgencyIndicators.slice(0, 2).join(', ')}${analysis.urgencyIndicators.length > 2 ? '...' : ''}`,
        evidence: { indicators: analysis.urgencyIndicators }
      });
    }

    // Spelling anomaly scoring
    if (analysis.spellingAnomalies.score > 0.3) {
      const spellingPoints = Math.floor(weights.spellingAnomaly * analysis.spellingAnomalies.score);
      scores.push({
        feature: 'spelling_anomaly',
        points: spellingPoints,
        reason: `Spelling anomalies detected (${Math.floor(analysis.spellingAnomalies.score * 100)}% anomaly rate)`,
        evidence: { 
          score: analysis.spellingAnomalies.score,
          suspiciousWords: analysis.spellingAnomalies.suspiciousWords,
          patterns: analysis.spellingAnomalies.patterns
        }
      });
    }

    // Additional social engineering tactics
    if (analysis.socialEngineering.detected) {
      const sePoints = Math.min(8, analysis.socialEngineering.tactics.length * 2);
      scores.push({
        feature: 'social_engineering',
        points: sePoints,
        reason: `Social engineering tactics: ${analysis.socialEngineering.tactics.join(', ')}`,
        evidence: { tactics: analysis.socialEngineering.tactics }
      });
    }

    // Text pattern anomalies (excessive caps, exclamations)
    if (analysis.textMetrics.capsRatio > 0.4 || analysis.textMetrics.exclamationCount > 3) {
      scores.push({
        feature: 'text_anomalies',
        points: 3,
        reason: 'Suspicious text patterns (excessive caps or exclamations)',
        evidence: { 
          capsRatio: analysis.textMetrics.capsRatio,
          exclamationCount: analysis.textMetrics.exclamationCount
        }
      });
    }

    return scores;
  }

  /**
   * Extract credential-related keywords from text
   */
  private extractCredentialKeywords(text: string): string[] {
    const foundKeywords: string[] = [];
    const lowerText = text.toLowerCase();
    
    for (const keyword of this.credentialKeywords) {
      if (lowerText.includes(keyword.toLowerCase())) {
        foundKeywords.push(keyword);
      }
    }
    
    return [...new Set(foundKeywords)]; // Remove duplicates
  }

  /**
   * Extract brand mentions from text
   */
  private extractBrandMentions(text: string): string[] {
    const brands: string[] = [];
    const lowerText = text.toLowerCase();
    
    for (const brand of this.brandDomainMap.keys()) {
      if (lowerText.includes(brand.toLowerCase())) {
        brands.push(brand);
      }
    }
    
    return [...new Set(brands)];
  }

  /**
   * Analyze brand-domain mismatch
   */
  private analyzeBrandMismatch(mentionedBrands: string[], actualDomain: string): BrandMismatchAnalysis {
    if (mentionedBrands.length === 0) {
      return {
        mentionedBrands: [],
        expectedDomains: [],
        actualDomain,
        isMismatch: false,
        confidence: 0
      };
    }

    const expectedDomains: string[] = [];
    let isMismatch = false;
    
    for (const brand of mentionedBrands) {
      const brandDomains = this.brandDomainMap.get(brand.toLowerCase()) || [];
      expectedDomains.push(...brandDomains);
      
      // Check if actual domain matches any expected domains for this brand
      const domainMatches = brandDomains.some(expectedDomain => 
        actualDomain.includes(expectedDomain.toLowerCase()) ||
        expectedDomain.toLowerCase().includes(actualDomain.toLowerCase())
      );
      
      if (!domainMatches) {
        isMismatch = true;
      }
    }

    // Calculate confidence based on clarity of brand mention and domain mismatch
    let confidence = 0.5;
    if (mentionedBrands.length === 1 && expectedDomains.length > 0) {
      confidence = 0.8; // High confidence for single clear brand mention
    }
    
    return {
      mentionedBrands,
      expectedDomains: [...new Set(expectedDomains)],
      actualDomain,
      isMismatch,
      confidence
    };
  }

  /**
   * Extract urgency indicators from text
   */
  private extractUrgencyIndicators(text: string): string[] {
    const urgencyPatterns = [
      'urgent', 'immediately', 'asap', 'expire', 'deadline', 'limited time',
      'act now', 'hurry', 'quick', 'final notice', 'last chance', 'today only',
      'within 24 hours', 'expires soon', 'time sensitive', 'act fast'
    ];
    
    const found: string[] = [];
    const lowerText = text.toLowerCase();
    
    for (const pattern of urgencyPatterns) {
      if (lowerText.includes(pattern)) {
        found.push(pattern);
      }
    }
    
    return [...new Set(found)];
  }

  /**
   * Analyze social engineering tactics
   */
  private analyzeSocialEngineering(textAnalysis: any): { detected: boolean; tactics: string[] } {
    const tactics: string[] = [];
    
    // Check for social engineering scores from text classifier
    if (textAnalysis.features.socialEngineeringScore > 0.3) {
      tactics.push('manipulation_language');
    }
    
    if (textAnalysis.features.scareScore > 0.4) {
      tactics.push('fear_tactics');
    }
    
    // Additional pattern checks
    const text = textAnalysis.explanation.join(' ').toLowerCase();
    
    if (text.includes('congratulations') || text.includes('winner')) {
      tactics.push('fake_rewards');
    }
    
    if (text.includes('suspended') || text.includes('terminated')) {
      tactics.push('account_threats');
    }
    
    if (text.includes('verify') || text.includes('confirm')) {
      tactics.push('verification_requests');
    }
    
    return {
      detected: tactics.length > 0,
      tactics: [...new Set(tactics)]
    };
  }

  /**
   * Calculate text metrics for anomaly detection
   */
  private calculateTextMetrics(text: string): {
    totalWords: number;
    uniqueWords: number;
    capsRatio: number;
    exclamationCount: number;
  } {
    const words = text.split(/\s+/).filter(word => word.length > 0);
    const uniqueWords = new Set(words.map(word => word.toLowerCase()));
    const capsCount = (text.match(/[A-Z]/g) || []).length;
    const exclamationCount = (text.match(/!/g) || []).length;
    
    return {
      totalWords: words.length,
      uniqueWords: uniqueWords.size,
      capsRatio: text.length > 0 ? capsCount / text.length : 0,
      exclamationCount
    };
  }

  /**
   * Initialize brand-to-domain mapping
   */
  private initializeBrandDomainMap(): void {
    this.brandDomainMap = new Map([
      ['paypal', ['paypal.com', 'paypal.me']],
      ['amazon', ['amazon.com', 'amazon.co.uk', 'amazon.de', 'amzn.to']],
      ['apple', ['apple.com', 'icloud.com', 'me.com', 'mac.com']],
      ['microsoft', ['microsoft.com', 'outlook.com', 'live.com', 'hotmail.com', 'msn.com']],
      ['google', ['google.com', 'gmail.com', 'youtube.com', 'googledrive.com']],
      ['facebook', ['facebook.com', 'fb.com', 'messenger.com']],
      ['instagram', ['instagram.com']],
      ['twitter', ['twitter.com', 't.co']],
      ['linkedin', ['linkedin.com', 'lnkd.in']],
      ['netflix', ['netflix.com']],
      ['ebay', ['ebay.com']],
      ['chase', ['chase.com']],
      ['wells fargo', ['wellsfargo.com']],
      ['bank of america', ['bankofamerica.com']],
      ['citibank', ['citibank.com', 'citi.com']],
      ['visa', ['visa.com']],
      ['mastercard', ['mastercard.com']],
      ['american express', ['americanexpress.com', 'amex.com']],
      ['discover', ['discover.com']],
      ['irs', ['irs.gov']],
      ['usps', ['usps.com']],
      ['fedex', ['fedex.com']],
      ['ups', ['ups.com']],
      ['dhl', ['dhl.com']]
    ]);
  }

  /**
   * Initialize credential-related keywords
   */
  private initializeCredentialKeywords(): void {
    this.credentialKeywords = new Set([
      'password', 'username', 'login', 'sign in', 'log in',
      'verify', 'confirm', 'update', 'validate', 'authenticate',
      'security code', 'verification code', 'pin', 'cvv', 'ssn',
      'social security', 'credit card', 'bank account', 'routing number',
      'personal information', 'account details', 'billing information',
      'two factor', '2fa', 'backup codes', 'recovery', 'reset password',
      'security question', 'mothers maiden', 'date of birth',
      'phone number', 'email address', 'home address'
    ]);
  }

  /**
   * Add custom brand-domain mapping
   */
  public addBrandDomain(brand: string, domains: string[]): void {
    const existing = this.brandDomainMap.get(brand.toLowerCase()) || [];
    this.brandDomainMap.set(brand.toLowerCase(), [...existing, ...domains]);
  }

  /**
   * Add custom credential keyword
   */
  public addCredentialKeyword(keyword: string): void {
    this.credentialKeywords.add(keyword.toLowerCase());
  }

  /**
   * Get brand domain mappings
   */
  public getBrandDomainMap(): Map<string, string[]> {
    return new Map(this.brandDomainMap);
  }

  /**
   * Get credential keywords
   */
  public getCredentialKeywords(): Set<string> {
    return new Set(this.credentialKeywords);
  }
}