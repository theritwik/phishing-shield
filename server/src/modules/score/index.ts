import { AnalysisResult, NLPAnalysis, URLAnalysis, SandboxResult, ScoreComponents } from '@/types/index.js';

export class ScoreCalculator {
  private static readonly DEFAULT_WEIGHTS = {
    nlp: 0.3,
    url: 0.4,
    sandbox: 0.3
  };

  private static readonly RISK_THRESHOLDS = {
    green: 0.3,
    yellow: 0.7
  };

  combine(
    nlpAnalysis: NLPAnalysis,
    urlAnalyses: URLAnalysis[],
    sandboxResult?: SandboxResult
  ): AnalysisResult {
    const components = this.calculateComponents(nlpAnalysis, urlAnalyses, sandboxResult);
    const finalScore = this.calculateFinalScore(components);
    const level = this.determineRiskLevel(finalScore);
    const reasons = this.generateReasons(nlpAnalysis, urlAnalyses, sandboxResult);
    const evidence = this.compileEvidence(nlpAnalysis, urlAnalyses, sandboxResult, components);

    return {
      level,
      score: finalScore,
      reasons,
      evidence
    };
  }

  private calculateComponents(
    nlpAnalysis: NLPAnalysis,
    urlAnalyses: URLAnalysis[],
    sandboxResult?: SandboxResult
  ): ScoreComponents {
    // Calculate NLP score (0-1, where 1 is most suspicious)
    const nlpScore = this.calculateNLPScore(nlpAnalysis);
    
    // Calculate URL score (average of all URL analyses)
    const urlScore = this.calculateURLScore(urlAnalyses);
    
    // Calculate sandbox score
    const sandboxScore = sandboxResult ? this.calculateSandboxScore(sandboxResult) : 0;

    // Adjust weights based on available data
    const weights = this.adjustWeights(!!sandboxResult);

    return {
      nlpScore,
      urlScore,
      sandboxScore,
      weights
    };
  }

  private calculateNLPScore(analysis: NLPAnalysis): number {
    let score = 0;

    // Base score from suspicious words (each word adds risk)
    score += Math.min(0.4, analysis.suspiciousWords.length * 0.1);

    // Phishing indicators are more serious
    score += Math.min(0.4, analysis.phishingIndicators.length * 0.15);

    // Negative sentiment indicates urgency/fear tactics
    if (analysis.sentiment < -0.3) {
      score += 0.3;
    } else if (analysis.sentiment < 0) {
      score += 0.1;
    }

    // Weight by confidence
    score *= analysis.confidence;

    return Math.min(1, score);
  }

  private calculateURLScore(analyses: URLAnalysis[]): number {
    if (analyses.length === 0) return 0;

    let totalScore = 0;
    let maxScore = 0;

    for (const analysis of analyses) {
      // Convert reputation (0-1, where 1 is good) to risk score (0-1, where 1 is bad)
      const riskScore = 1 - analysis.reputation;
      totalScore += riskScore;
      maxScore = Math.max(maxScore, riskScore);
    }

    // Use combination of average and maximum risk
    // This ensures that one very suspicious URL raises the overall score
    const avgScore = totalScore / analyses.length;
    return (avgScore * 0.6) + (maxScore * 0.4);
  }

  private calculateSandboxScore(result: SandboxResult): number {
    let score = 0;

    // Base suspicious flag
    if (result.suspicious) {
      score += 0.5;
    }

    // Each threat adds to the score
    score += Math.min(0.4, result.threats.length * 0.1);

    // Redirects can be suspicious
    const redirectCount = result.metadata.redirects.length;
    if (redirectCount > 2) {
      score += Math.min(0.3, redirectCount * 0.05);
    }

    // Very slow loading might indicate suspicious behavior
    if (result.metadata.loadTime > 10000) {
      score += 0.1;
    }

    return Math.min(1, score);
  }

  private adjustWeights(hasSandboxData: boolean): { nlp: number; url: number; sandbox: number } {
    if (!hasSandboxData) {
      // Redistribute sandbox weight to URL analysis when sandbox data unavailable
      return {
        nlp: 0.4,
        url: 0.6,
        sandbox: 0
      };
    }

    return ScoreCalculator.DEFAULT_WEIGHTS;
  }

