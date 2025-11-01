/**
 * Language Detector
 * 
 * Provides utilities for detecting the language of user messages and
 * supporting the language behavior rules from the agent configuration.
 */

class LanguageDetector {
  /**
   * Detect the language of a message
   * This is a simple implementation - for production, consider using
   * a more robust library like franc or langdetect
   * 
   * @param message The message to analyze
   * @returns 'ar' for Arabic, 'en' for English, 'mixed' for mixed language
   */
  public detectLanguage(message: string): 'ar' | 'en' | 'mixed' {
    if (!message || message.trim().length === 0) return 'en';
    
    // Arabic Unicode ranges
    const arabicPattern = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
    
    // English pattern - basic Latin characters
    const englishPattern = /[a-zA-Z]/;
    
    const hasArabic = arabicPattern.test(message);
    const hasEnglish = englishPattern.test(message);
    
    if (hasArabic && hasEnglish) {
      // If message has both Arabic and English, determine dominant language
      const arabicCharCount = (message.match(arabicPattern) || []).length;
      const englishCharCount = (message.match(/[a-zA-Z]/g) || []).length;
      
      if (arabicCharCount > englishCharCount) return 'ar';
      if (englishCharCount > arabicCharCount) return 'en';
      return 'mixed';
    }
    
    if (hasArabic) return 'ar';
    return 'en';
  }
  
  /**
   * Check if a message contains Arabic script
   */
  public containsArabic(message: string): boolean {
    const arabicPattern = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
    return arabicPattern.test(message);
  }
  
  /**
   * Get the percentage of Arabic characters in a message
   */
  public getArabicPercentage(message: string): number {
    if (!message || message.length === 0) return 0;
    
    const arabicPattern = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;
    const arabicMatches = message.match(arabicPattern) || [];
    
    return (arabicMatches.length / message.length) * 100;
  }
  
  /**
   * Detect if message uses Arabic transliteration (Arabizi)
   * This is a basic implementation that looks for common patterns
   */
  public isArabizi(message: string): boolean {
    if (!message || message.length < 4) return false;
    
    // Common Arabizi patterns
    const arabiziPatterns = [
      /\b(sh|ch|gh|kh|th|dh|7|3|5|9|2)\b/i,  // Character combinations
      /\b(wa|ya|enta|ana|fi|min|ala|shukran|habibi|wallah|yalla|khalas|shlon|keef|salam)\b/i, // Common words
      /\b(3al|2in|7ob|7abibi|ma3|3an|7ata|2aki|3ayez|3ashan|7aga)\b/i  // Number substitutions
    ];
    
    return arabiziPatterns.some(pattern => pattern.test(message));
  }
  
  /**
   * Detect the dialect of Arabic message
   * This is a simplified implementation - real dialect detection requires more complex algorithms
   */
  public detectArabicDialect(message: string): string {
    if (!this.containsArabic(message)) return 'unknown';
    
    // Khaleeji/Gulf dialect indicators
    const khaleejWords = [
      'شلونك', 'شخبارك', 'مشتاق', 'وينك', 'بعد', 'هلا', 'شحالك',
      'يالله', 'والله', 'طال', 'عمرك', 'ترى', 'يب', 'فديتك'
    ];
    
    // Omani specific dialect words
    const omaniWords = [
      'شحالك', 'خوش', 'يبلا', 'غالي', 'حياك', 'ما بغيت',
      'وايد', 'أبا', 'سو', 'ما ييتي', 'سار'
    ];
    
    let khaleejMatches = 0;
    let omaniMatches = 0;
    
    for (const word of khaleejWords) {
      if (message.includes(word)) khaleejMatches++;
    }
    
    for (const word of omaniWords) {
      if (message.includes(word)) omaniMatches++;
    }
    
    if (omaniMatches > 0) return 'Omani';
    if (khaleejMatches > 0) return 'Khaleeji';
    
    return 'Standard Arabic';
  }
}

// Export a singleton instance
const languageDetector = new LanguageDetector();
export default languageDetector;
