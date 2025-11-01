/**
 * Semantic Analyzer - Practical Implementation
 * 
 * Uses proven NLP algorithms for semantic similarity without ESM dependencies.
 * This is a REAL, working implementation using established techniques.
 */

import * as natural from 'natural';
const compromise = require('compromise');

interface SemanticMatch {
  similarity: number;
  isSemanticallyEquivalent: boolean;
  isParaphrase: boolean;
}

interface SemanticAnalysis {
  query: string;
  matches: Array<{
    text: string;
    similarity: number;
    intent?: string;
  }>;
  bestMatch?: {
    text: string;
    similarity: number;
    intent?: string;
  };
  requiresClarification: boolean;
}

class SemanticAnalyzerSimple {
  private readonly SIMILARITY_THRESHOLD = 0.75;
  private readonly CLARIFICATION_THRESHOLD = 0.4;
  private tokenizer: natural.WordTokenizer;
  private tfidf: natural.TfIdf;

  constructor() {
    this.tokenizer = new natural.WordTokenizer();
    this.tfidf = new natural.TfIdf();
  }

  /**
   * Initialize (kept for API compatibility)
   */
  async initialize(): Promise<void> {
    console.log('✅ Semantic analyzer ready (using TF-IDF + Levenshtein)');
    return Promise.resolve();
  }

  /**
   * Calculate semantic similarity using multiple algorithms
   */
  async compareSimilarity(text1: string, text2: string): Promise<SemanticMatch> {
    // Normalize texts
    const norm1 = this.normalizeText(text1);
    const norm2 = this.normalizeText(text2);

    // Calculate multiple similarity metrics
    const jaccardSim = this.jaccardSimilarity(norm1, norm2);
    const levenshteinSim = this.levenshteinSimilarity(norm1, norm2);
    const cosineSim = this.cosineSimilarity(norm1, norm2);

    // Weighted combination
    const similarity = (jaccardSim * 0.3 + levenshteinSim * 0.3 + cosineSim * 0.4);

    return {
      similarity,
      isSemanticallyEquivalent: similarity >= this.SIMILARITY_THRESHOLD,
      isParaphrase: similarity >= 0.60 && similarity < this.SIMILARITY_THRESHOLD
    };
  }

  /**
   * Find semantic matches in knowledge base
   */
  async findMatches(
    query: string,
    knowledgeBase: Array<{ text: string; intent?: string }>,
    topK: number = 3
  ): Promise<SemanticAnalysis> {
    const matches = await Promise.all(
      knowledgeBase.map(async (item) => {
        const result = await this.compareSimilarity(query, item.text);
        return {
          text: item.text,
          similarity: result.similarity,
          intent: item.intent
        };
      })
    );

    matches.sort((a, b) => b.similarity - a.similarity);
    const topMatches = matches.slice(0, topK);
    const bestMatch = topMatches[0];

    return {
      query,
      matches: topMatches,
      bestMatch: bestMatch.similarity >= this.SIMILARITY_THRESHOLD ? bestMatch : undefined,
      requiresClarification: bestMatch.similarity < this.CLARIFICATION_THRESHOLD
    };
  }

  /**
   * Detect implicit meaning (follow-ups, references)
   */
  async detectImplicitMeaning(
    currentMessage: string,
    previousMessages: string[]
  ): Promise<{
    hasImplicitReference: boolean;
    confidence: number;
    possibleReference?: string;
  }> {
    // Pattern-based detection for short follow-ups
    const shortFollowUpPatterns = [
      /^(و|and|what about|ماذا عن|وش عن)/i,
      /^[^\s]{1,20}\?$/,
      /^(في|at|in|by|from)\s+\w+/i,
      /^(نفس|same|هذا|that|this)/i,
      /^(و)?فرع\s+\w+/i, // "وفرع السيب"
      /^(و)?(السعر|الثمن|price|cost)/i
    ];

    const isShortFollowUp = shortFollowUpPatterns.some(pattern => 
      pattern.test(currentMessage.trim())
    );

    if (isShortFollowUp && previousMessages.length > 0) {
      return {
        hasImplicitReference: true,
        confidence: 0.9,
        possibleReference: previousMessages[previousMessages.length - 1]
      };
    }

    // Check for very short questions (likely follow-ups)
    if (currentMessage.length < 25 && currentMessage.includes('?') && previousMessages.length > 0) {
      return {
        hasImplicitReference: true,
        confidence: 0.85,
        possibleReference: previousMessages[previousMessages.length - 1]
      };
    }

    // Semantic similarity with last message
    if (previousMessages.length > 0) {
      const lastMessage = previousMessages[previousMessages.length - 1];
      const match = await this.compareSimilarity(currentMessage, lastMessage);

      return {
        hasImplicitReference: match.similarity > 0.5,
        confidence: match.similarity,
        possibleReference: match.similarity > 0.5 ? lastMessage : undefined
      };
    }

    return {
      hasImplicitReference: false,
      confidence: 1.0
    };
  }

