// Unified Phishing Detection Analysis
// Combines URL analysis, content analysis, and Playwright sandbox results

import { PlaywrightSandbox, ProbeResult } from '../sandbox/index.js';
import { URLAnalyzer, URLAnalysis } from './url-analyzer.js';
import { ContentAnalyzer, ContentAnalysis } from './content-analyzer.js';
import { 
  PhishingScorer, 
  RiskAssessment, 
  FeatureScore, 
  EvidenceBundle, 
  ScoringWeights,
  DEFAULT_SCORING_WEIGHTS 
} from './index.js';

export interface UnifiedAnalysisOptions {
  customWeights?: Partial<ScoringWeights>;
  includeScreenshot?: boolean;
  maxScreenshotSize?: number;
  timeoutMs?: number;
  headless?: boolean;
}

export interface UnifiedAnalysisResult extends RiskAssessment {
  originalUrl: string;
  analysisId: string;
  urlAnalysis: URLAnalysis;
  contentAnalysis: ContentAnalysis;
  sandboxResult: ProbeResult;
  performanceMetrics: {
    sandboxTime: number;
    analysisTime: number;
    totalTime: number;
  };
}

export class UnifiedPhishingAnalyzer {
  private sandbox: PlaywrightSandbox;
  private urlAnalyzer: URLAnalyzer;
  private contentAnalyzer: ContentAnalyzer;
  private scorer: PhishingScorer;

  constructor(options?: UnifiedAnalysisOptions) {
    // Initialize components
    this.sandbox = new PlaywrightSandbox({
      headless: options?.headless ?? true,
      timeout: options?.timeoutMs ?? 8000,
      cleanUserDataDir: true
    });
    
    this.urlAnalyzer = new URLAnalyzer();
    this.contentAnalyzer = new ContentAnalyzer();
    this.scorer = new PhishingScorer(options?.customWeights);
  }

  /**
   * Perform comprehensive phishing analysis on a URL
   */
  public async analyzeUrl(
    url: string, 
    options?: UnifiedAnalysisOptions
  ): Promise<UnifiedAnalysisResult> {
    const analysisId = this.generateAnalysisId();
    const startTime = Date.now();
    
    // Use options for screenshot configuration
    const includeScreenshot = options?.includeScreenshot ?? true;
    
    try {
      // Step 1: Sandbox analysis (URL probing)
      const sandboxStartTime = Date.now();
      const sandboxResult = await this.sandbox.probe(url);
      const sandboxTime = Date.now() - sandboxStartTime;
      
      // Step 2: URL analysis
      const analysisStartTime = Date.now();
      const urlAnalysis = this.urlAnalyzer.analyzeURL(
        url,
        sandboxResult.finalUrl,
        sandboxResult.redirectChain
      );
      
      // Step 3: Content analysis
      const contentAnalysis = this.contentAnalyzer.analyzeContent(
        sandboxResult.analysis.pageTitle || '',
        sandboxResult.analysis.domSnapshot || '',
        sandboxResult.analysis.hasPasswordFields,
        sandboxResult.analysis.formCount,
        urlAnalysis.domain
      );
      
      // Step 4: Calculate feature scores
      const urlScores = this.urlAnalyzer.calculateURLScores(urlAnalysis, this.scorer.getWeights());
      const contentScores = this.contentAnalyzer.calculateContentScores(contentAnalysis, this.scorer.getWeights());
      const allFeatureScores = [...urlScores, ...contentScores];
      
      // Step 5: Calculate total score and risk level
      const totalScore = allFeatureScores.reduce((sum, score) => sum + score.points, 0);
      const riskLevel = this.scorer.calculateRiskLevel(totalScore);
      const confidence = this.scorer.calculateConfidence(allFeatureScores, totalScore);
      
      // Step 6: Create evidence bundle (with options applied)
      const evidenceBundle = this.scorer.createEvidenceBundle(
        sandboxResult.redirectChain,
        sandboxResult.finalUrl,
        sandboxResult.analysis.domSnapshot || '',
        includeScreenshot ? sandboxResult.screenshot : Buffer.alloc(0),
        {
          responseStatus: sandboxResult.analysis.responseStatus,
          loadTime: sandboxResult.analysis.loadTime,
          hasPasswordFields: sandboxResult.analysis.hasPasswordFields,
          formCount: sandboxResult.analysis.formCount,
          jsErrors: sandboxResult.security?.jsErrors || []
        }
      );
      
      // Step 7: Generate human-readable reasons
      const humanReadableReasons = this.scorer.generateHumanReadableReasons(
        allFeatureScores,
        riskLevel,
        totalScore
      );
      
      const analysisTime = Date.now() - analysisStartTime;
      const totalTime = Date.now() - startTime;
      
      return {
        // Risk assessment data
        totalScore,
        riskLevel,
        confidence,
        featureScores: allFeatureScores,
        humanReadableReasons,
        evidenceBundle,
        processingTime: totalTime,
        
        // Analysis metadata
        originalUrl: url,
        analysisId,
        urlAnalysis,
        contentAnalysis,
        sandboxResult,
        performanceMetrics: {
          sandboxTime,
          analysisTime,
          totalTime
        }
      };
      
    } catch (error) {
      // Return error result with available information
      return this.createErrorResult(url, analysisId, error as Error, Date.now() - startTime);
    }
  }

