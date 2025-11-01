/**
 * Enhanced Conversation Memory - Phase 3
 * 
 * Advanced memory system with:
 * - Session tracking with decay
 * - Topic extraction and tracking
 * - Entity and sentiment storage
 * - Multi-turn context management
 * - Automatic cleanup and pruning
 */

interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  metadata?: {
    intent?: string;
    entities?: string[];
    sentiment?: 'positive' | 'negative' | 'neutral';
    confidence?: number;
  };
}

interface ConversationSession {
  userId: string;
  sessionId: string;
  messages: Message[];
  topics: TopicTracker[];
  lastActivity: Date;
  sessionStart: Date;
  metadata: {
    totalMessages: number;
    averageSentiment: number;
    primaryIntent: string | null;
    detectedLanguage: 'ar' | 'en' | 'mixed';
  };
}

interface TopicTracker {
  topic: string;
  firstMentioned: Date;
  lastMentioned: Date;
  mentions: number;
  relatedEntities: string[];
}

class EnhancedConversationMemory {
  private sessions: Map<string, ConversationSession> = new Map();
  private readonly MAX_MESSAGES = 10; // Keep last 10 messages per session
  private readonly SESSION_TIMEOUT = 5 * 60 * 1000; // 5 minutes
  private readonly CLEANUP_INTERVAL = 60 * 1000; // Check every minute
  private cleanupTimer: any = null;

  constructor() {
    this.startCleanupTimer();
    console.log('🧠 Enhanced Conversation Memory initialized');
  }

  /**
   * Get or create session for user
   */
  getSession(userId: string): ConversationSession {
    let session = this.sessions.get(userId);

    if (!session) {
      session = this.createNewSession(userId);
      this.sessions.set(userId, session);
      console.log(`📝 New session created for user: ${userId}`);
    } else {
      // Update last activity
      session.lastActivity = new Date();
    }

    return session;
  }

