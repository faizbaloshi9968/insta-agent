/**
 * Phrase Memory Manager
 * 
 * This module dynamically learns and stores user phrases and expressions,
 * particularly in Arabic/Khaleeji dialect, to make the chatbot's responses
 * sound more natural, localized, and personalized.
 */

import fs from 'fs';
import path from 'path';
import configManager from './agentConfigManager';

interface PhraseEntry {
  text: string;
  language: 'ar' | 'en' | 'mixed';
  frequency: number;
  firstSeen: number;
  lastSeen: number;
  category?: 'slang' | 'technical' | 'general' | 'gaming';
  dialect?: 'khaleeji' | 'omani' | 'egyptian' | 'levantine' | 'unknown';
}

interface PhraseMemory {
  phrases: Record<string, PhraseEntry>;
  stats: {
    totalPhrases: number;
    arabicPhrases: number;
    englishPhrases: number;
    lastUpdated: number;
    userCount: number;
  };
  users: Record<string, {
    id: string;
    favoriteExpressions: string[];
    lastInteraction: number;
    dialectPreference?: string;
  }>;
  version: string;
}

class PhraseMemoryManager {
  private memory: PhraseMemory;
  private readonly MEMORY_PATH: string;
  private readonly MAX_PHRASES: number = 500;
  private readonly MIN_PHRASE_LENGTH: number = 3;
  private readonly MAX_PHRASE_LENGTH: number = 30;
  private readonly MIN_FREQUENCY: number = 3; // Only adopt words after seeing them 3 times
  
  // Words to ignore (stopwords, common words, etc.)
  private readonly STOPWORDS: Record<string, string[]> = {
    ar: ['في', 'من', 'على', 'هو', 'هي', 'انت', 'انا', 'نحن', 'هم', 'ان', 'يا', 'و', 'ا', 'ال', 'كان', 'مع', 'عن'],
    en: ['the', 'a', 'an', 'and', 'or', 'but', 'for', 'in', 'on', 'at', 'by', 'to', 'of', 'with', 'without', 'is', 'am', 'are', 'was', 'were']
  };
  
  // Regular expressions for detecting phrase patterns
  private readonly PHRASE_PATTERNS: Record<string, RegExp[]> = {
    ar: [
      // Omani/Khaleeji expressions (2+ words)
      /[\u0600-\u06FF]+\s+[\u0600-\u06FF]+/g,
      // Common expressions with ما/يا/etc
      /ما\s+[\u0600-\u06FF]+|يا\s+[\u0600-\u06FF]+/g,
      // Greeting/response patterns
      /شلون[ك]?|شخبار[ك]?|حيا[ك]|وين[ك]?|شصاير|تمام|هلا والله|فديت[ك]?/g
    ],
    en: [
      // Gaming terms
      /\b(?:gg|build|setup|fps|gaming|rtx|asus|amd|nvidia|intel|cpu|gpu|ram|oc|overclock|monitor|keyboard|mouse|headset)\b/gi,
      // Slang/expressions (2+ words)
      /\b\w+\s+\w+\b/g
    ]
  };
  
  constructor() {
    this.MEMORY_PATH = path.join(process.cwd(), 'data', 'phrase_memory.json');
    this.loadMemory();
  }
  
  /**
   * Load phrase memory from file
   */
  private loadMemory(): void {
    try {
      if (fs.existsSync(this.MEMORY_PATH)) {
        const fileData = fs.readFileSync(this.MEMORY_PATH, 'utf-8');
        this.memory = JSON.parse(fileData);
        console.log(`[Phrase Memory] Loaded ${Object.keys(this.memory.phrases).length} phrases`);
      } else {
        // Initialize new memory
        this.memory = {
          phrases: {},
          stats: {
            totalPhrases: 0,
            arabicPhrases: 0,
            englishPhrases: 0,
            lastUpdated: Date.now(),
            userCount: 0
          },
          users: {},
          version: '1.0.0'
        };
        this.saveMemory();
        console.log('[Phrase Memory] Initialized new phrase memory');
      }
    } catch (error) {
      console.error('[Phrase Memory] Error loading phrase memory:', error);
      // Initialize new memory on error
      this.memory = {
        phrases: {},
        stats: {
          totalPhrases: 0,
          arabicPhrases: 0,
          englishPhrases: 0,
          lastUpdated: Date.now(),
          userCount: 0
        },
        users: {},
        version: '1.0.0'
      };
    }
  }
  