  /**
   * Batch analyze multiple URLs
   */
  public async analyzeUrls(
    urls: string[], 
    options?: UnifiedAnalysisOptions & { maxConcurrent?: number }
  ): Promise<UnifiedAnalysisResult[]> {
    const maxConcurrent = options?.maxConcurrent ?? 3;
    const results: UnifiedAnalysisResult[] = [];
    
    // Process URLs in batches to avoid overwhelming the system
    for (let i = 0; i < urls.length; i += maxConcurrent) {
      const batch = urls.slice(i, i + maxConcurrent);
      const batchPromises = batch.map(url => 
        this.analyzeUrl(url, options).catch(error => 
          this.createErrorResult(url, this.generateAnalysisId(), error as Error, 0)
        )
      );
      
      const batchResults = await Promise.all(batchPromises);
      results.push(...batchResults);
    }
    
    return results;
  }

  /**
   * Quick risk assessment without full sandbox analysis (faster but less accurate)
   */
  public async quickAnalyze(url: string): Promise<{
    riskLevel: 'green' | 'yellow' | 'red';
    score: number;
    reasons: string[];
    confidence: number;
  }> {
    const urlAnalysis = this.urlAnalyzer.analyzeURL(url, url, []);
    const urlScores = this.urlAnalyzer.calculateURLScores(urlAnalysis, this.scorer.getWeights());
    
    const totalScore = urlScores.reduce((sum, score) => sum + score.points, 0);
    const riskLevel = this.scorer.calculateRiskLevel(totalScore);
    const confidence = Math.max(0.3, this.scorer.calculateConfidence(urlScores, totalScore) - 0.2);
    
    const reasons = this.scorer.generateHumanReadableReasons(urlScores, riskLevel, totalScore);
    
    return {
      riskLevel,
      score: totalScore,
      reasons: reasons.slice(0, 5), // Limit for quick analysis
      confidence
    };
  }

  /**
   * Update scoring weights
   */
  public updateScoringWeights(newWeights: Partial<ScoringWeights>): void {
    this.scorer.updateWeights(newWeights);
  }

  /**
   * Get current scoring configuration
   */
  public getScoringConfig(): {
    weights: ScoringWeights;
    thresholds: { red: number; yellow: number };
    stats: any;
  } {
    return {
      weights: this.scorer.getWeights(),
      thresholds: { red: 40, yellow: 20 },
      stats: this.scorer.getWeightStats()
    };
  }

  /**
   * Clean up resources
   */
  public async cleanup(): Promise<void> {
    await this.sandbox.cleanup();
  }

  /**
   * Health check - verify all components are working
   */
  public async healthCheck(): Promise<{
    sandbox: boolean;
    analyzers: boolean;
    overall: boolean;
  }> {
    try {
      const sandboxHealth = await this.sandbox.healthCheck();
      const analyzersHealth = !!(this.urlAnalyzer && this.contentAnalyzer && this.scorer);
      
      return {
        sandbox: sandboxHealth,
        analyzers: analyzersHealth,
        overall: sandboxHealth && analyzersHealth
      };
    } catch {
      return {
        sandbox: false,
        analyzers: false,
        overall: false
      };
    }
  }

