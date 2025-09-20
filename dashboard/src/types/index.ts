// Types for the Phishing Shield Dashboard

export type RiskLevel = 'green' | 'yellow' | 'red';

export interface ScanResult {
  id: string;
  url: string;
  subject?: string;
  riskLevel: RiskLevel;
  totalScore: number;
  confidence: number;
  timestamp: string;
  humanReadableReasons: string[];
  evidenceBundle: {
    finalUrl: string;
    redirectChain: string[];
    domSnippet: string;
    domSnippetLength: number;
    screenshot?: string;
    screenshotSize: number;
    analysisTimestamp: string;
    technicalDetails: {
      responseStatus: number;
      loadTime: number;
      hasPasswordFields: boolean;
      formCount: number;
      jsErrors: string[];
    };
  };
  performanceMetrics: {
    sandboxTime: number;
    analysisTime: number;
    totalTime: number;
  };
}

export interface DashboardKPIs {
  scansToday: number;
  redFlags: number;
  avgScore: number;
  totalScans: number;
  trendsUp: boolean;
}

export interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
  error?: string;
}

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message?: string;
  duration?: number;
}

export interface DrawerData {
  scan: ScanResult | null;
  isOpen: boolean;
}