  /**
   * Save phrase memory to file
   */
  private saveMemory(): void {
    try {
      // Ensure directory exists
      const dir = path.dirname(this.MEMORY_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      
      // Update stats before saving
      this.memory.stats.totalPhrases = Object.keys(this.memory.phrases).length;
      this.memory.stats.lastUpdated = Date.now();
      this.memory.stats.arabicPhrases = Object.values(this.memory.phrases)
        .filter(phrase => phrase.language === 'ar').length;
      this.memory.stats.englishPhrases = Object.values(this.memory.phrases)
        .filter(phrase => phrase.language === 'en').length;
      this.memory.stats.userCount = Object.keys(this.memory.users).length;
      
      // Write to file
      fs.writeFileSync(this.MEMORY_PATH, JSON.stringify(this.memory, null, 2), 'utf-8');
    } catch (error) {
      console.error('[Phrase Memory] Error saving phrase memory:', error);
    }
  }
  
  /**
   * Detect the language of a text (simplified)
   */
  private detectLanguage(text: string): 'ar' | 'en' | 'mixed' {
    // Arabic Unicode ranges
    const arabicPattern = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
    
    // English pattern - basic Latin characters
    const englishPattern = /[a-zA-Z]/;
    
    const hasArabic = arabicPattern.test(text);
    const hasEnglish = englishPattern.test(text);
    
    if (hasArabic && hasEnglish) return 'mixed';
    if (hasArabic) return 'ar';
    return 'en';
  }
  
  /**
   * Detect dialect of Arabic text (simplified)
   */
  private detectDialect(text: string): 'khaleeji' | 'omani' | 'egyptian' | 'levantine' | 'unknown' {
    // Very simple dialect detection based on common words
    // In a real implementation, this would be more sophisticated
    
    const text_lower = text.toLowerCase();
    
    // Khaleeji/Omani markers
    const khaleej_markers = [
      'شلون', 'شخبار', 'وين', 'تبي', 'يبلا', 'فديت', 'عماه', 'خوش', 'صج', 'ترى'
    ];
    
    // Specific Omani markers (subset of Khaleeji with Omani specifics)
    const omani_markers = [
      'ما غالية', 'خوش', 'يبلا', 'غالي', 'حياك', 'ما بغيت', 'وايد', 'أبا', 'ما ييتي'
    ];
    
    // Egyptian markers
    const egyptian_markers = [
      'ازيك', 'عامل ايه', 'انت فين', 'ازاي', 'دلوقتي', 'بس كده', 'مش'
    ];
    
    // Levantine markers
    const levantine_markers = [
      'كيفك', 'شلونك', 'حكي', 'هيك', 'هلق', 'بدي', 'منيح', 'عم'
    ];
    
    // Check for specific dialect markers
    for (const marker of omani_markers) {
      if (text_lower.includes(marker)) return 'omani';
    }
    
    for (const marker of khaleej_markers) {
      if (text_lower.includes(marker)) return 'khaleeji';
    }
    
    for (const marker of egyptian_markers) {
      if (text_lower.includes(marker)) return 'egyptian';
    }
    
    for (const marker of levantine_markers) {
      if (text_lower.includes(marker)) return 'levantine';
    }
    
    // Default to unknown if no specific dialect detected
    return 'unknown';
  }
  
  /**
   * Check if a phrase should be ignored (stopword, too short, etc.)
   */
  private shouldIgnorePhrase(phrase: string, language: 'ar' | 'en' | 'mixed'): boolean {
    // Remove leading/trailing whitespace
    const cleanPhrase = phrase.trim();
    
    // Check length requirements
    if (
      cleanPhrase.length < this.MIN_PHRASE_LENGTH ||
      cleanPhrase.length > this.MAX_PHRASE_LENGTH
    ) {
      return true;
    }
    
    // Check if it's a URL
    if (/^https?:\/\/|www\.|\.com|\.net|\.org/.test(cleanPhrase)) {
      return true;
    }
    
    // Check if it's just numbers or symbols
    if (/^\d+$|^[^\w\u0600-\u06FF]+$/.test(cleanPhrase)) {
      return true;
    }
    
    // Check against stopwords
    const lang = language === 'mixed' ? 'ar' : language;
    if (this.STOPWORDS[lang] && this.STOPWORDS[lang].includes(cleanPhrase.toLowerCase())) {
      return true;
    }
    
    // If it passed all checks, don't ignore it
    return false;
  }
  
  /**
   * Extract interesting phrases from a message
   */
  private extractPhrases(message: string): string[] {
    const language = this.detectLanguage(message);
    const phrases: string[] = [];
    
    // Apply language-specific patterns
    const lang = language === 'mixed' ? ['ar', 'en'] : [language];
    
    lang.forEach(l => {
      const patterns = this.PHRASE_PATTERNS[l] || [];
      patterns.forEach(pattern => {
        const matches = message.match(pattern) || [];
        matches.forEach(match => {
          const phrase = match.trim();
          if (phrase && !this.shouldIgnorePhrase(phrase, language as 'ar' | 'en' | 'mixed')) {
            phrases.push(phrase);
          }
        });
      });
    });
    
    // Also split by space and check for individual words that might be interesting
    const words = message.split(/\s+/);
    words.forEach(word => {
      const wordLang = this.detectLanguage(word);
      if (!this.shouldIgnorePhrase(word, wordLang)) {
        phrases.push(word);
      }
    });
    
    // Use Array.from instead of spread operator for better compatibility
    return Array.from(new Set(phrases)); // Remove duplicates
  }
  
  /**
   * Add phrases from a user message
   */
  public addPhrasesFromMessage(userId: string, message: string): string[] {
    const phrases = this.extractPhrases(message);
    const newPhrases: string[] = [];
    const now = Date.now();
    
    // Register user if new
    if (!this.memory.users[userId]) {
      this.memory.users[userId] = {
        id: userId,
        favoriteExpressions: [],
        lastInteraction: now
      };
    } else {
      // Update last interaction time
      this.memory.users[userId].lastInteraction = now;
    }
    
    // Process each phrase
    phrases.forEach(phrase => {
      const language = this.detectLanguage(phrase);
      const cleanPhrase = phrase.trim().toLowerCase();
      
      // Skip if already exists, update frequency
      if (this.memory.phrases[cleanPhrase]) {
        this.memory.phrases[cleanPhrase].frequency++;
        this.memory.phrases[cleanPhrase].lastSeen = now;
      } else {
        // Add new phrase
        this.memory.phrases[cleanPhrase] = {
          text: phrase,
          language: language as 'ar' | 'en' | 'mixed',
          frequency: 1,
          firstSeen: now,
          lastSeen: now
        };
        
        // If Arabic, try to detect dialect
        if (language === 'ar') {
          this.memory.phrases[cleanPhrase].dialect = this.detectDialect(phrase);
        }
        
        // Attempt to categorize
        if (language === 'en' && /\b(?:game|gaming|play|fps|build|setup|rig)\b/i.test(phrase)) {
          this.memory.phrases[cleanPhrase].category = 'gaming';
        } else if (/\b(?:rtx|cpu|gpu|ram|ssd|monitor|keyboard|mouse|pc)\b/i.test(phrase)) {
          this.memory.phrases[cleanPhrase].category = 'technical';
        }
        
        newPhrases.push(phrase);
      }
      
      // Track if this is a user favorite expression
      if (
        this.memory.phrases[cleanPhrase].frequency >= this.MIN_FREQUENCY && 
        !this.memory.users[userId].favoriteExpressions.includes(cleanPhrase)
      ) {
        this.memory.users[userId].favoriteExpressions.push(cleanPhrase);
      }
    });
    
    // Limit memory size
    this.pruneMemoryIfNeeded();
    
    // Save changes
    if (newPhrases.length > 0) {
      this.saveMemory();
      console.log(`[Memory Update] Added: ${newPhrases.join(', ')}`);
    }
    
    return newPhrases;
  }
  
  /**
   * Prune memory if it exceeds the maximum size
   */
  private pruneMemoryIfNeeded(): void {
    const phraseCount = Object.keys(this.memory.phrases).length;
    
    if (phraseCount > this.MAX_PHRASES) {
      console.log(`[Phrase Memory] Pruning memory (${phraseCount} > ${this.MAX_PHRASES})`);
      
      // Sort phrases by frequency and last seen date
      const phrases = Object.entries(this.memory.phrases)
        .map(([key, value]) => ({ key, ...value }))
        .sort((a, b) => {
          // First by frequency (higher is better)
          const freqDiff = b.frequency - a.frequency;
          if (freqDiff !== 0) return freqDiff;
          
          // Then by recency (newer is better)
          return b.lastSeen - a.lastSeen;
        });
      
      // Keep only the top MAX_PHRASES
      const keepPhrases = phrases.slice(0, this.MAX_PHRASES);
      
      // Rebuild phrases object
      const newPhrases: Record<string, PhraseEntry> = {};
      keepPhrases.forEach(phrase => {
        newPhrases[phrase.key] = {
          text: phrase.text,
          language: phrase.language,
          frequency: phrase.frequency,
          firstSeen: phrase.firstSeen,
          lastSeen: phrase.lastSeen,
          category: phrase.category,
          dialect: phrase.dialect
        };
      });
      
      this.memory.phrases = newPhrases;
    }
  }
  
  /**
   * Get phrases for a user to include in the prompt
   */
  public getPhrasesForPrompt(userId: string, maxPhrases: number = 20): string[] {
    // Start with the user's favorite expressions if available
    let selectedPhrases: string[] = [];
    
    if (this.memory.users[userId]?.favoriteExpressions) {
      // Get user's own expressions first
      selectedPhrases = this.memory.users[userId].favoriteExpressions
        .map(key => this.memory.phrases[key]?.text || key)
        .slice(0, maxPhrases / 2);
    }
    
    // Fill remaining slots with general popular phrases
    const remainingSlots = maxPhrases - selectedPhrases.length;
    if (remainingSlots > 0) {
      // Get general frequent phrases that meet minimum frequency
      const frequentPhrases = Object.values(this.memory.phrases)
        .filter(p => p.frequency >= this.MIN_FREQUENCY)
        // Prioritize Omani/Khaleeji dialect phrases for Arabic
        .sort((a, b) => {
          // Prioritize Arabic Khaleeji/Omani phrases
          if (a.language === 'ar' && (a.dialect === 'khaleeji' || a.dialect === 'omani') &&
              (b.language !== 'ar' || (b.dialect !== 'khaleeji' && b.dialect !== 'omani'))) {
            return -1;
          }
          if (b.language === 'ar' && (b.dialect === 'khaleeji' || b.dialect === 'omani') &&
              (a.language !== 'ar' || (a.dialect !== 'khaleeji' && a.dialect !== 'omani'))) {
            return 1;
          }
          // Then by frequency
          return b.frequency - a.frequency;
        })
        .slice(0, remainingSlots)
        .map(p => p.text);
      
      // Use concat instead of spread for better compatibility
      selectedPhrases = selectedPhrases.concat(frequentPhrases);
    }
    
    return selectedPhrases;
  }
  
  /**
   * Generate prompt addition for adaptive phrases
   */
  public generatePromptAddition(userId: string): string {
    const phrases = this.getPhrasesForPrompt(userId);
    
    if (phrases.length === 0) {
      return "";
    }
    
    return `
Use these words or expressions naturally when appropriate (don't force them):
${phrases.join(', ')}

Remember to always maintain a Khaleeji Omani Arabic tone, even if user uses other dialects.
`;
  }
  
  /**
   * Export memory data for analysis or fine-tuning
   */
  public exportMemory(format: 'json' | 'csv' = 'json'): string {
    const exportPath = path.join(process.cwd(), 'data', `phrase_memory_export_${Date.now()}.${format}`);
    
    if (format === 'csv') {
      // Generate CSV
      const header = 'phrase,language,frequency,firstSeen,lastSeen,category,dialect\n';
      const rows = Object.values(this.memory.phrases).map(p => 
        `"${p.text.replace(/"/g, '""')}",${p.language},${p.frequency},${p.firstSeen},${p.lastSeen},${p.category || ''},${p.dialect || ''}`
      ).join('\n');
      
      fs.writeFileSync(exportPath, header + rows, 'utf-8');
    } else {
      // Default to JSON export
      fs.writeFileSync(exportPath, JSON.stringify(this.memory, null, 2), 'utf-8');
    }
    
    console.log(`[Phrase Memory] Exported to ${exportPath}`);
    return exportPath;
  }
  
  /**
   * Get statistics about the phrase memory
   */
  public getStats(): any {
    return {
      ...this.memory.stats,
      dialectBreakdown: this.getDialectBreakdown(),
      categoryBreakdown: this.getCategoryBreakdown(),
      topPhrases: this.getTopPhrases(10)
    };
  }
  
  /**
   * Get breakdown of phrases by dialect
   */
  private getDialectBreakdown(): Record<string, number> {
    const breakdown: Record<string, number> = {
      khaleeji: 0,
      omani: 0,
      egyptian: 0,
      levantine: 0,
      unknown: 0
    };
    
    Object.values(this.memory.phrases)
      .filter(p => p.language === 'ar')
      .forEach(p => {
        const dialect = p.dialect || 'unknown';
        breakdown[dialect] = (breakdown[dialect] || 0) + 1;
      });
    
    return breakdown;
  }
  
  /**
   * Get breakdown of phrases by category
   */
  private getCategoryBreakdown(): Record<string, number> {
    const breakdown: Record<string, number> = {
      slang: 0,
      technical: 0,
      gaming: 0,
      general: 0
    };
    
    Object.values(this.memory.phrases).forEach(p => {
      const category = p.category || 'general';
      breakdown[category] = (breakdown[category] || 0) + 1;
    });
    
    return breakdown;
  }
  
  /**
   * Get top phrases by frequency
   */
  private getTopPhrases(limit: number): Array<{text: string, frequency: number}> {
    return Object.values(this.memory.phrases)
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, limit)
      .map(p => ({ text: p.text, frequency: p.frequency }));
  }
}

// Export singleton instance
const phraseMemoryManager = new PhraseMemoryManager();
export default phraseMemoryManager;
