/**
 * Conversation Memory Manager
 * 
 * This module provides comprehensive conversation memory capabilities for the MOBPC Chat Agent,
 * allowing it to remember previous interactions, track topics, and refer back to them naturally.
 */

import fs from 'fs';
import path from 'path';
import configManager from './agentConfigManager';

// Define conversation memory interfaces
export interface ConversationMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  topics?: string[];
  entities?: Record<string, any>;
}

export interface UserPreference {
  type: string;
  value: any;
  confidence: number;
  timestamp: number;
  source: 'explicit' | 'inferred';
}

export interface UserEntity {
  type: string;
  value: any;
  timestamp: number;
  mentions: number;
}

export interface ConversationContext {
  userId: string;
  messages: ConversationMessage[];
  preferences: Record<string, UserPreference>;
  entities: Record<string, UserEntity>;
  topics: Record<string, { 
    count: number, 
    lastMentioned: number,
    related: string[]
  }>;
  firstInteraction: number;
  lastInteraction: number;
  totalInteractions: number;
  activeTopics: string[];
  conversationState: 'active' | 'idle' | 'ended' | 'reset';
  language: 'en' | 'ar' | 'mixed';
}

class ConversationMemory {
  private memoryStorage: Map<string, ConversationContext> = new Map();
  public readonly MEMORY_DIR: string;
  public readonly MEMORY_LIMIT: number;
  
  constructor() {
    // Get memory configuration from central config
    const memoryConfig = configManager.getSection('memory');
    this.MEMORY_LIMIT = 10; // Default to 10 messages as specified in the requirements
    
    // Set up memory directory
    this.MEMORY_DIR = path.join(process.cwd(), 'data', 'memory');
    if (!fs.existsSync(this.MEMORY_DIR)) {
      fs.mkdirSync(this.MEMORY_DIR, { recursive: true });
    }
  }
  
  /**
   * Load conversation memory for a user
   */
  public loadMemory(userId: string): ConversationContext {
    // Check if already in memory
    if (this.memoryStorage.has(userId)) {
      return this.memoryStorage.get(userId)!;
    }
    
    // Check if saved to disk
    const userMemoryPath = path.join(this.MEMORY_DIR, `${userId}.json`);
    if (fs.existsSync(userMemoryPath)) {
      try {
        const memoryData = JSON.parse(fs.readFileSync(userMemoryPath, 'utf-8'));
        this.memoryStorage.set(userId, memoryData);
        return memoryData;
      } catch (error) {
        console.error(`Failed to load memory for user ${userId}:`, error);
      }
    }
    
    // Create new memory context
    const newContext: ConversationContext = {
      userId,
      messages: [],
      preferences: {},
      entities: {},
      topics: {},
      firstInteraction: Date.now(),
      lastInteraction: Date.now(),
      totalInteractions: 0,
      activeTopics: [],
      conversationState: 'active',
      language: 'en'
    };
    
    this.memoryStorage.set(userId, newContext);
    return newContext;
  }
  
  /**
   * Save a user's conversation memory to disk
   */
  public saveMemory(userId: string): void {
    if (!this.memoryStorage.has(userId)) return;
    
    const context = this.memoryStorage.get(userId)!;
    const userMemoryPath = path.join(this.MEMORY_DIR, `${userId}.json`);
    
    try {
      fs.writeFileSync(userMemoryPath, JSON.stringify(context, null, 2));
    } catch (error) {
      console.error(`Failed to save memory for user ${userId}:`, error);
    }
  }
  
