/**
 * Semantic Analyzer - Phase 1: Literal Interpretation Fix
 * 
 * Uses embedding-based semantic similarity to detect paraphrases,
 * implied meanings, and prevent literal/repetitive responses.
 */

// Using dynamic import for ESM compatibility
let pipeline: any = null;
let transformersModule: any = null;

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

class SemanticAnalyzer {
  private embeddingModel: any = null; // Using any for Pipeline compatibility
  private readonly SIMILARITY_THRESHOLD = 0.75; // High similarity = paraphrase
  private readonly CLARIFICATION_THRESHOLD = 0.4; // Low confidence = needs clarification
  private isInitialized = false;

  /**
   * Initialize the embedding model (lightweight multilingual model)
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      console.log('🔄 Loading semantic embedding model...');
      
      // Dynamic import for ESM compatibility
      if (!transformersModule) {
        transformersModule = await import('@xenova/transformers');
        pipeline = transformersModule.pipeline;
      }
      
      // Using multilingual model for Arabic + English support
      this.embeddingModel = await pipeline(
        'feature-extraction',
        'Xenova/paraphrase-multilingual-MiniLM-L12-v2'
      );
      
      this.isInitialized = true;
      console.log('✅ Semantic analyzer initialized');
    } catch (error) {
      console.error('❌ Failed to initialize semantic analyzer:', error);
      throw error;
    }
  }

  /**
   * Generate embedding for text
   */
  private async getEmbedding(text: string): Promise<number[]> {
    if (!this.embeddingModel) {
      throw new Error('Semantic analyzer not initialized');
    }

    const output = await this.embeddingModel(text, {
      pooling: 'mean',
      normalize: true
    });

    return Array.from(output.data);
  }

  /**
   * Calculate cosine similarity between two embeddings
   */
  private cosineSimilarity(vecA: number[], vecB: number[]): number {
    if (vecA.length !== vecB.length) {
      throw new Error('Vectors must have same length');
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }

    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  /**
   * Compare two texts for semantic similarity
   */
  async compareSimilarity(text1: string, text2: string): Promise<SemanticMatch> {
    await this.initialize();

    const [embedding1, embedding2] = await Promise.all([
      this.getEmbedding(text1),
      this.getEmbedding(text2)
    ]);

    const similarity = this.cosineSimilarity(embedding1, embedding2);

    return {
      similarity,
      isSemanticallyEquivalent: similarity >= this.SIMILARITY_THRESHOLD,
      isParaphrase: similarity >= 0.65 && similarity < this.SIMILARITY_THRESHOLD
    };
  }

  /**
   * Find semantic matches in a knowledge base
   */
  async findMatches(
    query: string,
    knowledgeBase: Array<{ text: string; intent?: string }>,
    topK: number = 3
  ): Promise<SemanticAnalysis> {
    await this.initialize();

    const queryEmbedding = await this.getEmbedding(query);
    
    // Calculate similarities for all items
    const matches = await Promise.all(
      knowledgeBase.map(async (item) => {
        const itemEmbedding = await this.getEmbedding(item.text);
        const similarity = this.cosineSimilarity(queryEmbedding, itemEmbedding);
        
        return {
          text: item.text,
          similarity,
          intent: item.intent
        };
      })
    );

    // Sort by similarity (descending)
    matches.sort((a, b) => b.similarity - a.similarity);

    // Get top K matches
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
   * Detect if user message contains implicit/indirect meaning
   */
  async detectImplicitMeaning(
    currentMessage: string,
    previousMessages: string[]
  ): Promise<{
    hasImplicitReference: boolean;
    confidence: number;
    possibleReference?: string;
  }> {
    await this.initialize();

    // Check for short follow-up patterns
    const shortFollowUpPatterns = [
      /^(و|and|what about|ماذا عن)/i,
      /^[^\s]{1,15}\?$/,  // Short question
      /^(في|at|in)\s+\w+/i,  // Location reference
      /^(نفس|same|هذا|that)/i  // Reference word
    ];

    const isShortFollowUp = shortFollowUpPatterns.some(pattern => 
      pattern.test(currentMessage.trim())
    );

    if (isShortFollowUp && previousMessages.length > 0) {
      // High confidence of implicit reference
      return {
        hasImplicitReference: true,
        confidence: 0.9,
        possibleReference: previousMessages[previousMessages.length - 1]
      };
    }

    // If no previous context, check semantic similarity with last messages
    if (previousMessages.length === 0) {
      return {
        hasImplicitReference: false,
        confidence: 1.0
      };
    }

    // Compare with last message for semantic continuation
    const lastMessage = previousMessages[previousMessages.length - 1];
    const match = await this.compareSimilarity(currentMessage, lastMessage);

    return {
      hasImplicitReference: match.similarity > 0.5,
      confidence: match.similarity,
      possibleReference: match.similarity > 0.5 ? lastMessage : undefined
    };
  }

  /**
   * Check for contradictions between messages
   */
  async detectContradiction(
    statement1: string,
    statement2: string
  ): Promise<{
    isContradiction: boolean;
    confidence: number;
  }> {
    // Simple negation pattern matching (can be enhanced with NLI model)
    const negationPatterns = [
      /\b(no|not|never|لا|ليس|ما|مش)\b/i,
      /\b(but|however|لكن|بس)\b/i
    ];

    const hasNegation = negationPatterns.some(pattern => 
      pattern.test(statement2)
    );

    const similarity = await this.compareSimilarity(statement1, statement2);

    // If high similarity but contains negation = likely contradiction
    const isContradiction = hasNegation && similarity.similarity > 0.6;

    return {
      isContradiction,
      confidence: isContradiction ? 0.8 : 0.2
    };
  }

  /**
   * Prevent duplicate/repetitive responses
   */
  async detectResponseDuplication(
    newResponse: string,
    previousResponses: string[]
  ): Promise<{
    isDuplicate: boolean;
    similarResponse?: string;
    similarity?: number;
  }> {
    await this.initialize();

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
}

// Export singleton instance
const semanticAnalyzer = new SemanticAnalyzer();
export default semanticAnalyzer;