  private calculateFinalScore(components: ScoreComponents): number {
    const { nlpScore, urlScore, sandboxScore, weights } = components;
    
    return (
      nlpScore * weights.nlp +
      urlScore * weights.url +
      sandboxScore * weights.sandbox
    );
  }

  private determineRiskLevel(score: number): 'green' | 'yellow' | 'red' {
    if (score <= ScoreCalculator.RISK_THRESHOLDS.green) {
      return 'green';
    } else if (score <= ScoreCalculator.RISK_THRESHOLDS.yellow) {
      return 'yellow';
    } else {
      return 'red';
    }
  }

  private generateReasons(
    nlpAnalysis: NLPAnalysis,
    urlAnalyses: URLAnalysis[],
    sandboxResult?: SandboxResult
  ): string[] {
    const reasons: string[] = [];

    // NLP-based reasons
    if (nlpAnalysis.suspiciousWords.length > 0) {
      reasons.push(`Contains suspicious keywords: ${nlpAnalysis.suspiciousWords.slice(0, 3).join(', ')}`);
    }

    if (nlpAnalysis.phishingIndicators.length > 0) {
      reasons.push(`Phishing patterns detected: ${nlpAnalysis.phishingIndicators.length} indicators found`);
    }

    if (nlpAnalysis.sentiment < -0.3) {
      reasons.push('Uses urgency and fear tactics');
    }

    // URL-based reasons
    const suspiciousUrls = urlAnalyses.filter(analysis => analysis.suspicious);
    if (suspiciousUrls.length > 0) {
      reasons.push(`${suspiciousUrls.length} suspicious URL(s) detected`);
      
      // Add specific URL reasons (limit to avoid overwhelming user)
      const urlReasons = suspiciousUrls
        .flatMap(analysis => analysis.reasons)
        .slice(0, 3);
      reasons.push(...urlReasons);
    }

    // Sandbox-based reasons
    if (sandboxResult?.suspicious) {
      reasons.push('Suspicious behavior detected in sandbox analysis');
      
      if (sandboxResult.threats.length > 0) {
        reasons.push(...sandboxResult.threats.slice(0, 2));
      }
    }

    return reasons.slice(0, 8); // Limit to most important reasons
  }

  private compileEvidence(
    nlpAnalysis: NLPAnalysis,
    urlAnalyses: URLAnalysis[],
    sandboxResult: SandboxResult | undefined,
    components: ScoreComponents
  ): Record<string, unknown> {
    return {
      timestamp: new Date().toISOString(),
      scoring: {
        finalScore: components.nlpScore * components.weights.nlp + 
                   components.urlScore * components.weights.url + 
                   components.sandboxScore * components.weights.sandbox,
        components: {
          nlp: {
            score: components.nlpScore,
            weight: components.weights.nlp,
            confidence: nlpAnalysis.confidence
          },
          url: {
            score: components.urlScore,
            weight: components.weights.url,
            analyzedUrls: urlAnalyses.length
          },
          sandbox: {
            score: components.sandboxScore,
            weight: components.weights.sandbox,
            available: !!sandboxResult
          }
        }
      },
      analysis: {
        nlp: {
          suspiciousWordsCount: nlpAnalysis.suspiciousWords.length,
          phishingIndicatorsCount: nlpAnalysis.phishingIndicators.length,
          sentiment: nlpAnalysis.sentiment
        },
        urls: urlAnalyses.map(analysis => ({
          url: analysis.url,
          suspicious: analysis.suspicious,
          reputation: analysis.reputation,
          reasonCount: analysis.reasons.length
        })),
        sandbox: sandboxResult ? {
          suspicious: sandboxResult.suspicious,
          threatCount: sandboxResult.threats.length,
          redirectCount: sandboxResult.metadata.redirects.length,
          loadTime: sandboxResult.metadata.loadTime,
          finalUrl: sandboxResult.metadata.finalUrl
        } : null
      }
    };
  }
}

export const scoreCalculator = new ScoreCalculator();