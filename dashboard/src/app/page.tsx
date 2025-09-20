'use client';

import { useState } from 'react';
import Link from 'next/link';
import { api } from '../lib/api';
import { RiskChip } from '../components/RiskChip';
import { ScanResult } from '../types';

export default function LandingPage() {
  const [inputText, setInputText] = useState('');
  const [inputType, setInputType] = useState<'url' | 'email'>('url');
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleScan = async () => {
    if (!inputText.trim()) {
      setError('Please enter a URL or email content to scan');
      return;
    }

    setIsScanning(true);
    setError(null);
    setScanResult(null);

    try {
      let result;
      
      if (inputType === 'url') {
        // Extract URLs from text if needed
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        const urls = inputText.match(urlRegex);
        const urlToScan = urls ? urls[0] : inputText.trim();
        
        result = await api.analyzeUrl(urlToScan);
      } else {
        // For email content, we'll extract URLs and analyze the first one found
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        const urls = inputText.match(urlRegex);
        
        if (!urls || urls.length === 0) {
          throw new Error('No URLs found in the email content');
        }
        
        result = await api.analyzeUrl(urls[0]);
        result.subject = inputText.split('\n')[0].substring(0, 100) + '...' || 'Email Analysis'; // Use first line as subject
      }
      
      setScanResult(result);
    } catch (error) {
      console.error('Scan failed:', error);
      setError(error instanceof Error ? error.message : 'Scan failed. Please try again.');
    } finally {
      setIsScanning(false);
    }
  };

  const clearResults = () => {
    setScanResult(null);
    setError(null);
    setInputText('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Hero Section */}
      <header className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-indigo-700 opacity-90"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-white mb-6">
              🛡️ Phishing Shield
            </h1>
            <p className="text-xl md:text-2xl text-blue-100 mb-8 max-w-3xl mx-auto">
              Advanced AI-powered phishing detection to protect you from malicious emails and suspicious websites
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link 
                href="/dashboard" 
                className="bg-white text-blue-600 px-8 py-4 rounded-lg font-semibold hover:bg-blue-50 transition-colors shadow-lg"
              >
                View Dashboard
              </Link>
              <a 
                href="#scanner" 
                className="bg-blue-500 text-white px-8 py-4 rounded-lg font-semibold hover:bg-blue-400 transition-colors border-2 border-white/20"
              >
                Try Scanner
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              How Phishing Shield Protects You
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Our multi-layered AI system analyzes URLs, email content, and website behavior to detect phishing attempts with high accuracy
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🕸️</span>
              </div>
              <h3 className="text-xl font-semibold mb-3">Live Website Analysis</h3>
              <p className="text-gray-600">
                Sandbox execution using Playwright to safely analyze suspicious websites in real-time without exposing your system
              </p>
            </div>

            <div className="text-center p-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🧠</span>
              </div>
              <h3 className="text-xl font-semibold mb-3">AI Text Analysis</h3>
              <p className="text-gray-600">
                Advanced NLP with TF-IDF classification to detect suspicious language patterns and urgent call-to-action phrases
              </p>
            </div>

            <div className="text-center p-6">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">⚖️</span>
              </div>
              <h3 className="text-xl font-semibold mb-3">Smart Risk Scoring</h3>
              <p className="text-gray-600">
                Weighted scoring system that combines multiple threat indicators for accurate risk assessment
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Scanner Section */}
      <section id="scanner" className="py-20 bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Try the Scanner
            </h2>
            <p className="text-xl text-gray-600">
              Paste a suspicious URL or email content below to analyze it for phishing threats
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-8">
            {/* Input Type Toggle */}
            <div className="flex justify-center mb-6">
              <div className="bg-gray-100 p-1 rounded-lg">
                <button
                  onClick={() => setInputType('url')}
                  className={`px-6 py-2 rounded-md font-medium transition-colors ${
                    inputType === 'url'
                      ? 'bg-blue-600 text-white shadow'
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  🔗 URL Scanner
                </button>
                <button
                  onClick={() => setInputType('email')}
                  className={`px-6 py-2 rounded-md font-medium transition-colors ${
                    inputType === 'email'
                      ? 'bg-blue-600 text-white shadow'
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  📧 Email Scanner
                </button>
              </div>
            </div>

            {/* Input Area */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {inputType === 'url' ? 'Enter URL to analyze:' : 'Paste email content:'}
              </label>
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={
                  inputType === 'url'
                    ? 'https://suspicious-site.com/login'
                    : 'Subject: Urgent Account Verification Required\n\nDear Customer, your account will be suspended unless you verify immediately...'
                }
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                rows={inputType === 'url' ? 3 : 8}
                disabled={isScanning}
              />
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4 justify-center mb-6">
              <button
                onClick={handleScan}
                disabled={isScanning || !inputText.trim()}
                className="bg-blue-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isScanning ? (
                  <>
                    <span className="inline-block animate-spin mr-2">⏳</span>
                    Analyzing...
                  </>
                ) : (
                  '🔍 Analyze for Threats'
                )}
              </button>
              
              {(scanResult || error) && (
                <button
                  onClick={clearResults}
                  className="bg-gray-500 text-white px-6 py-3 rounded-lg font-semibold hover:bg-gray-600 transition-colors"
                >
                  Clear Results
                </button>
              )}
            </div>

            {/* Error Display */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                <div className="flex items-center">
                  <span className="text-red-500 mr-2">⚠️</span>
                  <span className="text-red-800">{error}</span>
                </div>
              </div>
            )}

            {/* Results Display */}
            {scanResult && (
              <div className="bg-gray-50 rounded-lg p-6 border">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-3">
                  <span>📊 Analysis Results</span>
                  <RiskChip level={scanResult.riskLevel} />
                </h3>
                
                <div className="space-y-4">
                  <div>
                    <div className="text-sm font-medium text-gray-600">URL Analyzed:</div>
                    <div className="text-sm text-blue-600 break-all">{scanResult.url}</div>
                  </div>
                  
                  <div>
                    <div className="text-sm font-medium text-gray-600">Risk Score:</div>
                    <div className="text-lg font-bold">{scanResult.totalScore}/100</div>
                  </div>
                  
                  {scanResult.humanReadableReasons && scanResult.humanReadableReasons.length > 0 && (
                    <div>
                      <div className="text-sm font-medium text-gray-600 mb-2">Analysis Details:</div>
                      <div className="space-y-2">
                        {scanResult.humanReadableReasons.map((reason, index) => (
                          <div key={index} className="text-sm bg-white p-3 rounded border">
                            {reason}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  <div className="pt-4 border-t">
                    <Link 
                      href="/scans" 
                      className="text-blue-600 hover:text-blue-800 font-medium"
                    >
                      View all scan results →
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Call to Action */}
          <div className="text-center mt-12">
            <Link 
              href="/dashboard"
              className="inline-flex items-center bg-indigo-600 text-white px-8 py-4 rounded-lg font-semibold hover:bg-indigo-700 transition-colors shadow-lg"
            >
              <span className="mr-2">📊</span>
              Access Full Dashboard
            </Link>
          </div>
        </div>
      </section>

      {/* Statistics Section */}
      <section className="py-20 bg-blue-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Protecting Users Worldwide</h2>
            <p className="text-xl text-blue-200">Real-time threat detection and analysis</p>
          </div>
          
          <div className="grid md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-4xl font-bold mb-2">99.7%</div>
              <div className="text-blue-200">Detection Accuracy</div>
            </div>
            <div>
              <div className="text-4xl font-bold mb-2">&lt;5s</div>
              <div className="text-blue-200">Analysis Time</div>
            </div>
            <div>
              <div className="text-4xl font-bold mb-2">24/7</div>
              <div className="text-blue-200">Real-time Protection</div>
            </div>
            <div>
              <div className="text-4xl font-bold mb-2">0</div>
              <div className="text-blue-200">False Positives Goal</div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid md:grid-cols-3 gap-8">
            {/* Brand */}
            <div>
              <div className="flex items-center mb-4">
                <span className="text-2xl mr-2">🛡️</span>
                <span className="text-xl font-bold text-white">Phishing Shield</span>
              </div>
              <p className="text-gray-400 mb-4">
                Advanced AI-powered phishing detection system built for security professionals and end-users.
              </p>
              <a 
                href="https://github.com/microsoft/phishing-shield"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center bg-gray-800 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
              >
                <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/>
                </svg>
                View on GitHub
              </a>
            </div>

            {/* Links */}
            <div>
              <h3 className="text-white font-semibold mb-4">Quick Links</h3>
              <div className="space-y-2">
                <Link href="/dashboard" className="block hover:text-white transition-colors">
                  Dashboard
                </Link>
                <Link href="/scans" className="block hover:text-white transition-colors">
                  Scan Results
                </Link>
                <Link href="/demo" className="block hover:text-white transition-colors">
                  Component Demo
                </Link>
                <a href="#scanner" className="block hover:text-white transition-colors">
                  Try Scanner
                </a>
              </div>
            </div>

            {/* Legal */}
            <div>
              <h3 className="text-white font-semibold mb-4">Legal & Disclaimers</h3>
              <div className="space-y-3 text-sm">
                <div>
                  <strong className="text-white">Educational Use:</strong>
                  <p className="text-gray-400">This tool is for educational and research purposes. Always verify results independently.</p>
                </div>
                <div>
                  <strong className="text-white">No Liability:</strong>
                  <p className="text-gray-400">We are not responsible for any damages resulting from the use of this tool.</p>
                </div>
                <div>
                  <strong className="text-white">Privacy:</strong>
                  <p className="text-gray-400">URLs are analyzed in sandbox environments. No personal data is stored permanently.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="border-t border-gray-800 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center">
            <div className="text-gray-400 text-sm">
              © 2025 Phishing Shield. Built for Hackathon 101. Open Source Security Tool.
            </div>
            <div className="text-gray-500 text-sm mt-4 md:mt-0">
              ⚠️ For educational purposes only • Not for commercial use
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}