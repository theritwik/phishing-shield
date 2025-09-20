// Example Usage of Unified Phishing Detection System
// This file demonstrates how to use all components together

import { PhishingAnalysis } from '../src/modules/phishing-scorer/unified-analyzer.js';

/**
 * Example 1: Basic URL analysis with default settings
 */
async function basicAnalysisExample() {
  console.log('🔍 Basic Analysis Example');
  
  const analyzer = PhishingAnalysis.createDefault();
  
  try {
    // Analyze a suspicious URL
    const result = await analyzer.analyzeUrl('https://payp4l-security.example.com/login');
    
    console.log(`📊 Risk Level: ${result.riskLevel.toUpperCase()}`);
    console.log(`📈 Score: ${result.totalScore}/100`);
    console.log(`🎯 Confidence: ${(result.confidence * 100).toFixed(1)}%`);
    
    console.log('\n📝 Key Findings:');
    result.humanReadableReasons.forEach((reason, index) => {
      console.log(`  ${index + 1}. ${reason}`);
    });
    
    console.log('\n⚡ Performance:');
    console.log(`  Sandbox: ${result.performanceMetrics.sandboxTime}ms`);
    console.log(`  Analysis: ${result.performanceMetrics.analysisTime}ms`);
    console.log(`  Total: ${result.performanceMetrics.totalTime}ms`);
    
  } catch (error) {
    console.error('❌ Analysis failed:', error);
  } finally {
    await analyzer.cleanup();
  }
}

/**
 * Example 2: Batch analysis with custom weights
 */
async function batchAnalysisExample() {
  console.log('\n🔍 Batch Analysis Example');
  
  const customWeights = {
    ipHost: 30,        // Increased from 25
    punycode: 25,      // Increased from 20
    brandMismatch: 25  // Increased from 20
  };
  
  const analyzer = PhishingAnalysis.createWithWeights(customWeights);
  
  const testUrls = [
    'https://google.com',
    'https://paypal-security.suspicious.com',
    'http://192.168.1.100/login',
    'https://xn--80ak6aa92e.com',  // Punycode
    'https://bit.ly/suspicious'
  ];
  
  try {
    const results = await analyzer.analyzeUrls(testUrls, { maxConcurrent: 2 });
    
    console.log(`📋 Analyzed ${results.length} URLs:`);
    results.forEach((result, index) => {
      console.log(`\n  ${index + 1}. ${result.originalUrl}`);
      console.log(`     Risk: ${result.riskLevel} (${result.totalScore} points)`);
      console.log(`     Top concern: ${result.humanReadableReasons[0] || 'None detected'}`);
    });
    
  } catch (error) {
    console.error('❌ Batch analysis failed:', error);
  } finally {
    await analyzer.cleanup();
  }
}

/**
 * Example 3: Quick analysis for real-time scenarios
 */
async function quickAnalysisExample() {
  console.log('\n🔍 Quick Analysis Example (No Sandbox)');
  
  const analyzer = PhishingAnalysis.createDefault();
  
  const testUrl = 'https://amazom-security.phishing.example.com';
  
  try {
    const result = await analyzer.quickAnalyze(testUrl);
    
    console.log(`⚡ Quick Assessment: ${result.riskLevel.toUpperCase()}`);
    console.log(`📊 Score: ${result.score}`);
    console.log(`🎯 Confidence: ${(result.confidence * 100).toFixed(1)}%`);
    console.log(`📝 Key concerns:`);
    result.reasons.forEach((reason, index) => {
      console.log(`   ${index + 1}. ${reason}`);
    });
    
  } catch (error) {
    console.error('❌ Quick analysis failed:', error);
  } finally {
    await analyzer.cleanup();
  }
}

/**
 * Example 4: Health check and configuration
 */
