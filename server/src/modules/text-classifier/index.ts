// Lightweight Text Classifier for Phishing Intent Detection
// Uses TF-IDF analysis with curated lexicons and rule-based classification

import { TFIDFAnalyzer, TextFeatures } from './tfidf.js';
import { SpellChecker, SpellingAnalysis } from './spell-check.js';
import { PHISHING_LEXICON, PhishingLexicon } from './lexicons.js';

export interface PhishingFeatures {
  urgencyScore: number;
  brandSpoofTerms: string[];
  spellingAnomalyScore: number;
  scareScore: number;
  credentialHarvestScore: number;
  socialEngineeringScore: number;
  financialTermScore: number;
  suspiciousPatterns: string[];
  textMetrics: {
    capsRatio: number;
    numberRatio: number;
    specialCharRatio: number;
    avgWordLength: number;
    uniqueTermsRatio: number;
  };
}

export interface PhishingAnalysis {
  overallScore: number;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  features: PhishingFeatures;
  explanation: string[];
  confidence: number;
  processingTime: number;
}

export class PhishingTextClassifier {
  private tfidfAnalyzer: TFIDFAnalyzer;
  private spellChecker: SpellChecker;
  private lexicon: PhishingLexicon;

  constructor() {
    this.tfidfAnalyzer = new TFIDFAnalyzer();
    this.spellChecker = new SpellChecker();
    this.lexicon = PHISHING_LEXICON;
  }

  /**
   * Main analysis function - analyzes subject and body for phishing intent
   */
  public analyzeText(subject: string, body: string): PhishingAnalysis {
    const startTime = Date.now();
    
    // Combine subject and body with weighted importance
    const combinedText = this.combineTexts(subject, body);
    
    // Extract basic text features
    const textFeatures = this.tfidfAnalyzer.extractFeatures(combinedText);
    
    // Perform spelling analysis
    const spellingAnalysis = this.spellChecker.analyzeText(combinedText);
    
    // Calculate individual feature scores
    const urgencyScore = this.calculateUrgencyScore(combinedText, subject);
    const scareScore = this.calculateScareScore(combinedText);
    const credentialHarvestScore = this.calculateCredentialHarvestScore(combinedText);
    const socialEngineeringScore = this.calculateSocialEngineeringScore(combinedText);
    const financialTermScore = this.calculateFinancialScore(combinedText);
    const brandSpoofTerms = this.detectBrandSpoofing(combinedText, spellingAnalysis);
    const suspiciousPatterns = this.detectSuspiciousPatterns(combinedText, subject);
    
    // Build features object
    const features: PhishingFeatures = {
      urgencyScore,
      brandSpoofTerms,
      spellingAnomalyScore: spellingAnalysis.anomalyScore,
      scareScore,
      credentialHarvestScore,
      socialEngineeringScore,
      financialTermScore,
      suspiciousPatterns,
      textMetrics: {
        capsRatio: textFeatures.capsRatio,
        numberRatio: textFeatures.numberRatio,
        specialCharRatio: textFeatures.specialCharRatio,
        avgWordLength: textFeatures.avgWordLength,
        uniqueTermsRatio: textFeatures.uniqueTerms / Math.max(1, textFeatures.totalTokens)
      }
    };
    
    // Calculate overall risk score
    const overallScore = this.calculateOverallScore(features, textFeatures);
    const riskLevel = this.determineRiskLevel(overallScore);
    const explanation = this.generateExplanation(features, overallScore);
    const confidence = this.calculateConfidence(features, textFeatures);
    
    const processingTime = Date.now() - startTime;
    
    return {
      overallScore,
      riskLevel,
      features,
      explanation,
      confidence,
      processingTime
    };
  }

  /**
   * Combine subject and body with appropriate weighting
   */
  private combineTexts(subject: string, body: string): string {
    // Subject line typically has higher phishing signal density
    const weightedSubject = Array(3).fill(subject || '').join(' ');
    return `${weightedSubject} ${body || ''}`.trim();
  }

  /**
   * Calculate urgency score based on time-pressure tactics
   */
  private calculateUrgencyScore(text: string, subject: string): number {
    const urgencyInText = this.tfidfAnalyzer.getCategoryScore(text, this.lexicon.urgencyTerms);
    const urgencyInSubject = this.tfidfAnalyzer.getCategoryScore(subject, this.lexicon.urgencyTerms);
    
    // Weight subject line urgency higher
    const combinedScore = (urgencyInText * 0.6) + (urgencyInSubject * 0.4);
    
    // Boost for multiple urgency terms
    const urgencyTermCount = this.countTermMatches(text, this.lexicon.urgencyTerms);
    const boost = Math.min(0.3, urgencyTermCount * 0.1);
    
    return Math.min(1.0, combinedScore + boost);
  }

  /**
   * Calculate scare tactics score
   */
  private calculateScareScore(text: string): number {
    const scareScore = this.tfidfAnalyzer.getCategoryScore(text, this.lexicon.scareTerms);
    const scareTermCount = this.countTermMatches(text, this.lexicon.scareTerms);
    
    // Boost for multiple scare terms
    const boost = Math.min(0.2, scareTermCount * 0.05);
    
    return Math.min(1.0, scareScore + boost);
  }

