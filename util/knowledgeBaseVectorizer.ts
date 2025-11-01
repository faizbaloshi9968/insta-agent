/**
 * Knowledge Base Vectorizer - Phase 2
 * 
 * Indexes knowledge base with TF-IDF vectors for semantic search
 * Supports intent-linked responses and multi-language normalization
 */

import * as natural from 'natural';
import bilingualTokenizer from './bilingualTokenizer';

interface KnowledgeItem {
  id: string;
  question: string;
  answer: string;
  intent: string;
  keywords: string[];
  language: 'ar' | 'en' | 'both';
  category?: string;
  confidence?: number;
}

interface VectorizedKB {
  items: KnowledgeItem[];
  tfidf: natural.TfIdf;
  termIndex: Map<string, number[]>; // term -> item IDs
}

interface SearchResult {
  item: KnowledgeItem;
  score: number;
  matchedTerms: string[];
  reasoning: string;
}

class KnowledgeBaseVectorizer {
  private vectorizedKB: VectorizedKB | null = null;
  private readonly MIN_CONFIDENCE = 0.3; // Lowered for better recall

  /**
   * Build vector index from knowledge base
   */
  buildIndex(knowledgeItems: KnowledgeItem[]): void {
    console.log(`📚 Building vector index for ${knowledgeItems.length} knowledge items...`);

    const tfidf = new natural.TfIdf();
    const termIndex = new Map<string, number[]>();

    // Add all items to TF-IDF
    knowledgeItems.forEach((item, idx) => {
      // Combine question, keywords, and answer for better matching
      const combinedText = this.normalizeText(
        `${item.question} ${item.keywords.join(' ')} ${item.answer}`
      );
      
      tfidf.addDocument(combinedText);

      // Build term index for fast lookup
      const terms = this.tokenize(combinedText);
      terms.forEach(term => {
        if (!termIndex.has(term)) {
          termIndex.set(term, []);
        }
        termIndex.get(term)!.push(idx);
      });
    });

    this.vectorizedKB = {
      items: knowledgeItems,
      tfidf,
      termIndex
    };

    console.log(`✅ Vector index built with ${termIndex.size} unique terms`);
  }

  /**
   * Semantic search in knowledge base
   */
  search(
    query: string,
    intent?: string,
    topK: number = 5
  ): SearchResult[] {
    if (!this.vectorizedKB) {
      throw new Error('Knowledge base not indexed. Call buildIndex() first.');
    }

    const normalizedQuery = this.normalizeText(query);
    const queryLanguage = this.detectLanguage(query);

    // Get TF-IDF scores for query against all documents
    const scores: Array<{ idx: number; score: number; matchedTerms: Set<string> }> = [];
    
    this.vectorizedKB.tfidf.tfidfs(normalizedQuery, (idx, score) => {
      const item = this.vectorizedKB!.items[idx];
      
      // Language filter
      if (item.language !== 'both' && item.language !== queryLanguage) {
        return;
      }

      // Intent filter (if provided)
      if (intent && item.intent !== intent && item.intent !== 'general') {
        return;
      }

      // Find matched terms
      const queryTerms = this.tokenize(normalizedQuery);
      const matchedTerms = new Set<string>();
      
      queryTerms.forEach(term => {
        const itemIds = this.vectorizedKB!.termIndex.get(term) || [];
        if (itemIds.includes(idx)) {
          matchedTerms.add(term);
        }
      });

      // Calculate n-gram overlap score as fallback
      let ngramScore = 0;
      if (matchedTerms.size > 0) {
        const queryTermSet = new Set(queryTerms);
        const itemTerms = this.tokenize(item.question + ' ' + item.answer);
        const itemTermSet = new Set(itemTerms);
        
        // Jaccard similarity
        const intersection = new Set(
          Array.from(queryTermSet).filter(t => itemTermSet.has(t))
        );
        const union = new Set([...Array.from(queryTermSet), ...Array.from(itemTermSet)]);
        ngramScore = intersection.size / union.size;
      }

      // Use TF-IDF score if available, otherwise use n-gram score
      const finalScore = score > 0 ? score : ngramScore * 10; // Scale n-gram score

      if (finalScore > 0 || matchedTerms.size > 0) {
        scores.push({ idx, score: finalScore, matchedTerms });
      }
    });

    // Sort by score descending
    scores.sort((a, b) => b.score - a.score);

    // Build results with reasoning
    const results: SearchResult[] = scores.slice(0, topK).map(({ idx, score, matchedTerms }) => {
      const item = this.vectorizedKB!.items[idx];
      
      const reasoning = this.buildReasoning(
        query,
        item,
        score,
        Array.from(matchedTerms),
        intent
      );

      return {
        item,
        score,
        matchedTerms: Array.from(matchedTerms),
        reasoning
      };
    });

    return results;
  }

