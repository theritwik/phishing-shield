// Fast Spell Checking for Phishing Detection
// Optimized for detecting intentional misspellings and character substitutions

import { COMMON_ENGLISH_WORDS, COMMON_SPOOFING_PATTERNS } from './lexicons.js';

export interface SpellCheckResult {
  word: string;
  isCorrect: boolean;
  suggestions: string[];
  anomalyType: 'substitution' | 'omission' | 'insertion' | 'transposition' | 'homograph' | 'none';
  confidence: number;
}

export interface SpellingAnalysis {
  totalWords: number;
  misspelledWords: number;
  anomalyScore: number;
  suspiciousWords: SpellCheckResult[];
  homographs: string[];
  substitutionPatterns: Array<{original: string; substituted: string; type: string}>;
}

export class SpellChecker {
  private commonWords: Set<string>;
  private brandNames: Set<string>;

  constructor() {
    this.commonWords = COMMON_ENGLISH_WORDS;
    
    // Add technology and finance-related terms commonly used in phishing
    this.brandNames = new Set([
      'paypal', 'amazon', 'apple', 'microsoft', 'google', 'facebook', 'netflix',
      'ebay', 'chase', 'wells', 'fargo', 'citibank', 'visa', 'mastercard',
      'american', 'express', 'discover', 'capital', 'one', 'bank', 'america'
    ]);
  }

  /**
   * Check if a word is correctly spelled
   */
  public isWordCorrect(word: string): boolean {
    const normalizedWord = word.toLowerCase().trim();
    
    if (normalizedWord.length < 2) {
      return true; // Skip very short words
    }

    return this.commonWords.has(normalizedWord) || 
           this.brandNames.has(normalizedWord) ||
           this.isValidEmail(normalizedWord) ||
           this.isValidUrl(normalizedWord) ||
           this.isNumber(normalizedWord);
  }

  /**
   * Simple edit distance calculation (optimized)
   */
  private editDistance(s1: string, s2: string): number {
    const len1 = s1.length;
    const len2 = s2.length;
    
    if (len1 === 0) return len2;
    if (len2 === 0) return len1;
    
    // Only calculate if reasonable similarity
    if (Math.abs(len1 - len2) > 3) return 99;

    let prev: number[] = Array(len2 + 1).fill(0).map((_, i) => i);
    let curr: number[] = Array(len2 + 1).fill(0);

    for (let i = 1; i <= len1; i++) {
      curr[0] = i;
      
      for (let j = 1; j <= len2; j++) {
        if (s1[i - 1] === s2[j - 1]) {
          curr[j] = prev[j - 1] ?? 0;
        } else {
          curr[j] = 1 + Math.min(prev[j] ?? 99, curr[j - 1] ?? 99, prev[j - 1] ?? 99);
        }
      }
      
      [prev, curr] = [curr, prev];
    }

    return prev[len2] ?? 99;
  }

  /**
   * Find spelling suggestions for a misspelled word
   */
  public getSuggestions(word: string, maxSuggestions: number = 3): string[] {
    const normalizedWord = word.toLowerCase();
    const suggestions: Array<{word: string; distance: number}> = [];
    const maxDistance = Math.min(2, Math.floor(normalizedWord.length / 3));

    // Check against common words first
    for (const correctWord of this.commonWords) {
      if (Math.abs(correctWord.length - normalizedWord.length) <= maxDistance + 1) {
        const distance = this.editDistance(normalizedWord, correctWord);
        if (distance <= maxDistance) {
          suggestions.push({word: correctWord, distance});
        }
      }
    }

    // Check against brand names
    for (const brandName of this.brandNames) {
      if (Math.abs(brandName.length - normalizedWord.length) <= maxDistance + 1) {
        const distance = this.editDistance(normalizedWord, brandName);
        if (distance <= maxDistance) {
          suggestions.push({word: brandName, distance});
        }
      }
    }

    // Sort by distance and return top suggestions
    return suggestions
      .sort((a, b) => a.distance - b.distance)
      .slice(0, maxSuggestions)
      .map(s => s.word);
  }

  /**
   * Detect character substitution anomalies
   */
  public detectSubstitutions(word: string): Array<{original: string; substituted: string; type: string}> {
    const substitutions: Array<{original: string; substituted: string; type: string}> = [];
    const chars = Array.from(word.toLowerCase());

    for (let i = 0; i < chars.length; i++) {
      const char = chars[i];
      if (!char) continue;
      
      // Check for character substitutions
      for (const [original, substitutes] of COMMON_SPOOFING_PATTERNS.characterSubstitutions) {
        if (substitutes && substitutes.includes(char)) {
          // Try replacing with original character
          const testChars = [...chars];
          testChars[i] = original;
          const reconstructed = testChars.join('');
          
          if (this.isWordCorrect(reconstructed)) {
            substitutions.push({
              original: reconstructed,
              substituted: word,
              type: `${char} -> ${original}`
            });
          }
        }
      }
    }

    return substitutions;
  }

