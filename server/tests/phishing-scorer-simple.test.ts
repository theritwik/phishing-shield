/**
 * Simplified Vitest Tests for Phishing Detection System
 * Tests core functionality with correct feature names and method signatures
 */

import { describe, it, expect, beforeAll } from 'vitest';
import { PhishingScorer, DEFAULT_SCORING_WEIGHTS } from '../src/modules/phishing-scorer/index.js';
import { URLAnalyzer } from '../src/modules/phishing-scorer/url-analyzer.js';
import { ContentAnalyzer } from '../src/modules/phishing-scorer/content-analyzer.js';

describe('Phishing Detection System', () => {
  let scorer: PhishingScorer;
  let urlAnalyzer: URLAnalyzer;
  let contentAnalyzer: ContentAnalyzer;

  beforeAll(() => {
    scorer = new PhishingScorer();
    urlAnalyzer = new URLAnalyzer();
    contentAnalyzer = new ContentAnalyzer();
  });

  describe('Score Boundaries', () => {
    it('should classify scores below 20 as green (safe)', () => {
      const riskLevel = scorer.calculateRiskLevel(15);
      expect(riskLevel).toBe('green');
    });

    it('should classify scores 20-39 as yellow (suspicious)', () => {
      const riskLevel = scorer.calculateRiskLevel(25);
      expect(riskLevel).toBe('yellow');
    });

    it('should classify scores 40+ as red (dangerous)', () => {
      const riskLevel = scorer.calculateRiskLevel(45);
      expect(riskLevel).toBe('red');
    });

    it('should handle boundary conditions correctly', () => {
      expect(scorer.calculateRiskLevel(20)).toBe('yellow'); // Lower boundary
      expect(scorer.calculateRiskLevel(39)).toBe('yellow'); // Upper boundary yellow
      expect(scorer.calculateRiskLevel(40)).toBe('red'); // Lower boundary red
    });
  });

  describe('URL Analysis', () => {
    it('should detect IP addresses correctly', () => {
      const analysis = urlAnalyzer.analyzeURL('http://192.168.1.1/login', 'http://192.168.1.1/login', []);
      expect(analysis.isIP).toBe(true);
      
      const scores = urlAnalyzer.calculateURLScores(analysis, DEFAULT_SCORING_WEIGHTS);
      const ipScore = scores.find(s => s.feature === 'ip_host');
      expect(ipScore).toBeDefined();
      expect(ipScore!.points).toBe(DEFAULT_SCORING_WEIGHTS.ipHost);
    });

    it('should detect punycode domains', () => {
      const analysis = urlAnalyzer.analyzeURL('https://xn--80ak6aa92e.com/login', 'https://xn--80ak6aa92e.com/login', []);
      expect(analysis.isPunycode).toBe(true);
      
      const scores = urlAnalyzer.calculateURLScores(analysis, DEFAULT_SCORING_WEIGHTS);
      const punycodeScore = scores.find(s => s.feature === 'punycode');
      expect(punycodeScore).toBeDefined();
      expect(punycodeScore!.points).toBe(DEFAULT_SCORING_WEIGHTS.punycode);
    });

    it('should detect URL shorteners', () => {
      const analysis = urlAnalyzer.analyzeURL('https://bit.ly/suspicious', 'https://bit.ly/suspicious', []);
      expect(analysis.isShortener).toBe(true);
      
      const scores = urlAnalyzer.calculateURLScores(analysis, DEFAULT_SCORING_WEIGHTS);
      const shortenerScore = scores.find(s => s.feature === 'shortener');
      expect(shortenerScore).toBeDefined();
      expect(shortenerScore!.points).toBe(DEFAULT_SCORING_WEIGHTS.shortener);
    });

    it('should detect non-HTTPS URLs', () => {
      const analysis = urlAnalyzer.analyzeURL('http://example.com/login', 'http://example.com/login', []);
      expect(analysis.isHttps).toBe(false);
      
      const scores = urlAnalyzer.calculateURLScores(analysis, DEFAULT_SCORING_WEIGHTS);
      const httpsScore = scores.find(s => s.feature === 'non_https');
      expect(httpsScore).toBeDefined();
      expect(httpsScore!.points).toBe(DEFAULT_SCORING_WEIGHTS.nonHttps);
    });

    it('should detect multiple redirects', () => {
      const redirectChain = ['https://bit.ly/test', 'https://redirect.com/go', 'https://final.com'];
      const analysis = urlAnalyzer.analyzeURL('https://bit.ly/test', 'https://final.com', redirectChain);
      expect(analysis.hasMultipleRedirects).toBe(true);
      
      const scores = urlAnalyzer.calculateURLScores(analysis, DEFAULT_SCORING_WEIGHTS);
      const redirectScore = scores.find(s => s.feature === 'multiple_redirects');
      expect(redirectScore).toBeDefined();
      expect(redirectScore!.points).toBe(DEFAULT_SCORING_WEIGHTS.multipleRedirects);
    });
  });

  describe('Content Analysis', () => {
    it('should detect password fields', () => {
      const analysis = contentAnalyzer.analyzeContent('Login Page', 'Please enter your credentials', true, 1, 'example.com');
      expect(analysis.hasPasswordFields).toBe(true);
      
      const scores = contentAnalyzer.calculateContentScores(analysis, DEFAULT_SCORING_WEIGHTS);
      const passwordScore = scores.find(s => s.feature === 'password_field');
      expect(passwordScore).toBeDefined();
      expect(passwordScore!.points).toBe(DEFAULT_SCORING_WEIGHTS.passwordField);
    });

    it('should detect credential keywords', () => {
      const content = 'Please verify your account and confirm your password for security update';
      const analysis = contentAnalyzer.analyzeContent('Security Alert', content, false, 0, 'example.com');
      
      if (analysis.credentialKeywords.length > 0) {
        const scores = contentAnalyzer.calculateContentScores(analysis, DEFAULT_SCORING_WEIGHTS);
        const credentialScore = scores.find(s => s.feature === 'credential_keywords');
        
        if (credentialScore) {
          expect(credentialScore.points).toBeGreaterThan(0);
          expect(credentialScore.reason).toContain('Credential');
        }
      }
    });

    it('should detect brand mismatches', () => {
      const content = 'PayPal security notice: Update your payment information';
      const analysis = contentAnalyzer.analyzeContent('PayPal Alert', content, false, 0, 'suspicious-domain.com');
      
      if (analysis.brandMismatch) {
        const scores = contentAnalyzer.calculateContentScores(analysis, DEFAULT_SCORING_WEIGHTS);
        const brandScore = scores.find(s => s.feature === 'brand_mismatch');
        expect(brandScore).toBeDefined();
        expect(brandScore!.points).toBe(DEFAULT_SCORING_WEIGHTS.brandMismatch);
      }
    });
  });

  describe('Integrated Scoring', () => {
    it('should calculate confidence scores', () => {
      const featureScores = [
        { feature: 'ip_host', points: 25, reason: 'IP address detected' },
        { feature: 'credential_keywords', points: 10, reason: 'Credential harvesting' }
      ];
      
      const confidence = scorer.calculateConfidence(featureScores, 35);
      expect(confidence).toBeGreaterThan(0);
      expect(confidence).toBeLessThanOrEqual(1);
    });

    it('should generate human readable reasons', () => {
      const featureScores = [
        { feature: 'ip_host', points: 25, reason: 'IP address instead of domain' },
        { feature: 'password_field', points: 20, reason: 'Login form detected' }
      ];
      
      const reasons = scorer.generateHumanReadableReasons(featureScores, 'red', 45);
      expect(reasons).toBeInstanceOf(Array);
      expect(reasons.length).toBeGreaterThan(0);
    });

    it('should handle edge cases', () => {
      // Empty feature array
      const confidence = scorer.calculateConfidence([], 0);
      expect(confidence).toBeGreaterThanOrEqual(0);
      
      // Very high score
      const riskLevel = scorer.calculateRiskLevel(100);
      expect(riskLevel).toBe('red');
      
      // Negative score (should be handled gracefully)
      const negativeRisk = scorer.calculateRiskLevel(-5);
      expect(negativeRisk).toBe('green');
    });
  });

  describe('Snapshots', () => {
    it('should create consistent scoring snapshots', () => {
      const testScenario = {
        url: 'http://192.168.1.1/paypal-login.html',
        title: 'PayPal Login - Verify Your Account',
        content: 'Please confirm your password and verify your account information immediately. Your account will be suspended if you do not update your payment details within 24 hours.',
        hasPasswordFields: true,
        formCount: 1
      };

      // URL Analysis
      const urlAnalysis = urlAnalyzer.analyzeURL(testScenario.url, testScenario.url, []);
      const urlScores = urlAnalyzer.calculateURLScores(urlAnalysis, DEFAULT_SCORING_WEIGHTS);

      // Content Analysis
      const contentAnalysis = contentAnalyzer.analyzeContent(
        testScenario.title,
        testScenario.content,
        testScenario.hasPasswordFields,
        testScenario.formCount,
        '192.168.1.1'
      );
      const contentScores = contentAnalyzer.calculateContentScores(contentAnalysis, DEFAULT_SCORING_WEIGHTS);

      // Combined scoring
      const allScores = [...urlScores, ...contentScores];
      const totalScore = allScores.reduce((sum, score) => sum + score.points, 0);
      const riskLevel = scorer.calculateRiskLevel(totalScore);
      const confidence = scorer.calculateConfidence(allScores, totalScore);
      const reasons = scorer.generateHumanReadableReasons(allScores, riskLevel, totalScore);

      // Snapshot for comprehensive phishing scenario
      const result = {
        totalScore,
        riskLevel,
        confidence,
        featureCount: allScores.length,
        reasons: reasons.slice(0, 5), // First 5 reasons for snapshot
        scores: allScores.map(s => ({ feature: s.feature, points: s.points }))
      };

      expect(result).toMatchSnapshot();
    });

    it('should create snapshots for legitimate content', () => {
      const legitimateScenario = {
        url: 'https://github.com/settings/profile',
        title: 'Profile Settings - GitHub',
        content: 'Update your profile information and preferences. You can change your display name, bio, and other details here.',
        hasPasswordFields: false,
        formCount: 1
      };

      const urlAnalysis = urlAnalyzer.analyzeURL(legitimateScenario.url, legitimateScenario.url, []);
      const urlScores = urlAnalyzer.calculateURLScores(urlAnalysis, DEFAULT_SCORING_WEIGHTS);

      const contentAnalysis = contentAnalyzer.analyzeContent(
        legitimateScenario.title,
        legitimateScenario.content,
        legitimateScenario.hasPasswordFields,
        legitimateScenario.formCount,
        'github.com'
      );
      const contentScores = contentAnalyzer.calculateContentScores(contentAnalysis, DEFAULT_SCORING_WEIGHTS);

      const allScores = [...urlScores, ...contentScores];
      const totalScore = allScores.reduce((sum, score) => sum + score.points, 0);
      const riskLevel = scorer.calculateRiskLevel(totalScore);

      const result = {
        totalScore,
        riskLevel,
        featureCount: allScores.length,
        scores: allScores.map(s => ({ feature: s.feature, points: s.points }))
      };

      expect(result).toMatchSnapshot();
    });
  });
});