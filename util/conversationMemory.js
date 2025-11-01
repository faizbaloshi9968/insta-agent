/**
 * Conversation Memory System with Dialect/Style Detection
 * 
 * Stores conversation history and detects customer communication patterns
 * to enable natural style matching in responses.
 */

class ConversationMemory {
  constructor() {
    // Store conversations by userId
    this.conversations = new Map();
    
    // Cleanup interval - remove inactive conversations after 30 minutes
    this.CLEANUP_INTERVAL = 30 * 60 * 1000; // 30 minutes
    this.MAX_MESSAGES = 10; // Keep last 10 messages
    
    // Start cleanup timer
    this.startCleanupTimer();
  }

  /**
   * Start automatic cleanup of old conversations
   */
  startCleanupTimer() {
    setInterval(() => {
      const now = Date.now();
      for (const [userId, data] of this.conversations.entries()) {
        if (now - data.lastActivity > this.CLEANUP_INTERVAL) {
          this.conversations.delete(userId);
          console.log(`🧹 Cleaned up inactive conversation for user: ${userId}`);
        }
      }
    }, this.CLEANUP_INTERVAL);
  }

  /**
   * Get or create conversation for a user
   * @param {string} userId - User identifier (session ID or phone number)
   * @returns {Object} Conversation data
   */
  getConversation(userId) {
    if (!this.conversations.has(userId)) {
      this.conversations.set(userId, {
        messages: [],
        lastActivity: Date.now(),
        detectedStyle: {
          language: null,
          dialect: null,
          formality: null,
          uses_emojis: false
        }
      });
    }
    
    const conversation = this.conversations.get(userId);
    conversation.lastActivity = Date.now();
    return conversation;
  }

  /**
   * Add a message to conversation history
   * @param {string} userId - User identifier
   * @param {string} role - 'user' or 'assistant'
   * @param {string} content - Message content
   */
  addMessage(userId, role, content) {
    const conversation = this.getConversation(userId);
    
    // Add message to history
    conversation.messages.push({
      role,
      content,
      timestamp: new Date().toISOString()
    });
    
    // Keep only last MAX_MESSAGES
    if (conversation.messages.length > this.MAX_MESSAGES) {
      conversation.messages = conversation.messages.slice(-this.MAX_MESSAGES);
    }
    
    // Update style detection if it's a user message
    if (role === 'user') {
      this.updateStyleDetection(userId, content);
    }
    
    return conversation;
  }

  /**
   * Detect language from text
   * @param {string} text - Text to analyze
   * @returns {string} 'arabic', 'english', or 'mixed'
   */
  detectLanguage(text) {
    const arabicPattern = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
    const englishPattern = /[a-zA-Z]/;
    
    const hasArabic = arabicPattern.test(text);
    const hasEnglish = englishPattern.test(text);
    
    if (hasArabic && !hasEnglish) return 'arabic';
    if (hasEnglish && !hasArabic) return 'english';
    if (hasArabic && hasEnglish) return 'mixed';
    return 'english'; // default
  }

  /**
   * Detect Arabic dialect from text
   * @param {string} text - Arabic text
   * @returns {string} Detected dialect
   */
  detectArabicDialect(text) {
    // Common dialect markers
    const dialectMarkers = {
      gulf: [
        'شخبارك', 'شلونك', 'وايد', 'چذي', 'شنو', 'اشلون',
        'زين', 'خوش', 'ما قصرت', 'تسلم', 'يالله', 'بعد',
        'شفيك', 'وين', 'ليش', 'شكثر', 'اكو', 'ماكو'
      ],
      omani: [
        'شحالك', 'كيف حالك', 'بالخير', 'إنزين', 'صح',
        'ما شاء الله', 'بارك الله', 'تفضل', 'علومك'
      ],
      egyptian: [
        'ازيك', 'عامل ايه', 'كده', 'خلاص', 'يعني',
        'بقى', 'دلوقتي', 'ليه', 'فين', 'ازاي', 'ايوه'
      ],
      levantine: [
        'كيفك', 'شو', 'هيك', 'ليش', 'وين', 'بدي',
        'معليش', 'يلا', 'منيح', 'كتير', 'هلأ', 'بس'
      ]
    };
    
    const lowerText = text.toLowerCase();
    const scores = {};
    
    // Count dialect markers
    for (const [dialect, markers] of Object.entries(dialectMarkers)) {
      scores[dialect] = 0;
      for (const marker of markers) {
        if (lowerText.includes(marker)) {
          scores[dialect]++;
        }
      }
    }
    
    // Find dialect with highest score
    let maxScore = 0;
    let detectedDialect = 'standard';
    
    for (const [dialect, score] of Object.entries(scores)) {
      if (score > maxScore) {
        maxScore = score;
        detectedDialect = dialect;
      }
    }
    
    return detectedDialect;
  }