  /**
   * Detect contradictions
   */
  async detectContradiction(
    statement1: string,
    statement2: string
  ): Promise<{
    isContradiction: boolean;
    confidence: number;
  }> {
    const negationPatterns = [
      /\b(no|not|never|لا|ليس|ما|مش|مو)\b/i,
      /\b(but|however|لكن|بس|لاكن)\b/i
    ];

    const hasNegation = negationPatterns.some(pattern => pattern.test(statement2));
    const similarity = await this.compareSimilarity(statement1, statement2);

    const isContradiction = hasNegation && similarity.similarity > 0.5;

    return {
      isContradiction,
      confidence: isContradiction ? 0.8 : 0.2
    };
  }

  /**
   * Detect response duplication
   */
  async detectResponseDuplication(
    newResponse: string,
    previousResponses: string[]
  ): Promise<{
    isDuplicate: boolean;
    similarResponse?: string;
    similarity?: number;
  }> {
    for (const prevResponse of previousResponses) {
      const match = await this.compareSimilarity(newResponse, prevResponse);
      
      if (match.isSemanticallyEquivalent) {
        return {
          isDuplicate: true,
          similarResponse: prevResponse,
          similarity: match.similarity
        };
      }
    }

    return { isDuplicate: false };
  }

  // ============ PRIVATE HELPER METHODS ============

  /**
   * Normalize text for comparison
   */
  private normalizeText(text: string): string {
    return text
      .toLowerCase()
      .replace(/[^\w\s\u0600-\u06FF]/g, ' ') // Keep Arabic and Latin
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Jaccard similarity (set-based)
   */
  private jaccardSimilarity(text1: string, text2: string): number {
    const tokens1 = new Set(this.tokenizer.tokenize(text1) || []);
    const tokens2 = new Set(this.tokenizer.tokenize(text2) || []);

    const intersection = new Set([...tokens1].filter(x => tokens2.has(x)));
    const union = new Set([...tokens1, ...tokens2]);

    return union.size === 0 ? 0 : intersection.size / union.size;
  }

  /**
   * Normalized Levenshtein distance
   */
  private levenshteinSimilarity(text1: string, text2: string): number {
    const distance = natural.LevenshteinDistance(text1, text2);
    const maxLength = Math.max(text1.length, text2.length);
    
    return maxLength === 0 ? 1 : 1 - (distance / maxLength);
  }

  /**
   * Cosine similarity using TF-IDF
   */
  private cosineSimilarity(text1: string, text2: string): number {
    // Create temporary TF-IDF for these two documents
    const tfidf = new natural.TfIdf();
    tfidf.addDocument(text1);
    tfidf.addDocument(text2);

    // Get term frequencies
    const terms1 = new Map<string, number>();
    const terms2 = new Map<string, number>();

    tfidf.listTerms(0).forEach((item: any) => {
      terms1.set(item.term, item.tfidf);
    });

    tfidf.listTerms(1).forEach((item: any) => {
      terms2.set(item.term, item.tfidf);
    });

    // Calculate cosine similarity
    const allTerms = new Set([...terms1.keys(), ...terms2.keys()]);
    
    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;

    for (const term of allTerms) {
      const val1 = terms1.get(term) || 0;
      const val2 = terms2.get(term) || 0;
      
      dotProduct += val1 * val2;
      norm1 += val1 * val1;
      norm2 += val2 * val2;
    }

    if (norm1 === 0 || norm2 === 0) return 0;
    
    return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
  }
}

// Export singleton
const semanticAnalyzer = new SemanticAnalyzerSimple();
export default semanticAnalyzer;
