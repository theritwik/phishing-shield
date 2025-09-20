'use client';

import { useState, useEffect } from 'react';
import { ScanResult, DashboardKPIs, Toast, DrawerData } from '../../types';
import { api } from '../../lib/api';
import { RiskChip } from '../../components/RiskChip';
import { LiveClock, FormattedDate } from '../../components/Timestamp';

// Toast notification component
function ToastNotification({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, toast.duration || 5000);

    return () => clearTimeout(timer);
  }, [toast, onClose]);

  const bgColor = {
    success: 'bg-green-50 border-green-200 text-green-800',
    error: 'bg-red-50 border-red-200 text-red-800',
    warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    info: 'bg-blue-50 border-blue-200 text-blue-800'
  }[toast.type];

  return (
    <div className={`fixed top-4 right-4 p-4 rounded-lg border ${bgColor} shadow-lg z-50 max-w-sm`}>
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <div className="font-medium">{toast.title}</div>
          {toast.message && <div className="text-sm mt-1">{toast.message}</div>}
        </div>
        <button
          onClick={onClose}
          className="ml-2 text-gray-400 hover:text-gray-600"
        >
          ×
        </button>
      </div>
    </div>
  );
}

// KPI Card component
function KPICard({ 
  title, 
  value, 
  subtitle, 
  trend, 
  loading 
}: { 
  title: string; 
  value: string | number; 
  subtitle?: string; 
  trend?: 'up' | 'down'; 
  loading?: boolean; 
}) {
  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
      <h3 className="text-sm font-medium text-gray-600 mb-2">{title}</h3>
      {loading ? (
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-20"></div>
        </div>
      ) : (
        <>
          <div className="text-3xl font-bold text-gray-900 flex items-center">
            {value}
            {trend && (
              <span className={`ml-2 text-sm ${trend === 'up' ? 'text-red-500' : 'text-green-500'}`}>
                {trend === 'up' ? '↑' : '↓'}
              </span>
            )}
          </div>
          {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
        </>
      )}
    </div>
  );
}