  /**
   * Create new session
   */
  private createNewSession(userId: string): ConversationSession {
    return {
      userId,
      sessionId: `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      messages: [],
      topics: [],
      lastActivity: new Date(),
      sessionStart: new Date(),
      metadata: {
        totalMessages: 0,
        averageSentiment: 0,
        primaryIntent: null,
        detectedLanguage: 'en'
      }
    };
  }

  /**
   * Add message to session
   */
  addMessage(
    userId: string,
    role: 'user' | 'assistant',
    content: string,
    metadata?: {
      intent?: string;
      entities?: string[];
      sentiment?: 'positive' | 'negative' | 'neutral';
      confidence?: number;
    }
  ): void {
    const session = this.getSession(userId);

    const message: Message = {
      role,
      content,
      timestamp: new Date(),
      metadata
    };

    // Add to messages
    session.messages.push(message);
    session.metadata.totalMessages++;

    // Prune old messages if exceeding limit
    if (session.messages.length > this.MAX_MESSAGES) {
      session.messages = session.messages.slice(-this.MAX_MESSAGES);
    }

    // Update metadata
    if (metadata) {
      this.updateSessionMetadata(session, metadata);
    }

    // Extract and track topics
    if (role === 'user') {
      this.extractAndTrackTopics(session, content);
    }

    console.log(`💬 Message added to session ${session.sessionId} (${session.messages.length} total)`);
  }

  /**
   * Update session metadata
   */
  private updateSessionMetadata(
    session: ConversationSession,
    metadata: {
      intent?: string;
      sentiment?: 'positive' | 'negative' | 'neutral';
    }
  ): void {
    // Track primary intent
    if (metadata.intent && !session.metadata.primaryIntent) {
      session.metadata.primaryIntent = metadata.intent;
    }

    // Update average sentiment
    if (metadata.sentiment) {
      const sentimentValue = metadata.sentiment === 'positive' ? 1 : 
                             metadata.sentiment === 'negative' ? -1 : 0;
      
      const currentAvg = session.metadata.averageSentiment;
      const totalMessages = session.metadata.totalMessages;
      
      session.metadata.averageSentiment = 
        (currentAvg * (totalMessages - 1) + sentimentValue) / totalMessages;
    }
  }

  /**
   * Extract and track topics from message
   */
  private extractAndTrackTopics(session: ConversationSession, content: string): void {
    // Simple topic extraction (can be enhanced with NLP)
    const topics = this.extractTopics(content);

    topics.forEach(topic => {
      const existingTopic = session.topics.find(t => t.topic === topic);

      if (existingTopic) {
        existingTopic.lastMentioned = new Date();
        existingTopic.mentions++;
      } else {
        session.topics.push({
          topic,
          firstMentioned: new Date(),
          lastMentioned: new Date(),
          mentions: 1,
          relatedEntities: []
        });
      }
    });

    // Limit topics to 5 most recent
    if (session.topics.length > 5) {
      session.topics = session.topics
        .sort((a, b) => b.lastMentioned.getTime() - a.lastMentioned.getTime())
        .slice(0, 5);
    }
  }

  /**
   * Extract topics from text
   */
  private extractTopics(text: string): string[] {
    const topics: string[] = [];
    const lowerText = text.toLowerCase();

    // Topic keywords mapping
    const topicMap: Record<string, string[]> = {
      'laptop': ['laptop', 'لابتوب', 'notebook', 'كمبيوتر محمول'],
      'gaming': ['gaming', 'game', 'قيمنق', 'العاب', 'rtx', 'gpu'],
      'pc': ['pc', 'computer', 'كمبيوتر', 'جهاز'],
      'delivery': ['delivery', 'shipping', 'توصيل', 'شحن'],
      'warranty': ['warranty', 'guarantee', 'ضمان', 'كفالة'],
      'price': ['price', 'cost', 'سعر', 'ثمن', 'كم'],
      'branch': ['branch', 'store', 'فرع', 'محل', 'khuwair', 'الخوير'],
      'payment': ['payment', 'pay', 'دفع', 'سداد', 'card', 'cash'],
      'support': ['support', 'help', 'دعم', 'مساعدة', 'repair', 'صيانة']
    };

    for (const [topic, keywords] of Object.entries(topicMap)) {
      if (keywords.some(keyword => lowerText.includes(keyword))) {
        topics.push(topic);
      }
    }

    return topics;
  }

  /**
   * Get conversation context for AI
   */
  getContext(userId: string): {
    recentMessages: Message[];
    currentTopics: string[];
    sessionDuration: number;
    messageCount: number;
    sentiment: string;
    primaryIntent: string | null;
  } {
    const session = this.getSession(userId);

    return {
      recentMessages: session.messages.slice(-5), // Last 5 messages
      currentTopics: session.topics.map(t => t.topic),
      sessionDuration: Date.now() - session.sessionStart.getTime(),
      messageCount: session.metadata.totalMessages,
      sentiment: this.getSentimentLabel(session.metadata.averageSentiment),
      primaryIntent: session.metadata.primaryIntent
    };
  }

  /**
   * Get sentiment label
   */
  private getSentimentLabel(value: number): string {
    if (value > 0.3) return 'positive';
    if (value < -0.3) return 'negative';
    return 'neutral';
  }

  /**
   * Check if topic is being discussed
   */
  isTopicActive(userId: string, topic: string): boolean {
    const session = this.sessions.get(userId);
    if (!session) return false;

    return session.topics.some(t => 
      t.topic === topic && 
      Date.now() - t.lastMentioned.getTime() < 2 * 60 * 1000 // Active if mentioned in last 2 minutes
    );
  }

  /**
   * Get topic history
   */
  getTopicHistory(userId: string): TopicTracker[] {
    const session = this.sessions.get(userId);
    return session?.topics || [];
  }

  /**
   * Clear session
   */
  clearSession(userId: string): void {
    this.sessions.delete(userId);
    console.log(`🗑️ Session cleared for user: ${userId}`);
  }

  /**
   * Start automatic cleanup timer
   */
  private startCleanupTimer(): void {
    this.cleanupTimer = setInterval(() => {
      this.cleanupExpiredSessions();
    }, this.CLEANUP_INTERVAL);
  }

  /**
   * Cleanup expired sessions
   */
  private cleanupExpiredSessions(): void {
    const now = Date.now();
    let cleanedCount = 0;

    for (const [userId, session] of this.sessions.entries()) {
      const timeSinceActivity = now - session.lastActivity.getTime();
      
      if (timeSinceActivity > this.SESSION_TIMEOUT) {
        this.sessions.delete(userId);
        cleanedCount++;
        console.log(`🧹 Expired session cleaned: ${userId} (idle ${Math.round(timeSinceActivity / 1000)}s)`);
      }
    }

    if (cleanedCount > 0) {
      console.log(`✨ Cleanup complete: ${cleanedCount} expired sessions removed`);
    }
  }

  /**
   * Get session statistics
   */
  getSessionStats(userId: string): {
    sessionAge: number;
    messageCount: number;
    topicsDiscussed: number;
    sentiment: string;
    isActive: boolean;
  } | null {
    const session = this.sessions.get(userId);
    if (!session) return null;

    const now = Date.now();
    const sessionAge = now - session.sessionStart.getTime();
    const timeSinceActivity = now - session.lastActivity.getTime();

    return {
      sessionAge,
      messageCount: session.metadata.totalMessages,
      topicsDiscussed: session.topics.length,
      sentiment: this.getSentimentLabel(session.metadata.averageSentiment),
      isActive: timeSinceActivity < this.SESSION_TIMEOUT
    };
  }

  /**
   * Get all active sessions
   */
  getActiveSessions(): string[] {
    const now = Date.now();
    const active: string[] = [];

    for (const [userId, session] of this.sessions.entries()) {
      if (now - session.lastActivity.getTime() < this.SESSION_TIMEOUT) {
        active.push(userId);
      }
    }

    return active;
  }

  /**
   * Export session for debugging
   */
  exportSession(userId: string): ConversationSession | null {
    return this.sessions.get(userId) || null;
  }

  /**
   * Get memory stats
   */
  getMemoryStats(): {
    totalSessions: number;
    activeSessions: number;
    totalMessages: number;
    averageSessionLength: number;
  } {
    const now = Date.now();
    let totalMessages = 0;
    let activeSessions = 0;
    let totalSessionLength = 0;

    for (const session of this.sessions.values()) {
      totalMessages += session.metadata.totalMessages;
      totalSessionLength += (now - session.sessionStart.getTime());
      
      if (now - session.lastActivity.getTime() < this.SESSION_TIMEOUT) {
        activeSessions++;
      }
    }

    return {
      totalSessions: this.sessions.size,
      activeSessions,
      totalMessages,
      averageSessionLength: this.sessions.size > 0 ? totalSessionLength / this.sessions.size : 0
    };
  }

  /**
   * Stop cleanup timer (for cleanup on shutdown)
   */
  shutdown(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
    console.log('🛑 Enhanced Conversation Memory shutdown');
  }
}

// Export singleton
const enhancedConversationMemory = new EnhancedConversationMemory();
export default enhancedConversationMemory;
export { Message, ConversationSession, TopicTracker };
