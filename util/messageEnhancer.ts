import conversationImprover from './conversationImprovement';

/**
 * MessageEnhancer helps process and improve outgoing bot messages
 * by applying improvisation principles and avoiding repetitive patterns
 */
class MessageEnhancer {
  private standardGreetings = [
    'Welcome to MOBPC!', 
    'How can I help you today?',
    'Hello! How can I assist you?',
    'Hi there! How can I help you?',
    'Welcome! How may I assist you?'
  ];
  
  private standardArabicGreetings = [
    'أهلا بك في MOBPC!',
    'كيف يمكنني مساعدتك اليوم؟',
    'مرحباً! كيف يمكنني مساعدتك؟',
    'أهلاً! كيف يمكنني خدمتك؟',
    'أهلا وسهلا! بماذا أستطيع مساعدتك؟'
  ];

  /**
   * Enhances a message by applying improvisation rules
   * @param userId The user ID for conversation tracking
   * @param message The original message text
   * @param isFirstMessage Whether this is the first message in conversation
   * @returns The enhanced message
   */
  public enhanceMessage(userId: string, message: string, isFirstMessage = false): string {
    // Detect language for processing
    const language = this.detectLanguage(message);
    
    // Record user interaction in memory
    const memory = conversationImprover.getOrCreateMemory(userId);
    memory.language = language;
    
    // Skip processing if message is very short
    if (message.length < 10) {
      return message;
    }
    
    let enhancedMessage = message;
    
    // Handle first message in conversation
    if (isFirstMessage || conversationImprover.shouldUseGreeting(userId)) {
      enhancedMessage = this.handleFirstMessage(userId, message, language);
    } else {
      // For follow-up messages, avoid repetitive phrases
      enhancedMessage = this.removeRepetitivePatterns(message, language);
    }
    
    // Update conversation memory
    conversationImprover.updateMemory(userId, {
      lastInteraction: Date.now(),
      messageCount: memory.messageCount + 1
    });
    
    return enhancedMessage;
  }
  
  /**
   * Handle first message in a conversation with user
   */
  private handleFirstMessage(userId: string, message: string, language: string): string {
    // If returning user, use contextual greeting
    const isReturningUser = conversationImprover.isReturningUser(userId);
    const memory = conversationImprover.getOrCreateMemory(userId);
    
    // Get appropriate greeting
    const greeting = conversationImprover.getSuitableGreeting({
      language,
      isReturningUser,
      timeOfDay: conversationImprover.getTimeOfDay(),
      previousTopics: memory.topicsDiscussed
    });
    
    // Track the greeting used
    conversationImprover.trackGreeting(userId, greeting);
    
    // For first-time users, use just the greeting
    if (!isReturningUser && memory.messageCount === 0) {
      return greeting;
    }
    
    // For returning users or follow-up messages, integrate greeting with message
    // First remove any standard greeting at the beginning of the message
    let cleanMessage = this.removeStandardGreetings(message, language);
    
    // Only use the greeting if it's not already containing a greeting
    if (cleanMessage === message) {
      return `${greeting} ${cleanMessage}`;
    }
    
    return cleanMessage;
  }
  
  /**
   * Remove standard repetitive greetings from message
   */
  private removeStandardGreetings(message: string, language: string): string {
    const greetings = language === 'ar' ? this.standardArabicGreetings : this.standardGreetings;
    
    let cleanMessage = message;
    greetings.forEach(greeting => {
      // Case-insensitive replacement of greetings at the start of message
      const regex = new RegExp(`^${greeting.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s,.!]*`, 'i');
      cleanMessage = cleanMessage.replace(regex, '');
    });
    
    // Trim any leading spaces left
    return cleanMessage.trim();
  }
  
  /**
   * Remove repetitive patterns that make the bot sound robotic
   */
  private removeRepetitivePatterns(message: string, language: string): string {
    let enhancedMessage = message;
    
    // Remove duplicate "How can I help you today?" type phrases
    const helpPhraseRegex = language === 'ar' 
      ? /كيف يمكنني مساعدتك|بماذا أستطيع المساعدة|هل هناك شيء آخر يمكنني مساعدتك به/gi
      : /how can I help|how may I assist|anything else I can help with|how can I assist/gi;
    
    if (helpPhraseRegex.test(enhancedMessage)) {
      enhancedMessage = enhancedMessage.replace(helpPhraseRegex, '');
    }
    
    // Clean up any resulting double punctuation or spaces
    enhancedMessage = enhancedMessage
      .replace(/\s+/g, ' ')
      .replace(/([.!?])\s*\1+/g, '$1')
      .replace(/\s+([.!?,;:])/g, '$1')
      .trim();
    
    // If we've removed too much, return the original
    if (enhancedMessage.length < 5 && message.length > 5) {
      return message;
    }
    
    return enhancedMessage;
  }
  
  /**
   * Simple language detection based on character set
   */
  private detectLanguage(text: string): string {
    // Check for Arabic characters
    const arabicPattern = /[\u0600-\u06FF]/;
    return arabicPattern.test(text) ? 'ar' : 'en';
  }
}

export default new MessageEnhancer();