  /**
   * Detect English style from text
   * @param {string} text - English text
   * @returns {string} Detected style
   */
  detectEnglishStyle(text) {
    const lowerText = text.toLowerCase();
    
    // British markers
    const britishMarkers = ['colour', 'favour', 'centre', 'whilst', 'cheers', 'mate', 'brilliant'];
    // American markers
    const americanMarkers = ['color', 'favor', 'center', 'awesome', 'cool', 'hey', 'yeah'];
    // Simple/casual markers
    const casualMarkers = ['u', 'ur', 'thx', 'pls', 'lol', 'btw', 'omg'];
    
    let britishScore = 0;
    let americanScore = 0;
    let casualScore = 0;
    
    britishMarkers.forEach(marker => {
      if (lowerText.includes(marker)) britishScore++;
    });
    
    americanMarkers.forEach(marker => {
      if (lowerText.includes(marker)) americanScore++;
    });
    
    casualMarkers.forEach(marker => {
      if (lowerText.includes(marker)) casualScore++;
    });
    
    if (casualScore > 0) return 'casual';
    if (britishScore > americanScore) return 'british';
    if (americanScore > 0) return 'american';
    return 'standard';
  }

  /**
   * Detect formality level from text
   * @param {string} text - Text to analyze
   * @param {string} language - Language of the text
   * @returns {string} 'formal', 'casual', or 'neutral'
   */
  detectFormality(text, language) {
    const lowerText = text.toLowerCase();
    
    if (language === 'arabic') {
      // Formal Arabic markers
      const formalMarkers = ['حضرتك', 'سيادتك', 'جنابك', 'من فضلك', 'لو سمحت', 'تفضل'];
      // Casual Arabic markers
      const casualMarkers = ['يا', 'والله', 'يخوي', 'حبيبي', 'يالله', 'خلاص'];
      
      let formalCount = 0;
      let casualCount = 0;
      
      formalMarkers.forEach(marker => {
        if (lowerText.includes(marker)) formalCount++;
      });
      
      casualMarkers.forEach(marker => {
        if (lowerText.includes(marker)) casualCount++;
      });
      
      if (formalCount > casualCount) return 'formal';
      if (casualCount > 0) return 'casual';
    } else {
      // English formality detection
      const formalMarkers = ['please', 'kindly', 'would', 'could', 'sir', 'madam', 'regards'];
      const casualMarkers = ['hey', 'hi', 'yeah', 'yep', 'nope', 'gonna', 'wanna', 'sup'];
      
      let formalCount = 0;
      let casualCount = 0;
      
      formalMarkers.forEach(marker => {
        if (lowerText.includes(marker)) formalCount++;
      });
      
      casualMarkers.forEach(marker => {
        if (lowerText.includes(marker)) casualCount++;
      });
      
      if (formalCount > casualCount) return 'formal';
      if (casualCount > 0) return 'casual';
    }
    
    return 'neutral';
  }

  /**
   * Check if text contains emojis
   * @param {string} text - Text to check
   * @returns {boolean} True if contains emojis
   */
  containsEmojis(text) {
    const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|[\u{1F900}-\u{1F9FF}]|[\u{1F600}-\u{1F64F}]|[\u{1F680}-\u{1F6FF}]/gu;
    return emojiRegex.test(text);
  }

  /**
   * Update style detection based on new message
   * @param {string} userId - User identifier
   * @param {string} message - User's message
   */
  updateStyleDetection(userId, message) {
    const conversation = this.getConversation(userId);
    const style = conversation.detectedStyle;
    
    // Detect language
    const language = this.detectLanguage(message);
    style.language = language;
    
    // Detect dialect/style based on language
    if (language === 'arabic') {
      style.dialect = this.detectArabicDialect(message);
    } else if (language === 'english') {
      style.dialect = this.detectEnglishStyle(message);
    } else {
      style.dialect = 'mixed';
    }
    
    // Detect formality
    style.formality = this.detectFormality(message, language);
    
    // Check for emojis
    style.uses_emojis = this.containsEmojis(message);
    
    console.log(`🎯 Style detected for ${userId}:`, style);
  }

  /**
   * Get conversation context for AI
   * @param {string} userId - User identifier
   * @returns {Object} Context object for AI
   */
  getContext(userId) {
    const conversation = this.getConversation(userId);
    
    return {
      conversationHistory: conversation.messages,
      detectedStyle: conversation.detectedStyle,
      messageCount: conversation.messages.length
    };
  }

  /**
   * Clear conversation for a user
   * @param {string} userId - User identifier
   */
  clearConversation(userId) {
    this.conversations.delete(userId);
    console.log(`🗑️ Cleared conversation for user: ${userId}`);
  }

  /**
   * Get all active conversations (for debugging)
   * @returns {Array} Array of user IDs with active conversations
   */
  getActiveUsers() {
    return Array.from(this.conversations.keys());
  }
}

// Export singleton instance
const conversationMemory = new ConversationMemory();
module.exports = conversationMemory;