  /**
   * Generate unique analysis ID
   */
  private generateAnalysisId(): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 8);
    return `analysis_${timestamp}_${random}`;
  }

  /**
   * Create error result when analysis fails
   */
  private createErrorResult(
    url: string, 
    analysisId: string, 
    error: Error, 
    processingTime: number
  ): UnifiedAnalysisResult {
    const emptyUrlAnalysis: URLAnalysis = {
      originalUrl: url,
      finalUrl: url,
      redirectChain: [],
      domain: 'error',
      isIP: false,
      isPunycode: false,
      isShortener: false,
      isHttps: false,
      hasMultipleRedirects: false,
      suspiciousPatterns: ['analysis_error']
    };

    const emptyContentAnalysis: ContentAnalysis = {
      hasPasswordFields: false,
      formCount: 0,
      credentialKeywords: [],
      brandMentions: [],
      brandMismatch: false,
      urgencyIndicators: [],
      spellingAnomalies: { score: 0, suspiciousWords: [], patterns: [] },
      socialEngineering: { detected: false, tactics: [] },
      textMetrics: { totalWords: 0, uniqueWords: 0, capsRatio: 0, exclamationCount: 0 }
    };

    const errorSandboxResult: ProbeResult = {
      url,
      finalUrl: url,
      redirectChain: [],
      screenshot: Buffer.alloc(0),
      analysis: {
        pageTitle: 'Analysis Error',
        domSnapshot: `Error: ${error.message}`,
        hasPasswordFields: false,
        formCount: 0,
        inlineJsHandlers: 0,
        suspiciousKeywords: [],
        responseStatus: 0,
        loadTime: 0
      },
      security: {
        mixedContent: false,
        insecureRequests: [],
        cspViolations: [],
        jsErrors: [error.message]
      },
      timestamp: new Date().toISOString()
    };

    const errorFeature: FeatureScore = {
      feature: 'analysis_error',
      points: 0,
      reason: `Analysis failed: ${error.message}`,
      evidence: { error: error.message }
    };

    const evidenceBundle: EvidenceBundle = {
      redirectChain: [],
      finalUrl: url,
      domSnippet: `Error: ${error.message}`,
      domSnippetLength: 0,
      screenshot: '',
      screenshotSize: 0,
      analysisTimestamp: new Date().toISOString(),
      technicalDetails: {
        responseStatus: 0,
        loadTime: 0,
        hasPasswordFields: false,
        formCount: 0,
        jsErrors: [error.message]
      }
    };

    return {
      totalScore: 0,
      riskLevel: 'green',
      confidence: 0,
      featureScores: [errorFeature],
      humanReadableReasons: [
        'Analysis failed due to technical error',
        `Error: ${error.message}`,
        '⚠️ RECOMMENDATION: Try analysis again or verify URL manually'
      ],
      evidenceBundle,
      processingTime,
      originalUrl: url,
      analysisId,
      urlAnalysis: emptyUrlAnalysis,
      contentAnalysis: emptyContentAnalysis,
      sandboxResult: errorSandboxResult,
      performanceMetrics: {
        sandboxTime: 0,
        analysisTime: 0,
        totalTime: processingTime
      }
    };
  }
}

// Static helper functions
export namespace PhishingAnalysis {
  /**
   * Create analyzer with default configuration
   */
  export function createDefault(): UnifiedPhishingAnalyzer {
    return new UnifiedPhishingAnalyzer();
  }

  /**
   * Create analyzer with custom weights
   */
  export function createWithWeights(weights: Partial<ScoringWeights>): UnifiedPhishingAnalyzer {
    return new UnifiedPhishingAnalyzer({ customWeights: weights });
  }

  /**
   * Get default scoring weights
   */
  export function getDefaultWeights(): ScoringWeights {
    return { ...DEFAULT_SCORING_WEIGHTS };
  }

  /**
   * Validate URL before analysis
   */
  export function validateUrl(url: string): { valid: boolean; reason?: string } {
    if (!url || typeof url !== 'string') {
      return { valid: false, reason: 'URL is required and must be a string' };
    }

    if (url.length > 2048) {
      return { valid: false, reason: 'URL is too long (max 2048 characters)' };
    }

    try {
      new URL(url);
      return { valid: true };
    } catch {
      return { valid: false, reason: 'Invalid URL format' };
    }
  }
}