  /**
   * Add a message to the conversation memory
   */
  public addMessage(userId: string, message: Omit<ConversationMessage, 'timestamp'>): void {
    const context = this.loadMemory(userId);
    
    // Add timestamp if not provided
    const completeMessage: ConversationMessage = {
      ...message,
      timestamp: Date.now()
    };
    
    // Add the message to memory
    context.messages.push(completeMessage);
    
    // Limit memory size by removing oldest messages if needed
    if (context.messages.length > this.MEMORY_LIMIT) {
      context.messages = context.messages.slice(-this.MEMORY_LIMIT);
    }
    
    // Update conversation metadata
    context.lastInteraction = completeMessage.timestamp;
    context.totalInteractions++;
    
    // Process topics from user messages
    if (message.role === 'user' && message.topics && message.topics.length > 0) {
      this.processTopics(userId, message.topics);
    }
    
    // Save updated memory
    this.memoryStorage.set(userId, context);
    this.saveMemory(userId);
  }
  
  /**
   * Process and track topics mentioned by the user
   */
  private processTopics(userId: string, topics: string[]): void {
    const context = this.loadMemory(userId);
    const now = Date.now();
    
    // Update topics in memory
    topics.forEach(topic => {
      if (!context.topics[topic]) {
        context.topics[topic] = {
          count: 1,
          lastMentioned: now,
          related: []
        };
      } else {
        context.topics[topic].count++;
        context.topics[topic].lastMentioned = now;
      }
      
      // Link related topics
      topics.forEach(relatedTopic => {
        if (topic !== relatedTopic && 
            !context.topics[topic].related.includes(relatedTopic)) {
          context.topics[topic].related.push(relatedTopic);
        }
      });
    });
    
    // Update active topics (recency-based)
    context.activeTopics = Object.entries(context.topics)
      .sort((a, b) => b[1].lastMentioned - a[1].lastMentioned)
      .slice(0, 5)
      .map(entry => entry[0]);
    
    this.memoryStorage.set(userId, context);
  }
  
  /**
   * Add a user preference
   */
  public addPreference(
    userId: string, 
    type: string, 
    value: any, 
    source: 'explicit' | 'inferred' = 'inferred',
    confidence: number = 1.0
  ): void {
    const context = this.loadMemory(userId);
    
    context.preferences[type] = {
      type,
      value,
      confidence,
      timestamp: Date.now(),
      source
    };
    
    this.memoryStorage.set(userId, context);
    this.saveMemory(userId);
  }
  
  /**
   * Add an entity (e.g., product, brand) mentioned by the user
   */
  public addEntity(userId: string, type: string, value: any): void {
    const context = this.loadMemory(userId);
    const key = `${type}:${value}`;
    
    if (!context.entities[key]) {
      context.entities[key] = {
        type,
        value,
        timestamp: Date.now(),
        mentions: 1
      };
    } else {
      context.entities[key].mentions++;
      context.entities[key].timestamp = Date.now();
    }
    
    this.memoryStorage.set(userId, context);
    this.saveMemory(userId);
  }
  
  /**
   * Get recent conversation context for a user
   */
  public getRecentContext(userId: string): {
    messages: ConversationMessage[];
    activeTopics: string[];
    preferences: Record<string, UserPreference>;
  } {
    const context = this.loadMemory(userId);
    
    return {
      // Use slice() instead of spread for better compatibility
      messages: context.messages.slice(),
      // Use slice() instead of spread for better compatibility
      activeTopics: context.activeTopics.slice(),
      preferences: {...context.preferences}
    };
  }
  
  /**
   * Check if this is a conversation reset (long time since last message)
   */
  public isConversationReset(userId: string, resetThresholdHours: number = 24): boolean {
    const context = this.loadMemory(userId);
    
    if (context.messages.length === 0) {
      return false; // First message is not a reset
    }
    
    const hoursSinceLastMessage = 
      (Date.now() - context.lastInteraction) / (1000 * 60 * 60);
    
    return hoursSinceLastMessage >= resetThresholdHours;
  }
  
  /**
   * Mark conversation as reset
   */
  public markConversationReset(userId: string): void {
    const context = this.loadMemory(userId);
    context.conversationState = 'reset';
    this.memoryStorage.set(userId, context);
    this.saveMemory(userId);
  }
  