  /**
   * Find best match with confidence threshold
   */
  findBestMatch(
    query: string,
    intent?: string
  ): SearchResult | null {
    const results = this.search(query, intent, 3);
    
    if (results.length === 0) {
      return null;
    }

    const bestResult = results[0];
    
    // Check confidence threshold
    if (bestResult.score < this.MIN_CONFIDENCE) {
      return null;
    }

    return bestResult;
  }

  /**
   * Get items by intent
   */
  getByIntent(intent: string): KnowledgeItem[] {
    if (!this.vectorizedKB) {
      return [];
    }

    return this.vectorizedKB.items.filter(item => 
      item.intent === intent || item.intent === 'general'
    );
  }

  /**
   * Build reasoning/traceback for why this result was selected
   */
  private buildReasoning(
    query: string,
    item: KnowledgeItem,
    score: number,
    matchedTerms: string[],
    intent?: string
  ): string {
    const reasons: string[] = [];

    // TF-IDF score
    reasons.push(`TF-IDF score: ${score.toFixed(3)}`);

    // Matched terms
    if (matchedTerms.length > 0) {
      reasons.push(`Matched terms: ${matchedTerms.join(', ')}`);
    }

    // Intent match
    if (intent && item.intent === intent) {
      reasons.push(`Intent match: ${intent}`);
    }

    // Language match
    const queryLang = this.detectLanguage(query);
    if (item.language === queryLang || item.language === 'both') {
      reasons.push(`Language: ${queryLang === 'ar' ? 'Arabic' : 'English'}`);
    }

    // Category
    if (item.category) {
      reasons.push(`Category: ${item.category}`);
    }

    return reasons.join(' | ');
  }

  /**
   * Normalize query for multi-language support
   */
  normalizeQuery(query: string, targetLanguage?: 'ar' | 'en'): string {
    let normalized = this.normalizeText(query);

    // Add synonym expansion here if needed
    // For now, just normalize
    
    return normalized;
  }

  /**
   * Normalize text (remove punctuation, lowercase, etc.)
   */
  private normalizeText(text: string): string {
    let normalized = text
      .toLowerCase()
      .replace(/[^\w\s\u0600-\u06FF]/g, ' ') // Keep Arabic and Latin
      .replace(/\s+/g, ' ')
      .trim();
    
    // Normalize Arabic forms
    normalized = normalized
      .replace(/[أإآ]/g, 'ا') // Normalize alef variants
      .replace(/ى/g, 'ي')      // Normalize ya
      .replace(/ة/g, 'ه')      // Normalize taa marbouta
      .replace(/[\u064B-\u0652]/g, ''); // Remove diacritics
    
    return normalized;
  }

  /**
   * Tokenize text using bilingual tokenizer
   */
  private tokenize(text: string): string[] {
    return bilingualTokenizer.tokenize(text);
  }

  /**
   * Detect language
   */
  private detectLanguage(text: string): 'ar' | 'en' {
    const arabicPattern = /[\u0600-\u06FF]/;
    return arabicPattern.test(text) ? 'ar' : 'en';
  }

  /**
   * Get statistics about the knowledge base
   */
  getStats(): {
    totalItems: number;
    uniqueTerms: number;
    itemsByIntent: Record<string, number>;
    itemsByLanguage: Record<string, number>;
  } {
    if (!this.vectorizedKB) {
      return {
        totalItems: 0,
        uniqueTerms: 0,
        itemsByIntent: {},
        itemsByLanguage: {}
      };
    }

    const itemsByIntent: Record<string, number> = {};
    const itemsByLanguage: Record<string, number> = {};

    this.vectorizedKB.items.forEach(item => {
      // Count by intent
      itemsByIntent[item.intent] = (itemsByIntent[item.intent] || 0) + 1;
      
      // Count by language
      itemsByLanguage[item.language] = (itemsByLanguage[item.language] || 0) + 1;
    });

    return {
      totalItems: this.vectorizedKB.items.length,
      uniqueTerms: this.vectorizedKB.termIndex.size,
      itemsByIntent,
      itemsByLanguage
    };
  }

  /**
   * Add new item to knowledge base
   */
  addItem(item: KnowledgeItem): void {
    if (!this.vectorizedKB) {
      throw new Error('Knowledge base not initialized');
    }

    // Add to items array
    this.vectorizedKB.items.push(item);

    // Rebuild index (for production, use incremental indexing)
    this.buildIndex(this.vectorizedKB.items);
  }

  /**
   * Export knowledge base as JSON
   */
  export(): KnowledgeItem[] {
    if (!this.vectorizedKB) {
      return [];
    }
    return this.vectorizedKB.items;
  }
}

// Export singleton
const knowledgeBaseVectorizer = new KnowledgeBaseVectorizer();
export default knowledgeBaseVectorizer;
export { KnowledgeItem, SearchResult };
