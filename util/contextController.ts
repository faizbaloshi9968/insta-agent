/**
 * Context Controller
 * 
 * This module handles the extraction of topics, entities, and context from conversations,
 * and provides methods to naturally refer back to previous topics in a conversation.
 */

import conversationMemory, { ConversationMessage } from './conversationMemory';
import languageDetector from './languageDetector';
import configManager from './agentConfigManager';

interface MessageContext {
  topics: string[];
  entities: Record<string, any>;
  reference: string | null;
  isReset: boolean;
  language: 'en' | 'ar' | 'mixed';
}

interface EntityRule {
  type: string;
  patterns: RegExp[];
  extractor: (match: RegExpMatchArray, message: string) => any;
}

class ContextController {
  private entityRules: EntityRule[] = [
    {
      type: 'budget',
      patterns: [
        /(\d+)\s*(omr|OMR|r\.?o\.?|ريال|ر\.ع)/i,
        /budget.*?(\d+)/i,
        /ميزانية.*?(\d+)/i,
        /(\d+).*?budget/i
      ],
      extractor: match => parseInt(match[1], 10)
    },
    {
      type: 'brand',
      patterns: [
        /(asus|acer|dell|hp|lenovo|msi|alienware|razer|corsair|logitech|nvidia|amd|intel)/i,
        /(ايسوس|ايسر|ديل|اتش بي|لينوفو|ام اس اي|الينوير|ريزر|كورسير|لوجيتك|انفيديا|ايه ام دي|انتل)/i
      ],
      extractor: match => match[1]
    },
    {
      type: 'product',
      patterns: [
        /(gaming pc|gaming laptop|monitor|keyboard|mouse|headset|rtx \d+|graphics card|processor)/i,
        /(كمبيوتر العاب|لابتوب العاب|شاشة|لوحة مفاتيح|ماوس|سماعة|كرت شاشة|معالج)/i
      ],
      extractor: match => match[1]
    }
  ];

  /**
   * Process a new message and extract context
   */
  public processMessage(userId: string, message: string, role: 'user' | 'assistant' | 'system' = 'user'): MessageContext {
    // Detect language
    const detectedLanguage = languageDetector.detectLanguage(message);
    const language = detectedLanguage === 'mixed' ? 'en' : detectedLanguage;
    
    // Extract topics from message
    const topics = this.extractTopics(message);
    
    // Extract entities from message
    const entities = this.extractEntities(message);
    
    // Check if this is a conversation reset
    const isReset = conversationMemory.isConversationReset(userId);
    if (isReset) {
      conversationMemory.markConversationReset(userId);
    }
    
    // Add message to memory
    conversationMemory.addMessage(userId, {
      role,
      content: message,
      topics
    });
    
    // Add extracted entities to memory
    for (const [type, value] of Object.entries(entities)) {
      conversationMemory.addEntity(userId, type, value);
    }
    
    // Generate reference to previous topics
    const reference = role === 'user' ? conversationMemory.generateReference(userId) : null;
    
    return {
      topics,
      entities,
      reference,
      isReset,
      language: language as 'en' | 'ar' | 'mixed'
    };
  }
  
  /**
   * Extract topics from a message
   */
  public extractTopics(message: string): string[] {
    return conversationMemory.extractTopics(message);
  }
  
  /**
   * Extract entities (products, brands, budget) from a message
   */
  private extractEntities(message: string): Record<string, any> {
    const entities: Record<string, any> = {};
    
    // Apply each entity rule
    this.entityRules.forEach(rule => {
      rule.patterns.forEach(pattern => {
        const match = message.match(pattern);
        if (match) {
          const value = rule.extractor(match, message);
          entities[rule.type] = value;
        }
      });
    });
    
    return entities;
  }
  
  /**
   * Get appropriate greeting based on conversation state
   */
  public getGreeting(userId: string, language: 'en' | 'ar' = 'en'): string {
    // Check if this is a reset conversation
    const isReset = conversationMemory.isConversationReset(userId);
    const context = conversationMemory.getRecentContext(userId);
    
    if (isReset) {
      // For reset conversations, acknowledge the return
      if (language === 'ar') {
        return 'هلا والله! شخبارك؟ رجعت تبحث عن شي جديد؟';
      } else {
        return 'Hey there! Welcome back. Looking for something new today?';
      }
    } else if (context.messages.length === 0) {
      // First ever interaction
      if (language === 'ar') {
        return 'أهلاً وسهلاً في MOBPC! كيف أقدر أساعدك؟';
      } else {
        return 'Hey there! Welcome to MOBPC! How can I help you today?';
      }
    } else {
      // Regular follow-up, no need for greeting
      return '';
    }
  }
  
  /**
   * Format a response with appropriate reference to previous topics if relevant
   */
  public formatResponseWithContext(userId: string, response: string, userMessage: string): string {
    const context = this.processMessage(userId, userMessage);
    
    // If this is a reset, add a greeting
    if (context.isReset) {
      // Convert mixed language to default 'en' to avoid type error
      const language = context.language === 'mixed' ? 'en' : context.language;
      const greeting = this.getGreeting(userId, language);
      if (greeting) {
        return `${greeting} ${response}`;
      }
    }
    
    // If there's a relevant reference to previous topics, include it
    if (context.reference && Math.random() > 0.5) { // Only add references sometimes
      // If the reference is a question and the response is also a question,
      // avoid having two questions by removing the question from the response
      if (context.reference.endsWith('?') && response.includes('?')) {
        // Replace the question in the response with the reference
        const parts = response.split('?');
        if (parts.length > 1) {
          return `${context.reference} ${parts[1].trim()}`;
        }
      }
      
      // Add the reference to the beginning of the response
      return `${context.reference} ${response}`;
    }
    
    return response;
  }
  
  /**
   * Generate a summary of what we know about the user
   */
  public generateContextSummary(userId: string): string {
    const context = conversationMemory.getRecentContext(userId);
    const memory = conversationMemory.loadMemory(userId);
    
    let summary = `User ${userId}: `;
    
    // Add active topics
    if (context.activeTopics.length > 0) {
      summary += `Interested in: ${context.activeTopics.join(', ')}. `;
    }
    
    // Add preferences
    const preferences = Object.values(context.preferences);
    if (preferences.length > 0) {
      summary += 'Preferences: ';
      preferences.forEach((pref, i) => {
        summary += `${pref.type}: ${pref.value}`;
        if (i < preferences.length - 1) summary += ', ';
      });
      summary += '. ';
    }
    
    // Add conversation state
    summary += `State: ${memory.conversationState}. `;
    summary += `Language: ${memory.language}. `;
    summary += `Total interactions: ${memory.totalInteractions}. `;
    
    // Add recent message count
    summary += `Recent messages: ${context.messages.length}`;
    
    return summary;
  }
  
  /**
   * Check if we should include a natural reference to previous context
   */
  public shouldIncludeReference(message: string): boolean {
    // Avoid adding references to very short messages or questions
    if (message.length < 10) return false;
    if (message.includes('?')) return false;
    
    // About 30% of messages should include references to create natural flow
    return Math.random() < 0.3;
  }
}

// Export a singleton instance
const contextController = new ContextController();
export default contextController;
