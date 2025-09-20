import { describe, it, expect, beforeEach } from 'vitest';
import { PhishingTextClassifier } from '../src/modules/text-classifier/index.js';
import { TFIDFAnalyzer } from '../src/modules/text-classifier/tfidf.js';
import { SpellChecker } from '../src/modules/text-classifier/spell-check.js';
import { PHISHING_LEXICON } from '../src/modules/text-classifier/lexicons.js';

describe('Phishing Text Classifier', () => {
  let classifier: PhishingTextClassifier;

  beforeEach(() => {
    classifier = new PhishingTextClassifier();
  });

  describe('Phishing Detection', () => {
    it('should detect high-risk phishing email with urgency and credentials', () => {
      const subject = 'URGENT: Your PayPal account will be suspended!';
      const body = `
        Dear Customer,
        
        Your PayPal account has been compromised due to suspicious activity.
        You must verify your account immediately to prevent suspension.
        
        Click here to confirm your identity: http://paypaI-security.tk/verify
        
        Please provide:
        - Username and password
        - Social security number
        - Credit card information
        
        Act now - your account will be closed within 24 hours!
      `;

      const result = classifier.analyzeText(subject, body);
      
      expect(result.riskLevel).toBe('critical');
      expect(result.overallScore).toBeGreaterThan(0.7);
      expect(result.features.urgencyScore).toBeGreaterThan(0.6);
      expect(result.features.credentialHarvestScore).toBeGreaterThan(0.6);
      expect(result.features.brandSpoofTerms).toContain('paypal');
      expect(result.features.suspiciousPatterns).toContain('suspicious_url');
      expect(result.explanation.length).toBeGreaterThan(3);
    });

    it('should detect medium-risk phishing with social engineering', () => {
      const subject = 'Congratulations! You have won $1,000,000!';
      const body = `
        Dear Lucky Winner,
        
        You have been selected to receive a cash prize of one million dollars.
        This is a limited time offer and you must claim your prize today.
        
        To collect your winnings, please provide your bank account details
        and send a processing fee of $500.
        
        Contact us immediately to claim your reward!
      `;

      const result = classifier.analyzeText(subject, body);
      
      expect(['medium', 'high']).toContain(result.riskLevel);
      expect(result.features.socialEngineeringScore).toBeGreaterThan(0.4);
      expect(result.features.urgencyScore).toBeGreaterThan(0.3);
      expect(result.features.financialTermScore).toBeGreaterThan(0.2);
    });

    it('should identify low risk for legitimate email', () => {
      const subject = 'Your Monthly Account Statement';
      const body = `
        Dear Valued Customer,
        
        Your monthly account statement for September 2025 is now available
        for review in your online account dashboard.
        
        To view your statement, please log into your account at your
        convenience using your regular credentials.
        
        Thank you for being a loyal customer.
        
        Best regards,
        Customer Service Team
      `;

      const result = classifier.analyzeText(subject, body);
      
      expect(result.riskLevel).toBe('low');
      expect(result.overallScore).toBeLessThan(0.3);
      expect(result.features.urgencyScore).toBeLessThan(0.3);
      expect(result.features.scareScore).toBeLessThan(0.2);
    });

    it('should detect brand spoofing with character substitution', () => {
      const subject = 'Amaz0n Account Alert';
      const body = `
        Your Amaz0n account security has been compromised.
        Please update your password immediately at: http://am4zon-security.com
      `;

      const result = classifier.analyzeText(subject, body);
      
      expect(['medium', 'high', 'critical']).toContain(result.riskLevel);
      expect(result.features.spellingAnomalyScore).toBeGreaterThan(0.3);
      expect(result.features.suspiciousPatterns).toContain('suspicious_url');
    });

    it('should handle empty or minimal input gracefully', () => {
      const result1 = classifier.analyzeText('', '');
      expect(result1.riskLevel).toBe('low');
      expect(result1.overallScore).toBe(0);

      const result2 = classifier.analyzeText('Hi', 'Thanks');
      expect(result2.riskLevel).toBe('low');
      expect(result2.overallScore).toBeLessThan(0.2);
    });

    it('should detect excessive capitalization patterns', () => {
      const subject = 'URGENT!!! ACT NOW!!! LIMITED TIME!!!';
      const body = 'YOUR ACCOUNT WILL BE CLOSED FOREVER!!!';

      const result = classifier.analyzeText(subject, body);
      
      expect(result.features.suspiciousPatterns).toContain('excessive_caps_subject');
      expect(result.features.suspiciousPatterns).toContain('excessive_punctuation');
      expect(result.features.textMetrics.capsRatio).toBeGreaterThan(0.5);
    });
  });

  describe('TF-IDF Analyzer', () => {
    let analyzer: TFIDFAnalyzer;

    beforeEach(() => {
      analyzer = new TFIDFAnalyzer();
    });

    it('should preprocess text correctly', () => {
      const text = 'Hello, World! This is a TEST... 123 @@@ xyz';
      const tokens = analyzer.preprocessText(text);
      
      expect(tokens).toContain('hello');
      expect(tokens).toContain('world');
      expect(tokens).toContain('test');
      expect(tokens).not.toContain('123');
      expect(tokens).not.toContain('@@@');
    });

    it('should extract text features', () => {
      const text = 'This is a sample text with CAPS and numbers123 and symbols!!!';
      const features = analyzer.extractFeatures(text);
      
      expect(features.totalTokens).toBeGreaterThan(5);
      expect(features.uniqueTerms).toBeGreaterThan(5);
      expect(features.capsRatio).toBeGreaterThan(0);
      expect(features.numberRatio).toBeGreaterThan(0);
      expect(features.specialCharRatio).toBeGreaterThan(0);
    });

    it('should calculate TF-IDF scores', () => {
      const text = 'urgent action required verify account immediately';
      const scores = analyzer.calculateTFIDF(text, 5);
      
      expect(scores).toHaveLength(5);
      if (scores.length >= 2) {
        expect(scores[0]!.tfidf).toBeGreaterThanOrEqual(scores[1]!.tfidf);
      }
      
      scores.forEach(score => {
        expect(score.tf).toBeGreaterThan(0);
        expect(score.idf).toBeGreaterThan(0);
        expect(score.tfidf).toBeGreaterThan(0);
      });
    });

    it('should calculate category scores for lexicons', () => {
      const urgentText = 'urgent immediate action required now expires today';
      const normalText = 'thank you for your message have a nice day';
      
      const urgentScore = analyzer.getCategoryScore(urgentText, PHISHING_LEXICON.urgencyTerms);
      const normalScore = analyzer.getCategoryScore(normalText, PHISHING_LEXICON.urgencyTerms);
      
      expect(urgentScore).toBeGreaterThan(normalScore);
      expect(urgentScore).toBeGreaterThan(0.5);
      expect(normalScore).toBeLessThan(0.2);
    });

    it('should calculate text similarity', () => {
      const text1 = 'urgent account verification required immediately';
      const text2 = 'immediate account verification urgent required';
      const text3 = 'thank you for your subscription renewal';
      
      const similarity12 = analyzer.calculateSimilarity(text1, text2);
      const similarity13 = analyzer.calculateSimilarity(text1, text3);
      
      expect(similarity12).toBeGreaterThan(similarity13);
      expect(similarity12).toBeGreaterThan(0.7);
    });
  });

  describe('Spell Checker', () => {
    let spellChecker: SpellChecker;

    beforeEach(() => {
      spellChecker = new SpellChecker();
    });

    it('should identify correct words', () => {
      expect(spellChecker.isWordCorrect('hello')).toBe(true);
      expect(spellChecker.isWordCorrect('paypal')).toBe(true);
      expect(spellChecker.isWordCorrect('account')).toBe(true);
      expect(spellChecker.isWordCorrect('security')).toBe(true);
    });

    it('should identify misspelled words', () => {
      expect(spellChecker.isWordCorrect('helllo')).toBe(false);
      expect(spellChecker.isWordCorrect('accont')).toBe(false);
      expect(spellChecker.isWordCorrect('securty')).toBe(false);
    });

    it('should provide spelling suggestions', () => {
      const suggestions = spellChecker.getSuggestions('accont');
      expect(suggestions).toContain('account');
      
      const suggestions2 = spellChecker.getSuggestions('payapl');
      expect(suggestions2).toContain('paypal');
    });

    it('should detect character substitutions', () => {
      const substitutions = spellChecker.detectSubstitutions('p4yp4l');
      expect(substitutions.length).toBeGreaterThan(0);
      expect(substitutions[0]?.original).toBe('paypal');
    });

    it('should detect homograph attacks', () => {
      const homographs = spellChecker.detectHomographs('аmazon'); // Cyrillic 'а'
      expect(homographs).toContain('аmazon');
    });

    it('should analyze text for spelling anomalies', () => {
      const text = 'Your P4yP4l accont has been comprimised. Plese verfiy immediatly.';
      const analysis = spellChecker.analyzeText(text);
      
      expect(analysis.totalWords).toBeGreaterThan(8);
      expect(analysis.misspelledWords).toBeGreaterThan(4);
      expect(analysis.anomalyScore).toBeGreaterThan(0.4);
      expect(analysis.suspiciousWords.length).toBeGreaterThan(2);
    });

    it('should handle valid emails and URLs', () => {
      expect(spellChecker.isWordCorrect('user@example.com')).toBe(true);
      expect(spellChecker.isWordCorrect('https://example.com')).toBe(true);
      expect(spellChecker.isWordCorrect('123.45')).toBe(true);
    });
  });

  describe('Lexicon Coverage', () => {
    it('should have comprehensive urgency terms', () => {
      expect(PHISHING_LEXICON.urgencyTerms).toContain('urgent');
      expect(PHISHING_LEXICON.urgencyTerms).toContain('immediately');
      expect(PHISHING_LEXICON.urgencyTerms).toContain('expires');
      expect(PHISHING_LEXICON.urgencyTerms).toContain('deadline');
      expect(PHISHING_LEXICON.urgencyTerms.length).toBeGreaterThan(20);
    });

    it('should have comprehensive scare terms', () => {
      expect(PHISHING_LEXICON.scareTerms).toContain('suspended');
      expect(PHISHING_LEXICON.scareTerms).toContain('terminated');
      expect(PHISHING_LEXICON.scareTerms).toContain('compromised');
      expect(PHISHING_LEXICON.scareTerms).toContain('fraud');
      expect(PHISHING_LEXICON.scareTerms.length).toBeGreaterThan(25);
    });

    it('should have comprehensive credential harvesting terms', () => {
      expect(PHISHING_LEXICON.credentialHarvestTerms).toContain('verify');
      expect(PHISHING_LEXICON.credentialHarvestTerms).toContain('password');
      expect(PHISHING_LEXICON.credentialHarvestTerms).toContain('username');
      expect(PHISHING_LEXICON.credentialHarvestTerms).toContain('credit card');
      expect(PHISHING_LEXICON.credentialHarvestTerms.length).toBeGreaterThan(25);
    });

    it('should have comprehensive brand terms', () => {
      expect(PHISHING_LEXICON.brandSpoofTerms).toContain('paypal');
      expect(PHISHING_LEXICON.brandSpoofTerms).toContain('amazon');
      expect(PHISHING_LEXICON.brandSpoofTerms).toContain('microsoft');
      expect(PHISHING_LEXICON.brandSpoofTerms).toContain('google');
      expect(PHISHING_LEXICON.brandSpoofTerms.length).toBeGreaterThan(30);
    });
  });

  describe('Performance', () => {
    it('should analyze text quickly', () => {
      const longText = Array(100).fill('This is a test message with various words and phrases.').join(' ');
      
      const startTime = Date.now();
      const result = classifier.analyzeText('Test Subject', longText);
      const duration = Date.now() - startTime;
      
      expect(duration).toBeLessThan(500); // Should complete within 500ms
      expect(result.processingTime).toBeLessThan(500);
      expect(result.confidence).toBeGreaterThan(0.5);
    });

    it('should handle concurrent analysis requests', async () => {
      const testCases = [
        { subject: 'URGENT ACTION REQUIRED', body: 'Your account will be suspended verify immediately' },
        { subject: 'Monthly Newsletter', body: 'Thank you for subscribing to our newsletter' },
        { subject: 'Security Alert', body: 'Suspicious activity detected please confirm your identity' }
      ];

      const promises = testCases.map(test => 
        Promise.resolve(classifier.analyzeText(test.subject, test.body))
      );

      const results = await Promise.all(promises);
      
      expect(results).toHaveLength(3);
      expect(['high', 'critical']).toContain(results[0]!.riskLevel);
      expect(results[1]!.riskLevel).toBe('low');
      expect(['medium', 'high']).toContain(results[2]!.riskLevel);
    });
  });

  describe('Edge Cases', () => {
    it('should handle special characters and unicode', () => {
      const subject = 'Àccøüñt Vérífícàtíøñ Rëqüírëd! 💰🚨';
      const body = 'Yøür àccøüñt häs bëëñ cømpröm†sed. Ṿëṝïḟÿ ïṁṁëḍïäẗëḷÿ! 🔒';

      const result = classifier.analyzeText(subject, body);
      
      expect(result).toBeTruthy();
      expect(['low', 'medium', 'high', 'critical']).toContain(result.riskLevel);
      expect(result.processingTime).toBeLessThan(1000);
    });

    it('should handle very short texts', () => {
      const result1 = classifier.analyzeText('Hi', 'OK');
      const result2 = classifier.analyzeText('URGENT!!!', 'ACT NOW!!!');
      
      expect(result1.riskLevel).toBe('low');
      expect(['medium', 'high']).toContain(result2.riskLevel);
    });

    it('should handle very long texts', () => {
      const longBody = Array(500).fill('word').join(' ');
      const result = classifier.analyzeText('Test', longBody);
      
      expect(result).toBeTruthy();
      expect(result.processingTime).toBeLessThan(2000);
      expect(result.confidence).toBeGreaterThan(0.7); // Higher confidence with more text
    });

    it('should provide meaningful statistics', () => {
      const stats = classifier.getStats();
      
      expect(stats.tfidf.totalDocuments).toBeGreaterThan(0);
      expect(stats.tfidf.uniqueTerms).toBeGreaterThan(0);
      expect(stats.lexicon.urgencyTerms).toBeGreaterThan(20);
      expect(stats.lexicon.scareTerms).toBeGreaterThan(25);
      expect(stats.lexicon.credentialTerms).toBeGreaterThan(25);
      expect(stats.lexicon.brandTerms).toBeGreaterThan(30);
    });
  });
});