async function healthCheckExample() {
  console.log('\n🔍 System Health Check');
  
  const analyzer = PhishingAnalysis.createDefault();
  
  try {
    // Check system health
    const health = await analyzer.healthCheck();
    console.log('🏥 System Health:');
    console.log(`  Sandbox: ${health.sandbox ? '✅' : '❌'}`);
    console.log(`  Analyzers: ${health.analyzers ? '✅' : '❌'}`);
    console.log(`  Overall: ${health.overall ? '✅' : '❌'}`);
    
    // Show current configuration
    const config = analyzer.getScoringConfig();
    console.log('\n⚙️ Scoring Configuration:');
    console.log(`  IP Host: +${config.weights.ipHost}`);
    console.log(`  Punycode: +${config.weights.punycode}`);
    console.log(`  URL Shortener: +${config.weights.shortener}`);
    console.log(`  Password Field: +${config.weights.passwordField}`);
    console.log(`  Brand Mismatch: +${config.weights.brandMismatch}`);
    
  } catch (error) {
    console.error('❌ Health check failed:', error);
  } finally {
    await analyzer.cleanup();
  }
}

/**
 * Example 5: Detailed evidence inspection
 */
async function evidenceInspectionExample() {
  console.log('\n🔍 Evidence Inspection Example');
  
  const analyzer = PhishingAnalysis.createDefault();
  
  try {
    const result = await analyzer.analyzeUrl('https://suspicious-banking.example.com');
    
    console.log('🔬 Evidence Bundle:');
    console.log(`  Final URL: ${result.evidenceBundle.finalUrl}`);
    console.log(`  Redirect chain: ${result.evidenceBundle.redirectChain.length} steps`);
    console.log(`  DOM snippet: ${result.evidenceBundle.domSnippetLength} characters`);
    console.log(`  Screenshot: ${result.evidenceBundle.screenshotSize} bytes`);
    
    console.log('\n📋 Technical Details:');
    const tech = result.evidenceBundle.technicalDetails;
    console.log(`  Response status: ${tech.responseStatus}`);
    console.log(`  Load time: ${tech.loadTime}ms`);
    console.log(`  Has password fields: ${tech.hasPasswordFields}`);
    console.log(`  Form count: ${tech.formCount}`);
    console.log(`  JS errors: ${tech.jsErrors.length}`);
    
    console.log('\n🎯 Feature Breakdown:');
    result.featureScores.forEach(feature => {
      if (feature.points > 0) {
        console.log(`  ${feature.feature}: +${feature.points} (${feature.reason})`);
      }
    });
    
  } catch (error) {
    console.error('❌ Evidence inspection failed:', error);
  } finally {
    await analyzer.cleanup();
  }
}

/**
 * Main execution function
 */
async function main() {
  console.log('🛡️ Phishing Detection System - Example Usage\n');
  
  try {
    await basicAnalysisExample();
    await batchAnalysisExample();
    await quickAnalysisExample();
    await healthCheckExample();
    await evidenceInspectionExample();
    
    console.log('\n✅ All examples completed successfully!');
    
  } catch (error) {
    console.error('❌ Example execution failed:', error);
  }
}

// Export for use as module
export {
  basicAnalysisExample,
  batchAnalysisExample,
  quickAnalysisExample,
  healthCheckExample,
  evidenceInspectionExample
};

// Run examples if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

/**
 * Usage Tips:
 * 
 * 1. Basic Usage:
 *    const analyzer = PhishingAnalysis.createDefault();
 *    const result = await analyzer.analyzeUrl('https://suspicious.com');
 * 
 * 2. Custom Weights:
 *    const analyzer = PhishingAnalysis.createWithWeights({
 *      ipHost: 30,
 *      brandMismatch: 25
 *    });
 * 
 * 3. Quick Analysis:
 *    const quick = await analyzer.quickAnalyze('https://test.com');
 * 
 * 4. Batch Processing:
 *    const results = await analyzer.analyzeUrls(urls, { maxConcurrent: 3 });
 * 
 * 5. Health Monitoring:
 *    const health = await analyzer.healthCheck();
 * 
 * 6. Cleanup:
 *    await analyzer.cleanup(); // Always call when done
 * 
 * Risk Levels:
 * - GREEN: Score 0-19 (Low risk)
 * - YELLOW: Score 20-39 (Medium risk) 
 * - RED: Score 40+ (High risk)
 * 
 * Feature Weights:
 * - IP Host: +25 points
 * - Punycode: +20 points
 * - URL Shortener: +10 points
 * - Multiple Redirects: +10 points
 * - Non-HTTPS: +10 points
 * - Password Field: +20 points
 * - Credential Keywords: +10 points
 * - Brand Mismatch: +20 points
 * - Urgency Indicators: +10 points
 * - Spelling Anomalies: +5 points
 */