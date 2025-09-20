// TF-IDF Text Analysis for Phishing Detection
// Lightweight implementation focusing on speed and accuracy

export interface TFIDFDocument {
  id: string;
  text: string;
  tokens: string[];
  termFreq: Map<string, number>;
  length: number;
}

export interface TFIDFScore {
  term: string;
  tf: number;      // Term frequency in document
  idf: number;     // Inverse document frequency
  tfidf: number;   // Combined TF-IDF score
}

export interface TextFeatures {
  tokens: string[];
  termFrequencies: Map<string, number>;
  uniqueTerms: number;
  totalTokens: number;
  avgWordLength: number;
  capsRatio: number;
  numberRatio: number;
  specialCharRatio: number;
}

export class TFIDFAnalyzer {
  private documents: Map<string, TFIDFDocument> = new Map();
  private documentFrequency: Map<string, number> = new Map();
  private totalDocuments: number = 0;

  constructor() {
    // Initialize with baseline phishing/legitimate document patterns
    this.initializeBaseline();
  }

  /**
   * Preprocess text: normalize, tokenize, clean
   */
  public preprocessText(text: string): string[] {
    if (!text || typeof text !== 'string') {
      return [];
    }

    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ') // Replace punctuation with spaces
      .replace(/\s+/g, ' ')     // Normalize whitespace
      .trim()
      .split(' ')
      .filter(token => token.length > 0)
      .filter(token => token.length >= 2) // Remove single characters
      .filter(token => !/^\d+$/.test(token)); // Remove pure numbers
  }

  /**
   * Extract comprehensive text features for analysis
   */
  public extractFeatures(text: string): TextFeatures {
    const tokens = this.preprocessText(text);
    const termFrequencies = new Map<string, number>();
    
    // Count term frequencies
    for (const token of tokens) {
      termFrequencies.set(token, (termFrequencies.get(token) || 0) + 1);
    }

    // Calculate text statistics
    const totalChars = text.length;
    const capsCount = (text.match(/[A-Z]/g) || []).length;
    const numberCount = (text.match(/\d/g) || []).length;
    const specialCharCount = (text.match(/[^a-zA-Z0-9\s]/g) || []).length;
    
    const avgWordLength = tokens.length > 0 
      ? tokens.reduce((sum, token) => sum + token.length, 0) / tokens.length 
      : 0;

    return {
      tokens,
      termFrequencies,
      uniqueTerms: termFrequencies.size,
      totalTokens: tokens.length,
      avgWordLength,
      capsRatio: totalChars > 0 ? capsCount / totalChars : 0,
      numberRatio: totalChars > 0 ? numberCount / totalChars : 0,
      specialCharRatio: totalChars > 0 ? specialCharCount / totalChars : 0
    };
  }

  /**
   * Add document to the corpus for TF-IDF computation
   */
  public addDocument(id: string, text: string): void {
    const tokens = this.preprocessText(text);
    const termFreq = new Map<string, number>();

    // Calculate term frequencies
    for (const token of tokens) {
      termFreq.set(token, (termFreq.get(token) || 0) + 1);
    }

    // Update document frequency counts
    const uniqueTerms = new Set(tokens);
    for (const term of uniqueTerms) {
      this.documentFrequency.set(term, (this.documentFrequency.get(term) || 0) + 1);
    }

    const document: TFIDFDocument = {
      id,
      text,
      tokens,
      termFreq,
      length: tokens.length
    };

    this.documents.set(id, document);
    this.totalDocuments++;
  }

  /**
   * Calculate TF-IDF scores for terms in a given text
   */
  public calculateTFIDF(text: string, topN: number = 10): TFIDFScore[] {
    const tokens = this.preprocessText(text);
    const termFreq = new Map<string, number>();

    // Calculate term frequencies for input text
    for (const token of tokens) {
      termFreq.set(token, (termFreq.get(token) || 0) + 1);
    }

    const scores: TFIDFScore[] = [];
    const documentLength = tokens.length;

    for (const [term, freq] of termFreq) {
      // Term Frequency: (freq / total_terms)
      const tf = freq / documentLength;

      // Inverse Document Frequency: log(total_docs / docs_containing_term)
      const docsWithTerm = this.documentFrequency.get(term) || 0;
      const idf = docsWithTerm > 0 
        ? Math.log(this.totalDocuments / docsWithTerm)
        : Math.log(this.totalDocuments); // Unseen terms get max IDF

      // Combined TF-IDF score
      const tfidf = tf * idf;

      scores.push({ term, tf, idf, tfidf });
    }

    // Sort by TF-IDF score descending
    return scores.sort((a, b) => b.tfidf - a.tfidf).slice(0, topN);
  }

