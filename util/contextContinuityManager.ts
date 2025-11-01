/**
 * Context Continuity Manager - Phase 3
 * 
 * Ensures smooth conversation flow by:
 * - Detecting topic shifts
 * - Managing reference resolution
 * - Tracking conversation threads
 * - Providing context summaries
 */

import enhancedConversationMemory, { Message } from './enhancedConversationMemory';

interface ContextSummary {
  hasActiveTopics: boolean;
  currentTopics: string[];
  canReferToPrevious: boolean;
  suggestedContext: string;
  conversationPhase: 'opening' | 'middle' | 'closing';
}

class ContextContinuityManager {
  /**
   * Analyze context continuity for current message
   */
  analyzeContext(userId: string, currentMessage: string): ContextSummary {
    const context = enhancedConversationMemory.getContext(userId);
    const stats = enhancedConversationMemory.getSessionStats(userId);

    // Determine conversation phase
    const conversationPhase = this.determinePhase(context.messageCount);

    // Check if can refer to previous messages
    const canReferToPrevious = context.recentMessages.length > 0;

    // Build context summary
    const suggestedContext = this.buildContextSummary(context, currentMessage);

    return {
      hasActiveTopics: context.currentTopics.length > 0,
      currentTopics: context.currentTopics,
      canReferToPrevious,
      suggestedContext,
      conversationPhase
    };
  }

  /**
   * Determine conversation phase
   */
  private determinePhase(messageCount: number): 'opening' | 'middle' | 'closing' {
    if (messageCount <= 2) return 'opening';
    if (messageCount >= 8) return 'closing';
    return 'middle';
  }

  /**
   * Build context summary for AI
   */
  private buildContextSummary(
    context: ReturnType<typeof enhancedConversationMemory.getContext>,
    currentMessage: string
  ): string {
    const parts: string[] = [];

    // Session info
    const sessionMinutes = Math.round(context.sessionDuration / 60000);
    parts.push(`Session: ${sessionMinutes} min, ${context.messageCount} messages`);

    // Active topics
    if (context.currentTopics.length > 0) {
      parts.push(`Topics: ${context.currentTopics.join(', ')}`);
    }

    // Sentiment
    if (context.sentiment !== 'neutral') {
      parts.push(`Mood: ${context.sentiment}`);
    }

    // Recent context
    if (context.recentMessages.length > 0) {
      const lastUserMsg = context.recentMessages
        .filter(m => m.role === 'user')
        .slice(-1)[0];
      
      if (lastUserMsg) {
        const preview = lastUserMsg.content.substring(0, 50);
        parts.push(`Previous: "${preview}..."`);
      }
    }

    return parts.join(' | ');
  }

  /**
   * Detect if message is a follow-up reference
   */
  detectFollowUpReference(userId: string, message: string): {
    isFollowUp: boolean;
    referencedTopic?: string;
    previousContext?: string;
  } {
    const context = enhancedConversationMemory.getContext(userId);

    // Check for short follow-up patterns
    const followUpPatterns = [
      /^(و|and|what about|how about)/i,
      /^(نفس|same|that|this)/i,
      /^[^\s]{1,20}\?$/,  // Short question
      /^(أيضاً|also|too|as well)/i
    ];

    const isFollowUp = followUpPatterns.some(pattern => pattern.test(message.trim()));

    if (!isFollowUp || context.recentMessages.length === 0) {
      return { isFollowUp: false };
    }

    // Find referenced topic
    const referencedTopic = context.currentTopics[0]; // Most recent topic

    // Get previous context
    const lastMessages = context.recentMessages.slice(-2);
    const previousContext = lastMessages
      .map(m => `${m.role}: ${m.content}`)
      .join('\n');

    return {
      isFollowUp: true,
      referencedTopic,
      previousContext
    };
  }

  /**
   * Check if conversation needs summary
   */
  needsSummary(userId: string): boolean {
    const stats = enhancedConversationMemory.getSessionStats(userId);
    
    if (!stats) return false;

    // Suggest summary if:
    // 1. More than 8 messages
    // 2. Multiple topics discussed
    const context = enhancedConversationMemory.getContext(userId);
    
    return stats.messageCount > 8 && context.currentTopics.length > 2;
  }