  /**
   * Calculate credential harvesting score
   */
  private calculateCredentialHarvestScore(text: string): number {
    const credentialScore = this.tfidfAnalyzer.getCategoryScore(text, this.lexicon.credentialHarvestTerms);
    const credentialTermCount = this.countTermMatches(text, this.lexicon.credentialHarvestTerms);
    
    // Higher boost for credential terms as they're strong phishing indicators
    const boost = Math.min(0.4, credentialTermCount * 0.08);
    
    return Math.min(1.0, credentialScore + boost);
  }

  /**
   * Calculate social engineering tactics score
   */
  private calculateSocialEngineeringScore(text: string): number {
    return this.tfidfAnalyzer.getCategoryScore(text, this.lexicon.socialEngineeringTerms);
  }

  /**
   * Calculate financial terms score
   */
  private calculateFinancialScore(text: string): number {
    return this.tfidfAnalyzer.getCategoryScore(text, this.lexicon.financialTerms);
  }

  /**
   * Detect brand spoofing attempts
   */
  private detectBrandSpoofing(text: string, spellingAnalysis: SpellingAnalysis): string[] {
    const brandTerms: string[] = [];
    
    // Direct brand term matches
    const directMatches = this.findTermMatches(text, this.lexicon.brandSpoofTerms);
    brandTerms.push(...directMatches);
    
    // Check spelling anomalies for potential brand spoofing
    for (const suspicious of spellingAnalysis.suspiciousWords) {
      for (const suggestion of suspicious.suggestions) {
        if (this.lexicon.brandSpoofTerms.includes(suggestion.toLowerCase())) {
          brandTerms.push(suspicious.word);
        }
      }
    }
    
    // Check substitution patterns
    for (const pattern of spellingAnalysis.substitutionPatterns) {
      if (this.lexicon.brandSpoofTerms.includes(pattern.original.toLowerCase())) {
        brandTerms.push(pattern.substituted);
      }
    }
    
    return [...new Set(brandTerms)]; // Remove duplicates
  }

  /**
   * Detect suspicious patterns in text
   */
  private detectSuspiciousPatterns(text: string, subject: string): string[] {
    const patterns: string[] = [];
    
    // Check for excessive capitalization in subject
    if (subject) {
      const capsRatio = (subject.match(/[A-Z]/g) || []).length / subject.length;
      if (capsRatio > 0.5 && subject.length > 10) {
        patterns.push('excessive_caps_subject');
      }
    }
    
    // Check for excessive punctuation
    const punctuationRatio = (text.match(/[!?]{2,}/g) || []).length;
    if (punctuationRatio > 0) {
      patterns.push('excessive_punctuation');
    }
    
    // Check for mixed case in words (CapS LoCk style)
    const mixedCaseWords = text.match(/\b[a-z]+[A-Z]+[a-z]*\b|\b[A-Z]+[a-z]+[A-Z]+[a-z]*\b/g);
    if (mixedCaseWords && mixedCaseWords.length > 2) {
      patterns.push('mixed_case_words');
    }
    
    // Check for suspicious URLs/domains
    const urlPattern = /https?:\/\/[^\s]+/gi;
    const urls = text.match(urlPattern) || [];
    for (const url of urls) {
      if (this.isSuspiciousUrl(url)) {
        patterns.push('suspicious_url');
      }
    }
    
    // Check for phone numbers (often used in scams)
    const phonePattern = /(?:\+?1[-.\s]?)?\(?[0-9]{3}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4}/g;
    if (phonePattern.test(text)) {
      patterns.push('contains_phone_number');
    }
    
    return patterns;
  }

  /**
   * Calculate overall phishing risk score
   */
  private calculateOverallScore(features: PhishingFeatures, textFeatures: TextFeatures): number {
    // Weighted scoring based on importance of different signals
    const weights = {
      urgency: 0.20,
      scare: 0.15,
      credentialHarvest: 0.25,
      socialEngineering: 0.10,
      financial: 0.08,
      brandSpoof: 0.12,
      spellingAnomaly: 0.10
    };
    
    let score = 0;
    
    // Core phishing signals
    score += features.urgencyScore * weights.urgency;
    score += features.scareScore * weights.scare;
    score += features.credentialHarvestScore * weights.credentialHarvest;
    score += features.socialEngineeringScore * weights.socialEngineering;
    score += features.financialTermScore * weights.financial;
    score += features.spellingAnomalyScore * weights.spellingAnomaly;
    
    // Brand spoofing boost
    if (features.brandSpoofTerms.length > 0) {
      score += Math.min(0.3, features.brandSpoofTerms.length * 0.1) * weights.brandSpoof / 0.1;
    }
    
    // Text metric adjustments
    if (features.textMetrics.capsRatio > 0.4) {
      score += 0.05; // Excessive caps boost
    }
    
    if (features.suspiciousPatterns.length > 0) {
      score += Math.min(0.15, features.suspiciousPatterns.length * 0.03);
    }
    
    // Length penalty for very short texts (may be incomplete analysis)
    if (textFeatures.totalTokens < 5) {
      score *= 0.8;
    }
    
    return Math.min(1.0, score);
  }