  /**
   * Calculate semantic similarity between two texts using TF-IDF vectors
   */
  public calculateSimilarity(text1: string, text2: string): number {
    const scores1 = this.calculateTFIDF(text1, 100);
    const scores2 = this.calculateTFIDF(text2, 100);

    // Create term vectors
    const allTerms = new Set([
      ...scores1.map(s => s.term),
      ...scores2.map(s => s.term)
    ]);

    const vector1: number[] = [];
    const vector2: number[] = [];

    const scoreMap1 = new Map(scores1.map(s => [s.term, s.tfidf]));
    const scoreMap2 = new Map(scores2.map(s => [s.term, s.tfidf]));

    for (const term of allTerms) {
      vector1.push(scoreMap1.get(term) || 0);
      vector2.push(scoreMap2.get(term) || 0);
    }

    // Calculate cosine similarity
    return this.cosineSimilarity(vector1, vector2);
  }

  /**
   * Get terms that appear in specific lexicon categories with their TF-IDF scores
   */
  public getTermsByCategory(text: string, lexicon: string[]): TFIDFScore[] {
    const allScores = this.calculateTFIDF(text, 1000);
    const lexiconSet = new Set(lexicon.map(term => term.toLowerCase()));

    return allScores.filter(score => {
      // Direct match
      if (lexiconSet.has(score.term)) {
        return true;
      }

      // Partial match for multi-word terms
      return lexicon.some(lexTerm => 
        lexTerm.toLowerCase().includes(score.term) ||
        score.term.includes(lexTerm.toLowerCase())
      );
    });
  }

  /**
   * Calculate weighted category score based on TF-IDF
   */
  public getCategoryScore(text: string, lexicon: string[]): number {
    const categoryTerms = this.getTermsByCategory(text, lexicon);
    
    if (categoryTerms.length === 0) {
      return 0;
    }

    // Weighted sum of TF-IDF scores, with diminishing returns
    const totalScore = categoryTerms.reduce((sum, score, index) => {
      const weight = 1 / Math.sqrt(index + 1); // Diminishing weight for lower-ranked terms
      return sum + (score.tfidf * weight);
    }, 0);

    // Normalize by text length and number of unique terms
    const features = this.extractFeatures(text);
    const normalizedScore = totalScore / Math.sqrt(features.uniqueTerms + 1);

    // Sigmoid function to bound score between 0 and 1
    return 1 / (1 + Math.exp(-normalizedScore));
  }

  /**
   * Calculate cosine similarity between two vectors
   */
  private cosineSimilarity(vec1: number[], vec2: number[]): number {
    if (vec1.length !== vec2.length) {
      return 0;
    }

    let dotProduct = 0;
    let magnitude1 = 0;
    let magnitude2 = 0;

    for (let i = 0; i < vec1.length; i++) {
      const val1 = vec1[i] || 0;
      const val2 = vec2[i] || 0;
      dotProduct += val1 * val2;
      magnitude1 += val1 * val1;
      magnitude2 += val2 * val2;
    }

    const magnitude = Math.sqrt(magnitude1) * Math.sqrt(magnitude2);
    return magnitude === 0 ? 0 : dotProduct / magnitude;
  }

  /**
   * Initialize with baseline phishing and legitimate patterns
   */
  private initializeBaseline(): void {
    // Add sample phishing documents
    const phishingExamples = [
      "urgent action required verify your account immediately before suspension",
      "your paypal account has been compromised click here to secure your account",
      "final notice your service will be terminated unless you update payment information",
      "congratulations you have won a prize claim your reward now limited time offer",
      "security alert suspicious activity detected verify your identity to prevent account closure",
      "your amazon order requires additional verification update your payment method",
      "act now limited time offer expires today claim your cash back bonus"
    ];

    const legitimateExamples = [
      "thank you for your recent purchase your order will ship within business days",
      "your monthly statement is now available please review your account activity",
      "we have updated our privacy policy please take a moment to review the changes",
      "welcome to our service here are some tips to get you started",
      "your subscription renewal date is approaching you can manage your subscription online",
      "customer service survey help us improve by sharing your recent experience",
      "new features available in your account explore the latest updates and improvements"
    ];

    // Add baseline documents
    phishingExamples.forEach((text, index) => {
      this.addDocument(`phishing_${index}`, text);
    });

    legitimateExamples.forEach((text, index) => {
      this.addDocument(`legitimate_${index}`, text);
    });
  }

  /**
   * Get analysis statistics
   */
  public getStats(): {
    totalDocuments: number;
    uniqueTerms: number;
    avgDocumentLength: number;
  } {
    const allDocs = Array.from(this.documents.values());
    const avgLength = allDocs.length > 0 
      ? allDocs.reduce((sum, doc) => sum + doc.length, 0) / allDocs.length 
      : 0;

    return {
      totalDocuments: this.totalDocuments,
      uniqueTerms: this.documentFrequency.size,
      avgDocumentLength: avgLength
    };
  }
}