  /**
   * Detect homograph attacks (look-alike characters)
   */
  public detectHomographs(word: string): string[] {
    const homographs: string[] = [];
    
    // Check against suspicious domain patterns
    for (const pattern of COMMON_SPOOFING_PATTERNS.domainPatterns) {
      if (pattern.test(word)) {
        homographs.push(word);
      }
    }

    // Check for mixed scripts (Latin + Cyrillic)
    if (this.containsMixedScripts(word)) {
      homographs.push(word);
    }

    return homographs;
  }

  /**
   * Perform comprehensive spell check on a word
   */
  public checkWord(word: string): SpellCheckResult {
    const isCorrect = this.isWordCorrect(word);
    
    if (isCorrect) {
      return {
        word,
        isCorrect: true,
        suggestions: [],
        anomalyType: 'none',
        confidence: 1.0
      };
    }

    const suggestions = this.getSuggestions(word);
    const substitutions = this.detectSubstitutions(word);
    const homographs = this.detectHomographs(word);

    // Determine anomaly type
    let anomalyType: SpellCheckResult['anomalyType'] = 'none';
    let confidence = 0.5;

    if (homographs.length > 0) {
      anomalyType = 'homograph';
      confidence = 0.9;
    } else if (substitutions.length > 0) {
      anomalyType = 'substitution';
      confidence = 0.8;
    } else if (suggestions.length > 0) {
      const bestSuggestion = suggestions[0];
      if (bestSuggestion) {
        const distance = this.editDistance(word.toLowerCase(), bestSuggestion);
        
        if (distance === 1) {
          if (word.length === bestSuggestion.length) {
            anomalyType = 'substitution';
          } else if (word.length > bestSuggestion.length) {
            anomalyType = 'insertion';
          } else {
            anomalyType = 'omission';
          }
          confidence = 0.7;
        } else if (distance === 2 && Math.abs(word.length - bestSuggestion.length) === 0) {
          anomalyType = 'transposition';
          confidence = 0.6;
        }
      }
    }

    return {
      word,
      isCorrect: false,
      suggestions,
      anomalyType,
      confidence
    };
  }

  /**
   * Analyze spelling patterns in text
   */
  public analyzeText(text: string): SpellingAnalysis {
    if (!text || typeof text !== 'string') {
      return {
        totalWords: 0,
        misspelledWords: 0,
        anomalyScore: 0,
        suspiciousWords: [],
        homographs: [],
        substitutionPatterns: []
      };
    }

    // Extract words (preserve case for analysis)
    const words = text
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length >= 2)
      .filter(word => !/^\d+$/.test(word)); // Filter out pure numbers

    const results: SpellCheckResult[] = [];
    const homographs: string[] = [];
    const substitutionPatterns: Array<{original: string; substituted: string; type: string}> = [];

    // Check each word
    for (const word of words) {
      const result = this.checkWord(word);
      results.push(result);

      if (result.anomalyType === 'homograph') {
        homographs.push(word);
      }

      if (result.anomalyType === 'substitution') {
        const subs = this.detectSubstitutions(word);
        substitutionPatterns.push(...subs);
      }
    }

    const misspelledWords = results.filter(r => !r.isCorrect).length;
    const suspiciousWords = results.filter(r => 
      !r.isCorrect && r.confidence > 0.6
    );

    // Calculate anomaly score
    let anomalyScore = 0;
    if (words.length > 0) {
      const misspellingRate = misspelledWords / words.length;
      const suspiciousRate = suspiciousWords.length / words.length;
      const homographRate = homographs.length / words.length;
      
      // Weighted scoring
      anomalyScore = (
        misspellingRate * 0.4 +
        suspiciousRate * 0.4 +
        homographRate * 0.2
      );

      // Boost score for intentional-looking patterns
      if (substitutionPatterns.length > 0) {
        anomalyScore = Math.min(1.0, anomalyScore * 1.5);
      }
    }

    return {
      totalWords: words.length,
      misspelledWords,
      anomalyScore: Math.min(1.0, anomalyScore),
      suspiciousWords,
      homographs,
      substitutionPatterns
    };
  }

  /**
   * Check if word contains mixed scripts (potential homograph attack)
   */
  private containsMixedScripts(word: string): boolean {
    let hasLatin = false;
    let hasCyrillic = false;
    let hasGreek = false;

    for (const char of word) {
      const code = char.charCodeAt(0);
      
      if ((code >= 65 && code <= 90) || (code >= 97 && code <= 122)) {
        hasLatin = true;
      } else if (code >= 1040 && code <= 1103) {
        hasCyrillic = true;
      } else if (code >= 945 && code <= 969) {
        hasGreek = true;
      }
    }

    return (hasLatin && hasCyrillic) || (hasLatin && hasGreek);
  }

  /**
   * Check if string is a valid email
   */
  private isValidEmail(str: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(str);
  }

  /**
   * Check if string is a valid URL
   */
  private isValidUrl(str: string): boolean {
    const urlRegex = /^https?:\/\/[^\s]+$/i;
    return urlRegex.test(str);
  }

  /**
   * Check if string is a number
   */
  private isNumber(str: string): boolean {
    return /^\d+(\.\d+)?$/.test(str);
  }
}