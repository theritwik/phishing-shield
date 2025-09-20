export interface AnalysisResult {
  level: 'green' | 'yellow' | 'red';
  score: number;
  reasons: string[];
  evidence: Record<string, unknown>;
}

export interface ScanRequest {
  subject?: string;
  body?: string;
  links: string[];
}

export interface SafeOpenQuery {
  url: string;
}

export interface NLPAnalysis {
  suspiciousWords: string[];
  phishingIndicators: string[];
  sentiment: number;
  confidence: number;
}

export interface URLAnalysis {
  url: string;
  suspicious: boolean;
  reasons: string[];
  reputation: number;
  redirects: string[];
  features: URLFeatures;
}

export interface URLFeatures {
  // Basic URL structure
  isIpHost: boolean;
  hasPunycode: boolean;
  isShortener: boolean;
  isHttps: boolean;
  hasNonStandardPort: boolean;
  
  // Brand impersonation
  brandInPath: string | null;
  brandInDomain: string | null;
  brandMismatch: boolean;
  levenshteinDistance: number | null;
  
  // Live analysis results
  redirectCount: number;
  finalUrl: string | null;
  responseTime: number | null;
  httpStatus: number | null;
  isReachable: boolean;
  
  // Additional features
  pathDepth: number;
  queryParams: number;
  subdomainCount: number;
  containsSuspiciousKeywords: boolean;
}

export interface SandboxResult {
  url: string;
  screenshot?: string;
  title: string;
  content: string;
  suspicious: boolean;
  threats: string[];
  metadata: {
    loadTime: number;
    redirects: string[];
    finalUrl: string;
  };
}

export interface ScoreComponents {
  nlpScore: number;
  urlScore: number;
  sandboxScore: number;
  weights: {
    nlp: number;
    url: number;
    sandbox: number;
  };
}