  /**
   * Generate conversation summary
   */
  generateSummary(userId: string): string {
    const context = enhancedConversationMemory.getContext(userId);
    const topicHistory = enhancedConversationMemory.getTopicHistory(userId);

    const summary: string[] = [];

    // Topics discussed
    if (topicHistory.length > 0) {
      const topicNames = topicHistory.map(t => t.topic).join(', ');
      summary.push(`Topics discussed: ${topicNames}`);
    }

    // Sentiment
    if (context.sentiment !== 'neutral') {
      summary.push(`Overall mood: ${context.sentiment}`);
    }

    // Key points from messages
    const userMessages = context.recentMessages
      .filter(m => m.role === 'user')
      .slice(-3);
    
    if (userMessages.length > 0) {
      summary.push('Recent inquiries:');
      userMessages.forEach((msg, i) => {
        const preview = msg.content.substring(0, 50);
        summary.push(`  ${i + 1}. ${preview}...`);
      });
    }

    return summary.join('\n');
  }

  /**
   * Check if topic shift occurred
   */
  detectTopicShift(userId: string, newMessage: string): {
    hasShifted: boolean;
    fromTopic?: string;
    toTopic?: string;
  } {
    const context = enhancedConversationMemory.getContext(userId);
    
    if (context.currentTopics.length === 0) {
      return { hasShifted: false };
    }

    // Extract topics from new message (simplified)
    const newTopics = this.extractTopicsSimple(newMessage);
    const currentTopics = context.currentTopics;

    // Check if new topics don't overlap with current
    const hasOverlap = newTopics.some(nt => currentTopics.includes(nt));

    if (!hasOverlap && newTopics.length > 0) {
      return {
        hasShifted: true,
        fromTopic: currentTopics[0],
        toTopic: newTopics[0]
      };
    }

    return { hasShifted: false };
  }

  /**
   * Simple topic extraction
   */
  private extractTopicsSimple(text: string): string[] {
    const topics: string[] = [];
    const lowerText = text.toLowerCase();

    const topicKeywords: Record<string, string[]> = {
      'laptop': ['laptop', 'لابتوب'],
      'gaming': ['gaming', 'قيمنق', 'rtx'],
      'delivery': ['delivery', 'توصيل'],
      'price': ['price', 'سعر'],
      'warranty': ['warranty', 'ضمان']
    };

    for (const [topic, keywords] of Object.entries(topicKeywords)) {
      if (keywords.some(k => lowerText.includes(k))) {
        topics.push(topic);
      }
    }

    return topics;
  }

  /**
   * Build context-aware system prompt addition
   */
  buildContextPrompt(userId: string): string {
    const context = enhancedConversationMemory.getContext(userId);
    const stats = enhancedConversationMemory.getSessionStats(userId);

    if (!stats || !stats.isActive) {
      return '';
    }

    const prompt: string[] = [];

    prompt.push('\n🔄 === CONVERSATION CONTEXT ===');

    // Session info
    const sessionMinutes = Math.round(context.sessionDuration / 60000);
    prompt.push(`This is message #${context.messageCount} in a ${sessionMinutes}-minute conversation.`);

    // Phase-specific guidance
    if (context.messageCount === 1) {
      prompt.push('⚠️ FIRST MESSAGE: Introduce yourself briefly as Haitham from MOBPC.');
    } else if (context.messageCount > 1) {
      prompt.push('⚠️ CONTINUING CONVERSATION: Do NOT introduce yourself again!');
    }

    // Active topics
    if (context.currentTopics.length > 0) {
      prompt.push(`\n📌 Active Topics: ${context.currentTopics.join(', ')}`);
      prompt.push('Reference these topics naturally in your response.');
    }

    // Recent context
    if (context.recentMessages.length > 0) {
      prompt.push('\n📜 Recent Exchange:');
      context.recentMessages.slice(-3).forEach((msg, i) => {
        const role = msg.role === 'user' ? 'Customer' : 'You';
        const preview = msg.content.substring(0, 80);
        prompt.push(`  ${i + 1}. ${role}: "${preview}"`);
      });
    }

    // Sentiment guidance
    if (context.sentiment === 'negative') {
      prompt.push('\n😔 Customer seems frustrated. Be extra empathetic and helpful.');
    } else if (context.sentiment === 'positive') {
      prompt.push('\n😊 Customer is positive. Match their enthusiasm!');
    }

    prompt.push('===========================\n');

    return prompt.join('\n');
  }
}

// Export singleton
const contextContinuityManager = new ContextContinuityManager();
export default contextContinuityManager;
export { ContextSummary };
