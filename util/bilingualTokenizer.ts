/**
 * Bilingual Tokenizer for Arabic and English
 * 
 * Solves the Arabic tokenization problem by using:
 * - Character n-grams for Arabic script
 * - Word tokenization for English/Latin script
 * - Mixed approach for bilingual text
 */

const natural = require('natural');

interface TokenizerOptions {
  ngramSize?: number;  // For Arabic character n-grams (default: 2)
  minTokenLength?: number;  // Minimum token length
  removeDiacritics?: boolean;  // Remove Arabic diacritics
}

class BilingualTokenizer {
  private wordTokenizer: any;
  private readonly defaultNgramSize = 2;

  constructor() {
    this.wordTokenizer = new natural.WordTokenizer();
  }

  /**
   * Tokenize text with bilingual support
   */
  tokenize(text: string, options: TokenizerOptions = {}): string[] {
    const ngramSize = options.ngramSize || this.defaultNgramSize;
    const minLength = options.minTokenLength || 1;
    const removeDiacritics = options.removeDiacritics !== false; // Default true

    // Normalize text
    let normalized = this.normalizeText(text, removeDiacritics);

    // Detect primary script
    const hasArabic = this.hasArabicScript(normalized);
    const hasLatin = this.hasLatinScript(normalized);

    let tokens: string[] = [];

    if (hasArabic && !hasLatin) {
      // Pure Arabic - use character n-grams
      tokens = this.tokenizeArabic(normalized, ngramSize);
    } else if (hasLatin && !hasArabic) {
      // Pure English - use word tokenization
      tokens = this.tokenizeEnglish(normalized);
    } else {
      // Mixed - use both approaches
      tokens = this.tokenizeMixed(normalized, ngramSize);
    }

    // Filter by minimum length
    tokens = tokens.filter(t => t.length >= minLength);

    // Remove duplicates while preserving order
    tokens = Array.from(new Set(tokens));

    return tokens;
  }

  /**
   * Normalize text for tokenization
   */
  private normalizeText(text: string, removeDiacritics: boolean): string {
    let normalized = text.toLowerCase();

    // Normalize Arabic characters
    normalized = normalized
      .replace(/[أإآ]/g, 'ا')  // Normalize alef variants
      .replace(/ى/g, 'ي')      // Normalize ya
      .replace(/ة/g, 'ه');      // Normalize taa marbouta

    // Remove Arabic diacritics if requested
    if (removeDiacritics) {
      normalized = normalized.replace(/[\u064B-\u0652]/g, '');
    }

    // Remove extra spaces
    normalized = normalized.replace(/\s+/g, ' ').trim();

    return normalized;
  }

  /**
   * Check if text contains Arabic script
   */
  private hasArabicScript(text: string): boolean {
    return /[\u0600-\u06FF]/.test(text);
  }

  /**
   * Check if text contains Latin script
   */
  private hasLatinScript(text: string): boolean {
    return /[a-zA-Z]/.test(text);
  }

  /**
   * Tokenize Arabic text using character n-grams
   */
  private tokenizeArabic(text: string, ngramSize: number): string[] {
    const tokens: string[] = [];

    // Extract Arabic characters only
    const arabicChars = text.match(/[\u0600-\u06FF]+/g) || [];

    for (const word of arabicChars) {
      // Add full word
      if (word.length >= 2) {
        tokens.push(word);
      }

      // Add character n-grams for better matching
      if (word.length >= ngramSize) {
        for (let i = 0; i <= word.length - ngramSize; i++) {
          const ngram = word.substring(i, i + ngramSize);
          tokens.push(ngram);
        }
      }

      // Add trigrams for longer words
      if (word.length >= 3) {
        for (let i = 0; i <= word.length - 3; i++) {
          const trigram = word.substring(i, i + 3);
          tokens.push(trigram);
        }
      }
    }

    return tokens;
  }

  /**
   * Tokenize English text using word tokenization
   */
  private tokenizeEnglish(text: string): string[] {
    const tokens = this.wordTokenizer.tokenize(text) || [];
    return tokens.map((t: string) => t.toLowerCase());
  }

  /**
   * Tokenize mixed Arabic-English text
   */
  private tokenizeMixed(text: string, ngramSize: number): string[] {
    const tokens: string[] = [];

    // Split into segments
    const segments = text.split(/\s+/);

    for (const segment of segments) {
      if (this.hasArabicScript(segment)) {
        // Arabic segment - use n-grams
        tokens.push(...this.tokenizeArabic(segment, ngramSize));
      } else if (this.hasLatinScript(segment)) {
        // English segment - use word tokenization
        const cleanSegment = segment.replace(/[^\w]/g, '');
        if (cleanSegment) {
          tokens.push(cleanSegment.toLowerCase());
        }
      }
    }

    return tokens;
  }

  /**
   * Extract keywords from text (combination of words and important n-grams)
   */
  extractKeywords(text: string, topN: number = 10): string[] {
    const tokens = this.tokenize(text);

    // Count token frequency
    const frequency = new Map<string, number>();
    for (const token of tokens) {
      frequency.set(token, (frequency.get(token) || 0) + 1);
    }

    // Sort by frequency and take top N
    const sorted = Array.from(frequency.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, topN)
      .map(([token]) => token);

    return sorted;
  }

  /**
   * Calculate similarity between two texts using token overlap
   */
  calculateSimilarity(text1: string, text2: string): number {
    const tokens1 = new Set(this.tokenize(text1));
    const tokens2 = new Set(this.tokenize(text2));

    if (tokens1.size === 0 || tokens2.size === 0) {
      return 0;
    }

    // Calculate Jaccard similarity
    const intersection = new Set(
      Array.from(tokens1).filter(t => tokens2.has(t))
    );

    const union = new Set([...Array.from(tokens1), ...Array.from(tokens2)]);

    return intersection.size / union.size;
  }

  /**
   * Test tokenizer with sample text
   */
  test(): void {
    console.log('\n🧪 Testing Bilingual Tokenizer...\n');

    const testCases = [
      { text: 'عندكم توصيل؟', lang: 'Arabic' },
      { text: 'What is your warranty policy?', lang: 'English' },
      { text: 'تقدرون تجمعون لي كمبيوتر gaming؟', lang: 'Mixed' },
      { text: 'ما هي ساعات العمل؟', lang: 'Arabic' },
      { text: 'Do you offer delivery?', lang: 'English' }
    ];

    for (const testCase of testCases) {
      const tokens = this.tokenize(testCase.text);
      console.log(`${testCase.lang}: "${testCase.text}"`);
      console.log(`   Tokens (${tokens.length}): ${tokens.slice(0, 10).join(', ')}`);
      console.log();
    }

    console.log('✅ Tokenizer test complete\n');
  }
}

// Export singleton
const bilingualTokenizer = new BilingualTokenizer();
export default bilingualTokenizer;
export { BilingualTokenizer, TokenizerOptions };