  /**
   * Generate a natural reference to a previous topic
   */
  public generateReference(userId: string): string | null {
    const context = this.loadMemory(userId);
    
    // Return null if no active topics or no messages
    if (context.activeTopics.length === 0 || context.messages.length === 0) {
      return null;
    }
    
    // Get most recent active topic
    const recentTopic = context.activeTopics[0];
    
    // Find references to products or preferences
    const references = [];
    
    // Check for budget references
    if (context.preferences.budget) {
      if (context.language === 'ar') {
        references.push(`ذكرت أن ميزانيتك حوالي ${context.preferences.budget.value} ريال عماني، صح؟`);
      } else {
        references.push(`You mentioned your budget is around ${context.preferences.budget.value} OMR, right?`);
      }
    }
    
    // Check for brand preferences
    for (const key in context.entities) {
      if (key.startsWith('brand:') && context.entities[key].mentions > 0) {
        const brand = context.entities[key].value;
        if (context.language === 'ar') {
          references.push(`قلت إنك تفضل ${brand} - تبي أعرض لك موديل آخر؟`);
        } else {
          references.push(`You said you liked ${brand} — want me to show you another model?`);
        }
        break; // Just use the first brand reference
      }
    }
    
    // Check for product interests
    if (recentTopic === 'gaming_pc' || 
        context.topics['gaming_pc']?.count > 0) {
      if (context.language === 'ar') {
        references.push(`ذكرت أنك تبحث عن كمبيوتر ألعاب، هل مازلت مهتم؟`);
      } else {
        references.push(`You mentioned you're looking for a gaming PC. Still interested in that?`);
      }
    }
    
    // Return a random reference if available
    if (references.length > 0) {
      return references[Math.floor(Math.random() * references.length)];
    }
    
    return null;
  }
  
  /**
   * Extract topics from a message
   */
  public extractTopics(message: string): string[] {
    // This is a basic implementation - in a real system, you would use
    // NLP techniques or AI to extract topics more accurately
    const topics: string[] = [];
    
    const topicKeywords: Record<string, string[]> = {
      'gaming_pc': ['gaming pc', 'gaming computer', 'gaming desktop', 'gaming build', 'gaming setup'],
      'graphics_card': ['gpu', 'graphics card', 'rtx', 'nvidia', 'amd', 'radeon'],
      'processor': ['cpu', 'processor', 'intel', 'amd', 'ryzen', 'core i7', 'core i9'],
      'monitor': ['monitor', 'display', 'screen', 'refresh rate'],
      'peripherals': ['keyboard', 'mouse', 'headset', 'headphone'],
      'budget': ['budget', 'price', 'cost', 'affordable', 'expensive', 'cheap']
    };
    
    // Check for each topic
    const messageLower = message.toLowerCase();
    Object.entries(topicKeywords).forEach(([topic, keywords]) => {
      if (keywords.some(keyword => messageLower.includes(keyword))) {
        topics.push(topic);
      }
    });
    
    return topics;
  }
  
  /**
   * Clean up old memories
   */
  public cleanupOldMemories(maxAgeDays: number = 30): void {
    const now = Date.now();
    const maxAgeMs = maxAgeDays * 24 * 60 * 60 * 1000;
    
    // Check all files in memory directory
    fs.readdirSync(this.MEMORY_DIR).forEach(file => {
      if (!file.endsWith('.json')) return;
      
      const filePath = path.join(this.MEMORY_DIR, file);
      try {
        const stats = fs.statSync(filePath);
        if (now - stats.mtimeMs > maxAgeMs) {
          // File is older than max age, delete it
          fs.unlinkSync(filePath);
          
          // Also remove from memory if loaded
          const userId = path.basename(file, '.json');
          if (this.memoryStorage.has(userId)) {
            this.memoryStorage.delete(userId);
          }
        }
      } catch (error) {
        console.error(`Error checking file ${file}:`, error);
      }
    });
  }
}

// Export singleton instance
const conversationMemory = new ConversationMemory();
export default conversationMemory;
