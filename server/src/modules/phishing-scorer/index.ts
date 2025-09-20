// Unified Phishing Detection Scoring System
// Combines URL analysis, content analysis, and visual evidence into weighted risk assessment

export interface ScoringWeights {
  // URL-based features
  ipHost: number;
  punycode: number;
  shortener: number;
  multipleRedirects: number; // redirects >= 2
  nonHttps: number;
  
  // Content-based features
  passwordField: number;
  credentialKeywords: number;
  brandMismatch: number;
  urgency: number;
  spellingAnomaly: number;
}

export interface FeatureScore {
  feature: string;
  points: number;
  reason: string;
  evidence?: any;
}

export interface EvidenceBundle {
  redirectChain: string[];
  finalUrl: string;
  domSnippet: string;
  domSnippetLength: number;
  screenshot: string; // base64 encoded
  screenshotSize: number; // bytes
  analysisTimestamp: string;
  technicalDetails: {
    responseStatus: number;
    loadTime: number;
    hasPasswordFields: boolean;
    formCount: number;
    jsErrors: string[];
  };
}

export interface RiskAssessment {
  totalScore: number;
  riskLevel: 'green' | 'yellow' | 'red';
  confidence: number;
  featureScores: FeatureScore[];
  humanReadableReasons: string[];
  evidenceBundle: EvidenceBundle;
  processingTime: number;
}

export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  // URL-based features (higher risk for infrastructure anomalies)
  ipHost: 25,           // Raw IP instead of domain
  punycode: 20,         // Internationalized domain spoofing
  shortener: 10,        // URL shortening services
  multipleRedirects: 10, // Chain of redirects (>= 2)
  nonHttps: 10,         // Unencrypted connection
  
  // Content-based features (direct phishing indicators)
  passwordField: 20,    // Login forms present
  credentialKeywords: 10, // "verify", "confirm", "update" etc.
  brandMismatch: 20,    // Brand mentioned but domain doesn't match
  urgency: 10,          // Time pressure tactics
  spellingAnomaly: 5    // Intentional misspellings
};

export class PhishingScorer {
  private weights: ScoringWeights;

  constructor(customWeights?: Partial<ScoringWeights>) {
    this.weights = {
      ...DEFAULT_SCORING_WEIGHTS,
      ...customWeights
    };
  }

  /**
   * Map total score to risk level with clear thresholds
   */
  public calculateRiskLevel(totalScore: number): 'green' | 'yellow' | 'red' {
    if (totalScore >= 40) return 'red';    // High risk
    if (totalScore >= 20) return 'yellow'; // Medium risk
    return 'green';                        // Low risk
  }

  /**
   * Generate human-readable risk level description
   */
  public getRiskLevelDescription(riskLevel: 'green' | 'yellow' | 'red'): string {
    switch (riskLevel) {
      case 'red':
        return 'High Risk - Strong indicators of phishing attempt';
      case 'yellow':
        return 'Medium Risk - Suspicious characteristics detected';
      case 'green':
        return 'Low Risk - Appears to be legitimate';
    }
  }

  /**
   * Calculate confidence based on number of signals and their strength
   */
  public calculateConfidence(featureScores: FeatureScore[], totalScore: number): number {
    const activeFeatures = featureScores.filter(f => f.points > 0);
    const featureCount = activeFeatures.length;
    
    // Base confidence increases with more evidence
    let confidence = Math.min(0.9, 0.5 + (featureCount * 0.08));
    
    // Higher scores increase confidence
    if (totalScore >= 40) confidence = Math.min(0.95, confidence + 0.1);
    if (totalScore >= 60) confidence = Math.min(0.98, confidence + 0.05);
    
    // Multiple high-value features increase confidence
    const highValueFeatures = activeFeatures.filter(f => f.points >= 15);
    if (highValueFeatures.length >= 2) {
      confidence = Math.min(0.97, confidence + 0.1);
    }
    
    return Math.round(confidence * 100) / 100;
  }

  /**
   * Create evidence bundle with size limits and safety checks
   */
  public createEvidenceBundle(
    redirectChain: string[],
    finalUrl: string,
    domContent: string,
    screenshot: Buffer,
    technicalDetails: any
  ): EvidenceBundle {
    // Cap DOM snippet to reasonable size (default 2000 chars as mentioned in requirements)
    const maxDomLength = 2000;
    const domSnippet = domContent.length > maxDomLength 
      ? domContent.substring(0, maxDomLength) + '...[truncated]'
      : domContent;

    // Convert screenshot to base64 with size limit (cap at 1MB)
    const maxScreenshotSize = 1024 * 1024; // 1MB
    let screenshotBase64 = '';
    let screenshotSize = 0;

    if (screenshot && screenshot.length > 0) {
      if (screenshot.length <= maxScreenshotSize) {
        screenshotBase64 = screenshot.toString('base64');
        screenshotSize = screenshot.length;
      } else {
        // Create placeholder for oversized screenshots
        screenshotBase64 = 'data:text/plain;base64,' + 
          Buffer.from('Screenshot too large (exceeds 1MB limit)').toString('base64');
        screenshotSize = screenshot.length;
      }
    }

    return {
      redirectChain: redirectChain.slice(0, 10), // Limit redirect chain length
      finalUrl,
      domSnippet,
      domSnippetLength: domContent.length,
      screenshot: screenshotBase64,
      screenshotSize,
      analysisTimestamp: new Date().toISOString(),
      technicalDetails: {
        responseStatus: technicalDetails.responseStatus || 0,
        loadTime: technicalDetails.loadTime || 0,
        hasPasswordFields: technicalDetails.hasPasswordFields || false,
        formCount: technicalDetails.formCount || 0,
        jsErrors: (technicalDetails.jsErrors || []).slice(0, 5) // Limit error count
      }
    };
  }

