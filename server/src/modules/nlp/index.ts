import natural from 'natural';
import compromise from 'compromise';
import { NLPAnalysis } from '@/types/index.js';

export class NLPAnalyzer {
  private static readonly PHISHING_KEYWORDS = [
    'urgent', 'immediate', 'suspended', 'verify', 'confirm', 'update',
    'click here', 'act now', 'limited time', 'expire', 'suspend',
    'unauthorized', 'security alert', 'account locked', 'payment failed',
    'refund', 'winner', 'congratulations', 'prize', 'lottery',
    'inheritance', 'beneficiary', 'transfer funds', 'wire transfer',
    'cryptocurrency', 'bitcoin', 'investment opportunity'
  ];

  private static readonly SUSPICIOUS_PATTERNS = [
    /\b(?:click|tap)\s+(?:here|now|below)\b/gi,
    /\b(?:verify|confirm|update)\s+(?:your|account|information|details)\b/gi,
    /\b(?:suspended|locked|compromised|unauthorized)\s+(?:account|access)\b/gi,
    /\$[\d,]+(?:\.\d{2})?\s+(?:prize|reward|refund|transfer)/gi,
    /\b(?:act|respond|reply)\s+(?:now|immediately|within|before)\b/gi,
    /\b(?:dear|hello)\s+(?:sir|madam|customer|user)\b/gi
  ];

  async analyzeText(subject?: string, body?: string): Promise<NLPAnalysis> {
    const text = [subject, body].filter(Boolean).join(' ');
    
    if (!text.trim()) {
      return {
        suspiciousWords: [],
        phishingIndicators: [],
        sentiment: 0,
        confidence: 0
      };
    }

    const suspiciousWords = this.findSuspiciousWords(text);
    const phishingIndicators = this.findPhishingIndicators(text);
    const sentiment = this.analyzeSentiment(text);
    const confidence = this.calculateConfidence(text, suspiciousWords, phishingIndicators);

    return {
      suspiciousWords,
      phishingIndicators,
      sentiment,
      confidence
    };
  }

  private findSuspiciousWords(text: string): string[] {
    const words = text.toLowerCase().split(/\s+/);
    return NLPAnalyzer.PHISHING_KEYWORDS.filter(keyword => 
      words.some(word => word.includes(keyword.toLowerCase()))
    );
  }

  private findPhishingIndicators(text: string): string[] {
    const indicators: string[] = [];
    
    // Check for suspicious patterns
    for (const pattern of NLPAnalyzer.SUSPICIOUS_PATTERNS) {
      const matches = text.match(pattern);
      if (matches) {
        indicators.push(...matches);
      }
    }

    // Check for urgency markers
    const doc = compromise(text);
    const urgencyWords = doc.match('#Adverb').out('array')
      .filter((word: string) => ['immediately', 'urgently', 'quickly', 'asap'].includes(word.toLowerCase()));
    
    indicators.push(...urgencyWords);

    // Check for impersonation attempts
    const entities = doc.match('#Organization').out('array');
    const suspiciousEntities = entities.filter((entity: string) => 
      ['paypal', 'amazon', 'microsoft', 'google', 'apple', 'bank'].some(brand => 
        entity.toLowerCase().includes(brand)
      )
    );
    indicators.push(...suspiciousEntities);

    return Array.from(new Set(indicators));
  }

  private analyzeSentiment(text: string): number {
    const analyzer = new natural.SentimentAnalyzer('English', 
      natural.PorterStemmer, 'afinn');
    
    const tokenizer = new natural.WordTokenizer();
    const tokens = tokenizer.tokenize(text.toLowerCase()) || [];
    
    // Add manual scoring for phishing-specific terms
    let phishingScore = 0;
    const urgentTerms = ['urgent', 'immediate', 'expire', 'suspend', 'locked'];
    const fearTerms = ['security', 'unauthorized', 'compromised', 'fraud'];
    
    for (const token of tokens) {
      if (urgentTerms.includes(token)) phishingScore -= 2;
      if (fearTerms.includes(token)) phishingScore -= 1.5;
    }

    const baseSentiment = analyzer.getSentiment(tokens);
    return Math.max(-1, Math.min(1, baseSentiment + phishingScore / tokens.length));
  }

  private calculateConfidence(
    text: string, 
    suspiciousWords: string[], 
    indicators: string[]
  ): number {
    const textLength = text.length;
    const wordCount = text.split(/\s+/).length;
    
    // Base confidence on text length (longer texts are more reliable to analyze)
    let confidence = Math.min(1, textLength / 500);
    
    // Increase confidence if we found suspicious elements
    if (suspiciousWords.length > 0) confidence += 0.2;
    if (indicators.length > 0) confidence += 0.3;
    
    // Decrease confidence for very short texts
    if (wordCount < 10) confidence *= 0.5;
    
    return Math.min(1, Math.max(0, confidence));
  }
}

export const nlpAnalyzer = new NLPAnalyzer();