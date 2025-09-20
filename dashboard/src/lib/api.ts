// API utilities for dashboard
import { ScanResult, DashboardKPIs, ApiResponse } from '../types';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:8080';

export class ApiError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
    this.name = 'ApiError';
  }
}

async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      ...options,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new ApiError(`API Error: ${response.status} ${response.statusText} - ${errorText}`, response.status);
    }

    return await response.json();
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(`Network error: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Mock data generator for development
function generateMockScan(id: string): ScanResult {
  const urls = [
    'https://payp4l-security.suspicious.com/login',
    'https://amazon-verification.phishing.com',
    'https://google.com',
    'https://microsoft.com/security',
    'http://192.168.1.100/banking',
    'https://bit.ly/suspicious-link',
    'https://github.com/microsoft/playwright'
  ];
  
  const subjects = [
    'Urgent: Account Security Alert',
    'Verify Your Payment Information',
    'Your Account Has Been Suspended',
    'Welcome to our service',
    'Password Reset Request',
    'Suspicious Login Detected',
    'Monthly Security Report'
  ];

  const riskLevels: Array<{ level: 'green' | 'yellow' | 'red', score: number }> = [
    { level: 'green', score: Math.floor(Math.random() * 20) },
    { level: 'yellow', score: 20 + Math.floor(Math.random() * 20) },
    { level: 'red', score: 40 + Math.floor(Math.random() * 60) }
  ];

  const selectedRisk = riskLevels[Math.floor(Math.random() * riskLevels.length)];
  const url = urls[Math.floor(Math.random() * urls.length)];
  const subject = subjects[Math.floor(Math.random() * subjects.length)];

  const reasons = [
    '🚨 HIGH RISK: Uses IP address instead of domain name',
    '⚠️ Password field detected on suspicious site',
    '🎭 Contains brand name but hosted elsewhere',
    '⏰ Uses urgency words: urgent, immediately',
    '🔒 Non-HTTPS connection detected',
    '📧 Suspicious email patterns detected',
    '🌐 Multiple redirects detected',
    '✅ Domain appears legitimate',
    '🔐 Secure HTTPS connection',
    '🏢 Verified business domain'
  ];

  const selectedReasons = reasons
    .sort(() => 0.5 - Math.random())
    .slice(0, Math.floor(Math.random() * 4) + 1);

  return {
    id,
    url,
    subject,
    riskLevel: selectedRisk.level,
    totalScore: selectedRisk.score,
    confidence: 0.7 + Math.random() * 0.3,
    timestamp: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
    humanReadableReasons: selectedReasons,
    evidenceBundle: {
      finalUrl: url,
      redirectChain: Math.random() > 0.7 ? ['https://bit.ly/abc123', url] : [url],
      domSnippet: `<html><head><title>${subject}</title></head><body><h1>Welcome</h1><form><input type="password" placeholder="Password"/><button>Login</button></form></body></html>`,
      domSnippetLength: 150,
      screenshot: Math.random() > 0.5 ? 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==' : undefined,
      screenshotSize: Math.floor(Math.random() * 500000),
      analysisTimestamp: new Date().toISOString(),
      technicalDetails: {
        responseStatus: Math.random() > 0.1 ? 200 : 404,
        loadTime: Math.floor(Math.random() * 3000),
        hasPasswordFields: Math.random() > 0.5,
        formCount: Math.floor(Math.random() * 3),
        jsErrors: Math.random() > 0.7 ? ['TypeError: Cannot read property'] : []
      }
    },
    performanceMetrics: {
      sandboxTime: Math.floor(Math.random() * 5000) + 1000,
      analysisTime: Math.floor(Math.random() * 100) + 10,
      totalTime: Math.floor(Math.random() * 5000) + 1100
    }
  };
}

export const api = {
  // Get recent scans
  async getRecentScans(limit: number = 50): Promise<ScanResult[]> {
    try {
      // Try to fetch from real API first
      const response = await fetchApi<ApiResponse<ScanResult[]>>(`/api/scans?limit=${limit}`);
      return response.data;
    } catch (error) {
      // Fall back to mock data for development
      console.warn('Using mock data for scans:', error instanceof Error ? error.message : 'Unknown error');
      
      return Array.from({ length: Math.min(limit, 50) }, (_, i) => 
        generateMockScan(`scan-${Date.now()}-${i}`)
      ).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    }
  },

  // Get dashboard KPIs
  async getKPIs(): Promise<DashboardKPIs> {
    try {
      // Try to fetch from real API first
      const response = await fetchApi<ApiResponse<DashboardKPIs>>('/api/dashboard/kpis');
      return response.data;
    } catch (error) {
      // Fall back to mock data for development
      console.warn('Using mock data for KPIs:', error instanceof Error ? error.message : 'Unknown error');
      
      const mockScans = Array.from({ length: 100 }, (_, i) => generateMockScan(`mock-${i}`));
      const today = new Date().toDateString();
      const todayScans = mockScans.filter(scan => 
        new Date(scan.timestamp).toDateString() === today
      );
      const redFlags = mockScans.filter(scan => scan.riskLevel === 'red').length;
      const avgScore = mockScans.reduce((sum, scan) => sum + scan.totalScore, 0) / mockScans.length;

      return {
        scansToday: todayScans.length,
        redFlags,
        avgScore: Math.round(avgScore * 100) / 100,
        totalScans: mockScans.length,
        trendsUp: Math.random() > 0.5
      };
    }
  },

  // Analyze a new URL
  async analyzeUrl(url: string): Promise<ScanResult> {
    try {
      const response = await fetchApi<ScanResult>('/api/analyze', {
        method: 'POST',
        body: JSON.stringify({ url })
      });
      return response;
    } catch (error) {
      // Fall back to mock analysis for development
      console.warn('Using mock analysis:', error instanceof Error ? error.message : 'Unknown error');
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 3000));
      
      return generateMockScan(`analysis-${Date.now()}`);
    }
  },

  // Health check
  async healthCheck(): Promise<{ status: string; timestamp: string }> {
    try {
      return await fetchApi<{ status: string; timestamp: string }>('/health');
    } catch (error) {
      return {
        status: 'mock',
        timestamp: new Date().toISOString()
      };
    }
  }
};