// Scan Table component
function ScanTable({ 
  scans, 
  loading, 
  onScanClick 
}: { 
  scans: ScanResult[]; 
  loading: boolean; 
  onScanClick: (scan: ScanResult) => void; 
}) {
  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Recent Scans</h2>
        </div>
        <div className="p-6">
          <div className="animate-pulse space-y-4">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="flex items-center space-x-4">
                <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                <div className="h-4 bg-gray-200 rounded w-1/4"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      <div className="px-6 py-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">Recent Scans</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Subject
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                URL
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Risk Level
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Score
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Time
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {scans.map((scan) => (
              <tr 
                key={scan.id} 
                className="hover:bg-gray-50 cursor-pointer"
                onClick={() => onScanClick(scan)}
              >
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">
                    {(scan.subject || '').length > 50 ? `${(scan.subject || '').substring(0, 50)}...` : scan.subject}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-500 max-w-xs truncate">
                    {scan.url}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <RiskChip level={scan.riskLevel} />
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {scan.totalScore}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  <FormattedDate date={scan.timestamp} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {scans.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          No scans found. Start by analyzing a URL above.
        </div>
      )}
    </div>
  );
}

// Drawer Panel component
function DrawerPanel({ 
  scan, 
  isOpen, 
  onClose 
}: { 
  scan: ScanResult | null; 
  isOpen: boolean; 
  onClose: () => void; 
}) {
  if (!isOpen || !scan) {
    return null;
  }

  const [showFullDOM, setShowFullDOM] = useState(false);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div className="absolute inset-0 bg-black bg-opacity-50" onClick={onClose}></div>
      <div className="absolute right-0 top-0 h-full w-full max-w-2xl bg-white shadow-xl">
        <div className="flex h-full flex-col">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
            <h2 className="text-lg font-semibold text-gray-900">Scan Details</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <span className="text-2xl">×</span>
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Basic Info */}
            <div>
              <h3 className="text-sm font-medium text-gray-900 mb-3">Basic Information</h3>
              <div className="space-y-2 text-sm">
                <div><strong>Subject:</strong> {scan.subject}</div>
                <div><strong>Original URL:</strong> {scan.url}</div>
                <div><strong>Final URL:</strong> {scan.evidenceBundle.finalUrl}</div>
                <div><strong>Risk Level:</strong> <RiskChip level={scan.riskLevel} /></div>
                <div><strong>Total Score:</strong> {scan.totalScore}</div>
                <div><strong>Confidence:</strong> {(scan.confidence * 100).toFixed(1)}%</div>
                <div><strong>Analyzed:</strong> <FormattedDate date={scan.timestamp} /></div>
              </div>
            </div>

            {/* Analysis Reasons */}
            <div>
              <h3 className="text-sm font-medium text-gray-900 mb-3">Analysis Reasons</h3>
              <div className="space-y-2">
                {scan.humanReadableReasons.map((reason, index) => (
                  <div key={index} className="text-sm bg-gray-50 p-3 rounded-md">
                    {reason}
                  </div>
                ))}
              </div>
            </div>

            {/* Redirect Chain */}
            {scan.evidenceBundle.redirectChain.length > 1 && (
              <div>
                <h3 className="text-sm font-medium text-gray-900 mb-3">Redirect Chain</h3>
                <div className="space-y-2">
                  {scan.evidenceBundle.redirectChain.map((url, index) => (
                    <div key={index} className="text-sm flex items-center">
                      <span className="text-gray-500 w-8">{index + 1}.</span>
                      <span className="font-mono text-blue-600 break-all">{url}</span>
                      {index < scan.evidenceBundle.redirectChain.length - 1 && (
                        <span className="text-gray-400 ml-2">→</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* DOM Snippet */}
            <div>
              <h3 className="text-sm font-medium text-gray-900 mb-3">DOM Snippet</h3>
              <div className="relative">
                <pre className={`text-xs font-mono bg-gray-900 text-green-400 p-4 rounded-md overflow-x-auto ${!showFullDOM ? 'max-h-40' : ''} overflow-y-auto`}>
                  {showFullDOM 
                    ? scan.evidenceBundle.domSnippet 
                    : scan.evidenceBundle.domSnippet.substring(0, 200) + (scan.evidenceBundle.domSnippet.length > 200 ? '...' : '')
                  }
                </pre>
                {scan.evidenceBundle.domSnippet.length > 200 && (
                  <button
                    onClick={() => setShowFullDOM(!showFullDOM)}
                    className="mt-2 text-sm text-blue-600 hover:text-blue-800"
                  >
                    {showFullDOM ? 'Show Less' : 'Show Full DOM'}
                  </button>
                )}
              </div>
            </div>

            {/* Screenshot */}
            {scan.evidenceBundle.screenshot && (
              <div>
                <h3 className="text-sm font-medium text-gray-900 mb-3">Screenshot</h3>
                <img 
                  src={scan.evidenceBundle.screenshot} 
                  alt="Page screenshot" 
                  className="max-w-full h-auto border border-gray-200 rounded-md"
                />
              </div>
            )}

            {/* Technical Details */}
            <div>
              <h3 className="text-sm font-medium text-gray-900 mb-3">Technical Details</h3>
              <div className="space-y-2 text-sm">
                <div><strong>Response Status:</strong> {scan.evidenceBundle.technicalDetails.responseStatus}</div>
                <div><strong>Load Time:</strong> {scan.evidenceBundle.technicalDetails.loadTime}ms</div>
                <div><strong>Has Password Fields:</strong> {scan.evidenceBundle.technicalDetails.hasPasswordFields ? 'Yes' : 'No'}</div>
                <div><strong>Form Count:</strong> {scan.evidenceBundle.technicalDetails.formCount}</div>
                {scan.evidenceBundle.technicalDetails.jsErrors.length > 0 && (
                  <div>
                    <strong>JavaScript Errors:</strong>
                    <div className="mt-1 space-y-1">
                      {scan.evidenceBundle.technicalDetails.jsErrors.map((error, index) => (
                        <div key={index} className="text-red-600 font-mono text-xs bg-red-50 p-2 rounded">
                          {error}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Performance Metrics */}
            <div>
              <h3 className="text-sm font-medium text-gray-900 mb-3">Performance Metrics</h3>
              <div className="space-y-2 text-sm">
                <div><strong>Sandbox Time:</strong> {scan.performanceMetrics.sandboxTime}ms</div>
                <div><strong>Analysis Time:</strong> {scan.performanceMetrics.analysisTime}ms</div>
                <div><strong>Total Time:</strong> {scan.performanceMetrics.totalTime}ms</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// URL Analysis Form
function UrlAnalysisForm({ 
  onAnalysis 
}: { 
  onAnalysis: (result: ScanResult) => void; 
}) {
  const [url, setUrl] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setIsAnalyzing(true);
    try {
      const result = await api.analyzeUrl(url.trim());
      onAnalysis(result);
      setUrl('');
    } catch (error) {
      console.error('Analysis failed:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Analyze New URL</h2>
      <div className="flex gap-4">
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Enter URL to analyze (e.g., https://example.com)"
          className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          disabled={isAnalyzing}
          required
        />
        <button
          type="submit"
          disabled={isAnalyzing || !url.trim()}
          className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isAnalyzing ? 'Analyzing...' : 'Analyze'}
        </button>
      </div>
    </form>
  );
}

// Main Dashboard Component
export default function Dashboard() {
  const [scans, setScans] = useState<ScanResult[]>([]);
  const [kpis, setKpis] = useState<DashboardKPIs | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedScan, setSelectedScan] = useState<ScanResult | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = (toast: Omit<Toast, 'id'>) => {
    const id = Date.now().toString();
    setToasts(prev => [...prev, { ...toast, id }]);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  };

  const handleScanClick = (scan: ScanResult) => {
    setSelectedScan(scan);
    setDrawerOpen(true);
  };

  const handleNewAnalysis = (result: ScanResult) => {
    setScans(prev => [result, ...prev.slice(0, 49)]); // Keep max 50 scans
    showToast({
      type: 'success',
      title: 'Analysis Complete',
      message: `URL analyzed with ${result.riskLevel} risk level`
    });
    
    // Update KPIs
    loadKpis();
  };

  const loadKpis = async () => {
    try {
      const kpisData = await api.getKPIs();
      setKpis(kpisData);
    } catch (error) {
      console.error('Failed to load KPIs:', error);
      showToast({
        type: 'error',
        title: 'Failed to load KPIs',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  const loadScans = async () => {
    try {
      const scansData = await api.getRecentScans(50);
      setScans(scansData);
    } catch (error) {
      console.error('Failed to load scans:', error);
      showToast({
        type: 'error',
        title: 'Failed to load scans',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([loadKpis(), loadScans()]);
      setLoading(false);
    };

    loadData();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <h1 className="text-3xl font-bold text-gray-900">Phishing Detection Dashboard</h1>
            <div className="text-sm text-gray-500">
              Last updated: <LiveClock />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <KPICard
            title="Scans Today"
            value={kpis?.scansToday ?? 0}
            subtitle="URLs analyzed"
            loading={loading}
          />
          <KPICard
            title="Red Flags"
            value={kpis?.redFlags ?? 0}
            subtitle="High-risk detections"
            trend={kpis?.trendsUp ? 'up' : 'down'}
            loading={loading}
          />
          <KPICard
            title="Avg Score"
            value={kpis?.avgScore ?? 0}
            subtitle="Risk assessment"
            loading={loading}
          />
        </div>

        {/* URL Analysis Form */}
        <UrlAnalysisForm onAnalysis={handleNewAnalysis} />

        {/* Scan Results Table */}
        <ScanTable
          scans={scans}
          loading={loading}
          onScanClick={handleScanClick}
        />
      </main>

      {/* Drawer Panel */}
      <DrawerPanel
        scan={selectedScan}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />

      {/* Toast Notifications */}
      {toasts.map((toast) => (
        <ToastNotification
          key={toast.id}
          toast={toast}
          onClose={() => removeToast(toast.id)}
        />
      ))}
    </div>
  );
}