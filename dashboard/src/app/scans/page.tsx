'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ScanResult } from '../../types';
import { api } from '../../lib/api';
import { RiskChip } from '../../components/RiskChip';
import { FormattedDate } from '../../components/Timestamp';

export default function ScansPage() {
  const [scans, setScans] = useState<ScanResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'green' | 'yellow' | 'red'>('all');
  const [selectedScan, setSelectedScan] = useState<ScanResult | null>(null);

  useEffect(() => {
    loadScans();
  }, []);

  const loadScans = async () => {
    try {
      setLoading(true);
      const scansData = await api.getRecentScans(100);
      setScans(scansData);
    } catch (error) {
      console.error('Failed to load scans:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredScans = filter === 'all' 
    ? scans 
    : scans.filter(scan => scan.riskLevel === filter);

  const getFilterCount = (level: 'green' | 'yellow' | 'red') => {
    return scans.filter(scan => scan.riskLevel === level).length;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading scan results...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Scan Results</h1>
              <p className="text-gray-600 mt-1">View and analyze all phishing detection results</p>
            </div>
            <div className="flex gap-4">
              <Link 
                href="/"
                className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors"
              >
                ← Back to Home
              </Link>
              <Link 
                href="/dashboard"
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Dashboard
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filter Bar */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">Filter Results</h2>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setFilter('all')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    filter === 'all'
                      ? 'bg-blue-100 text-blue-800 border-2 border-blue-300'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  All Scans ({scans.length})
                </button>
                <button
                  onClick={() => setFilter('green')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    filter === 'green'
                      ? 'bg-green-100 text-green-800 border-2 border-green-300'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Safe ({getFilterCount('green')})
                </button>
                <button
                  onClick={() => setFilter('yellow')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    filter === 'yellow'
                      ? 'bg-yellow-100 text-yellow-800 border-2 border-yellow-300'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Suspicious ({getFilterCount('yellow')})
                </button>
                <button
                  onClick={() => setFilter('red')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    filter === 'red'
                      ? 'bg-red-100 text-red-800 border-2 border-red-300'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Dangerous ({getFilterCount('red')})
                </button>
              </div>
            </div>
            <button
              onClick={loadScans}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
            >
              <span>🔄</span> Refresh
            </button>
          </div>
        </div>

        {/* Results */}
        {filteredScans.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
            <div className="text-6xl mb-4">📊</div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              {filter === 'all' ? 'No scans found' : `No ${filter} scans found`}
            </h3>
            <p className="text-gray-600 mb-6">
              {filter === 'all' 
                ? 'Start by analyzing some URLs from the home page'
                : `Try a different filter to see more results`
              }
            </p>
            <Link 
              href="/"
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Analyze New URL
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredScans.map((scan) => (
              <div key={scan.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Main Info */}
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <RiskChip level={scan.riskLevel} />
                      <span className="text-lg font-semibold text-gray-900">
                        Score: {scan.totalScore}/100
                      </span>
                      <span className="text-sm text-gray-500">
                        <FormattedDate date={scan.timestamp} />
                      </span>
                    </div>
                    
                    <div className="space-y-2">
                      {scan.subject && (
                        <div>
                          <span className="text-sm font-medium text-gray-600">Subject: </span>
                          <span className="text-sm text-gray-900">{scan.subject}</span>
                        </div>
                      )}
                      
                      <div>
                        <span className="text-sm font-medium text-gray-600">URL: </span>
                        <span className="text-sm text-blue-600 break-all">{scan.url}</span>
                      </div>
                      
                      {scan.evidenceBundle?.finalUrl && scan.evidenceBundle.finalUrl !== scan.url && (
                        <div>
                          <span className="text-sm font-medium text-gray-600">Final URL: </span>
                          <span className="text-sm text-orange-600 break-all">{scan.evidenceBundle.finalUrl}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => setSelectedScan(selectedScan?.id === scan.id ? null : scan)}
                      className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors"
                    >
                      {selectedScan?.id === scan.id ? 'Hide Details' : 'View Details'}
                    </button>
                  </div>
                </div>

                {/* Expanded Details */}
                {selectedScan?.id === scan.id && (
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <div className="grid md:grid-cols-2 gap-6">
                      {/* Analysis Reasons */}
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-3">Analysis Reasons</h4>
                        <div className="space-y-2">
                          {scan.humanReadableReasons.map((reason, index) => (
                            <div key={index} className="text-sm bg-gray-50 p-3 rounded-md">
                              {reason}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Technical Details */}
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-3">Technical Details</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Confidence:</span>
                            <span className="font-medium">{(scan.confidence * 100).toFixed(1)}%</span>
                          </div>
                          {scan.performanceMetrics && (
                            <>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Analysis Time:</span>
                                <span className="font-medium">{scan.performanceMetrics.totalTime}ms</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Sandbox Time:</span>
                                <span className="font-medium">{scan.performanceMetrics.sandboxTime}ms</span>
                              </div>
                            </>
                          )}
                          {scan.evidenceBundle?.technicalDetails && (
                            <>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Response Status:</span>
                                <span className="font-medium">{scan.evidenceBundle.technicalDetails.responseStatus}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Form Count:</span>
                                <span className="font-medium">{scan.evidenceBundle.technicalDetails.formCount}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Password Fields:</span>
                                <span className="font-medium">
                                  {scan.evidenceBundle.technicalDetails.hasPasswordFields ? 'Yes' : 'No'}
                                </span>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Screenshot */}
                    {scan.evidenceBundle?.screenshot && (
                      <div className="mt-6">
                        <h4 className="font-semibold text-gray-900 mb-3">Screenshot</h4>
                        <img 
                          src={scan.evidenceBundle.screenshot} 
                          alt="Website screenshot" 
                          className="max-w-full h-auto border border-gray-200 rounded-lg"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}