  /**
   * Determine risk level based on overall score
   */
  private determineRiskLevel(score: number): 'low' | 'medium' | 'high' | 'critical' {
    if (score >= 0.8) return 'critical';
    if (score >= 0.6) return 'high';
    if (score >= 0.35) return 'medium';
    return 'low';
  }

  /**
   * Calculate confidence in the analysis
   */
  private calculateConfidence(features: PhishingFeatures, textFeatures: TextFeatures): number {
    let confidence = 0.7; // Base confidence
    
    // Increase confidence with more text to analyze
    if (textFeatures.totalTokens > 20) confidence += 0.1;
    if (textFeatures.totalTokens > 50) confidence += 0.1;
    
    // Increase confidence with multiple signal types
    const signalTypes = [
      features.urgencyScore > 0.3,
      features.scareScore > 0.3,
      features.credentialHarvestScore > 0.3,
      features.brandSpoofTerms.length > 0,
      features.spellingAnomalyScore > 0.3,
      features.suspiciousPatterns.length > 0
    ].filter(Boolean).length;
    
    confidence += signalTypes * 0.03;
    
    return Math.min(0.95, confidence);
  }

  /**
   * Generate human-readable explanation of the analysis
   */
  private generateExplanation(features: PhishingFeatures, overallScore: number): string[] {
    const explanations: string[] = [];
    
    if (features.urgencyScore > 0.4) {
      explanations.push(`High urgency indicators detected (${(features.urgencyScore * 100).toFixed(0)}%)`);
    }
    
    if (features.scareScore > 0.4) {
      explanations.push(`Scare tactics detected (${(features.scareScore * 100).toFixed(0)}%)`);
    }
    
    if (features.credentialHarvestScore > 0.4) {
      explanations.push(`Credential harvesting patterns detected (${(features.credentialHarvestScore * 100).toFixed(0)}%)`);
    }
    
    if (features.brandSpoofTerms.length > 0) {
      explanations.push(`Potential brand spoofing: ${features.brandSpoofTerms.join(', ')}`);
    }
    
    if (features.spellingAnomalyScore > 0.4) {
      explanations.push(`Spelling anomalies detected (${(features.spellingAnomalyScore * 100).toFixed(0)}%)`);
    }
    
    if (features.suspiciousPatterns.length > 0) {
      explanations.push(`Suspicious patterns: ${features.suspiciousPatterns.join(', ')}`);
    }
    
    if (features.textMetrics.capsRatio > 0.4) {
      explanations.push('Excessive capitalization detected');
    }
    
    if (explanations.length === 0) {
      explanations.push('No significant phishing indicators detected');
    }
    
    explanations.push(`Overall risk score: ${(overallScore * 100).toFixed(1)}%`);
    
    return explanations;
  }

  /**
   * Count matching terms in text
   */
  private countTermMatches(text: string, terms: string[]): number {
    const lowerText = text.toLowerCase();
    return terms.filter(term => lowerText.includes(term.toLowerCase())).length;
  }

  /**
   * Find matching terms in text
   */
  private findTermMatches(text: string, terms: string[]): string[] {
    const lowerText = text.toLowerCase();
    return terms.filter(term => lowerText.includes(term.toLowerCase()));
  }

  /**
   * Check if URL appears suspicious
   */
  private isSuspiciousUrl(url: string): boolean {
    const suspiciousPatterns = [
      /bit\.ly|tinyurl|t\.co/, // URL shorteners
      /[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}/, // IP addresses
      /[a-z0-9-]+\.(tk|ml|ga|cf|xyz|top|click)/, // Suspicious TLDs
      /[0-9a-f]{8,}\./, // Random hex in domain
      /[a-z]+-[a-z]+-[a-z]+\.com/, // Hyphenated domains
    ];
    
    return suspiciousPatterns.some(pattern => pattern.test(url.toLowerCase()));
  }

  /**
   * Get analyzer statistics
   */
  public getStats(): {
    tfidf: any;
    lexicon: {
      urgencyTerms: number;
      scareTerms: number;
      credentialTerms: number;
      brandTerms: number;
      socialEngineeringTerms: number;
      financialTerms: number;
    };
  } {
    return {
      tfidf: this.tfidfAnalyzer.getStats(),
      lexicon: {
        urgencyTerms: this.lexicon.urgencyTerms.length,
        scareTerms: this.lexicon.scareTerms.length,
        credentialTerms: this.lexicon.credentialHarvestTerms.length,
        brandTerms: this.lexicon.brandSpoofTerms.length,
        socialEngineeringTerms: this.lexicon.socialEngineeringTerms.length,
        financialTerms: this.lexicon.financialTerms.length
      }
    };
  }
}