  /**
   * Generate comprehensive human-readable reasons
   */
  public generateHumanReadableReasons(
    featureScores: FeatureScore[],
    riskLevel: 'green' | 'yellow' | 'red',
    totalScore: number
  ): string[] {
    const reasons: string[] = [];
    
    // Add risk level summary
    reasons.push(`${this.getRiskLevelDescription(riskLevel)} (Score: ${totalScore})`);
    
    // Group and prioritize reasons by impact
    const highImpactFeatures = featureScores
      .filter(f => f.points >= 15)
      .sort((a, b) => b.points - a.points);
    
    const mediumImpactFeatures = featureScores
      .filter(f => f.points >= 5 && f.points < 15)
      .sort((a, b) => b.points - a.points);
    
    const lowImpactFeatures = featureScores
      .filter(f => f.points > 0 && f.points < 5)
      .sort((a, b) => b.points - a.points);

    // Add high-impact reasons first
    if (highImpactFeatures.length > 0) {
      reasons.push('🔴 Critical Indicators:');
      highImpactFeatures.forEach(feature => {
        reasons.push(`  • ${feature.reason} (+${feature.points} points)`);
      });
    }

    // Add medium-impact reasons
    if (mediumImpactFeatures.length > 0) {
      reasons.push('🟡 Warning Signs:');
      mediumImpactFeatures.forEach(feature => {
        reasons.push(`  • ${feature.reason} (+${feature.points} points)`);
      });
    }

    // Add low-impact reasons (limit to avoid noise)
    if (lowImpactFeatures.length > 0) {
      reasons.push('🟢 Minor Concerns:');
      lowImpactFeatures.slice(0, 3).forEach(feature => {
        reasons.push(`  • ${feature.reason} (+${feature.points} points)`);
      });
      
      if (lowImpactFeatures.length > 3) {
        reasons.push(`  • ... and ${lowImpactFeatures.length - 3} other minor indicators`);
      }
    }

    // Add context for score ranges
    if (totalScore >= 60) {
      reasons.push('⚠️ Extremely high risk - multiple critical indicators present');
    } else if (totalScore >= 40) {
      reasons.push('⚠️ High risk - strong phishing indicators detected');
    } else if (totalScore >= 20) {
      reasons.push('⚠️ Moderate risk - some suspicious characteristics found');
    } else {
      reasons.push('✅ Low risk - no significant threats detected');
    }

    // Add actionable advice
    switch (riskLevel) {
      case 'red':
        reasons.push('🚨 RECOMMENDATION: Do not interact with this content. Report as phishing.');
        break;
      case 'yellow':
        reasons.push('⚠️ RECOMMENDATION: Exercise caution. Verify sender through alternative means.');
        break;
      case 'green':
        reasons.push('✅ RECOMMENDATION: Content appears safe, but remain vigilant.');
        break;
    }

    return reasons;
  }

  /**
   * Update scoring weights (useful for tuning)
   */
  public updateWeights(newWeights: Partial<ScoringWeights>): void {
    this.weights = {
      ...this.weights,
      ...newWeights
    };
  }

  /**
   * Get current scoring weights
   */
  public getWeights(): ScoringWeights {
    return { ...this.weights };
  }

  /**
   * Validate feature score
   */
  public validateFeatureScore(feature: string, points: number, reason: string): FeatureScore {
    // Ensure points are non-negative and reasonable
    const validatedPoints = Math.max(0, Math.min(points, 50)); // Cap at 50 points per feature
    
    return {
      feature: feature.trim(),
      points: validatedPoints,
      reason: reason.trim(),
      evidence: undefined
    };
  }

  /**
   * Get scoring statistics for monitoring/debugging
   */
  public getWeightStats(): {
    totalPossibleScore: number;
    averageWeight: number;
    highestWeight: { feature: string; weight: number };
    lowestWeight: { feature: string; weight: number };
  } {
    const weights = Object.entries(this.weights);
    const values = weights.map(([, weight]) => weight);
    
    const totalPossible = values.reduce((sum, weight) => sum + weight, 0);
    const average = totalPossible / values.length;
    
    const highest = weights.reduce((max, [feature, weight]) => 
      weight > max.weight ? { feature, weight } : max, 
      { feature: '', weight: 0 }
    );
    
    const lowest = weights.reduce((min, [feature, weight]) => 
      weight < min.weight ? { feature, weight } : min, 
      { feature: '', weight: Infinity }
    );

    return {
      totalPossibleScore: totalPossible,
      averageWeight: Math.round(average * 100) / 100,
      highestWeight: highest,
      lowestWeight: lowest
    };
  }
}