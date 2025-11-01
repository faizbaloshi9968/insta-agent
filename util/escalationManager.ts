/**
 * Escalation Manager - Phase 4
 * 
 * Manages escalation to human agents:
 * - Tracks escalation attempts
 * - Generates handoff messages
 * - Manages escalation queue
 * - Provides context to human agents
 */

import enhancedConversationMemory from './enhancedConversationMemory';
import { RoutingDecision } from './smartRouter';

interface EscalationRecord {
  userId: string;
  escalationId: string;
  timestamp: Date;
  reason: string;
  routingDecision: RoutingDecision;
  conversationSummary: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'assigned' | 'resolved' | 'cancelled';
  assignedAgent?: string;
  resolvedAt?: Date;
  resolutionNotes?: string;
}

interface HandoffMessage {
  toCustomer: string;  // Message to send to customer
  toAgent: string;     // Context for human agent
  priority: 'low' | 'medium' | 'high' | 'critical';
  suggestedActions: string[];
}

class EscalationManager {
  private escalations: Map<string, EscalationRecord[]> = new Map();
  private escalationQueue: EscalationRecord[] = [];

  /**
   * Create escalation and generate handoff messages
   */
  async createEscalation(
    userId: string,
    routingDecision: RoutingDecision,
    reason: string
  ): Promise<HandoffMessage> {
    
    const escalationId = `ESC-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    // Get conversation context
    const conversationContext = enhancedConversationMemory.getContext(userId);
    const sessionStats = enhancedConversationMemory.getSessionStats(userId);

    // Build conversation summary
    const conversationSummary = this.buildConversationSummary(
      conversationContext,
      sessionStats
    );

    // Create escalation record
    const escalation: EscalationRecord = {
      userId,
      escalationId,
      timestamp: new Date(),
      reason,
      routingDecision,
      conversationSummary,
      priority: routingDecision.urgency,
      status: 'pending'
    };

    // Store escalation
    const userEscalations = this.escalations.get(userId) || [];
    userEscalations.push(escalation);
    this.escalations.set(userId, userEscalations);

    // Add to queue
    this.escalationQueue.push(escalation);
    this.sortQueue();

    console.log(`📞 Escalation created: ${escalationId} (Priority: ${escalation.priority})`);

    // Generate handoff messages
    return this.generateHandoffMessages(escalation, conversationContext);
  }

  /**
   * Build conversation summary for human agent
   */
  private buildConversationSummary(
    context: any,
    stats: any
  ): string {
    
    const summary: string[] = [];

    // Session info
    if (stats) {
      summary.push(`Session: ${Math.round(stats.sessionAge / 1000 / 60)} minutes`);
      summary.push(`Messages: ${stats.messageCount}`);
      summary.push(`Topics: ${stats.topicsDiscussed}`);
      summary.push(`Sentiment: ${stats.sentiment}`);
    }

    // Active topics
    if (context.currentTopics && context.currentTopics.length > 0) {
      summary.push(`\nTopics discussed: ${context.currentTopics.join(', ')}`);
    }

    // Recent messages
    if (context.recentMessages && context.recentMessages.length > 0) {
      summary.push('\nRecent conversation:');
      context.recentMessages.slice(-5).forEach((msg: any) => {
        const role = msg.role === 'user' ? 'Customer' : 'Bot';
        const preview = msg.content.substring(0, 100);
        summary.push(`  ${role}: "${preview}${msg.content.length > 100 ? '...' : ''}"`);
      });
    }

    return summary.join('\n');
  }

  /**
   * Generate handoff messages for customer and agent
   */
  private generateHandoffMessages(
    escalation: EscalationRecord,
    context: any
  ): HandoffMessage {
    
    const language = this.detectLanguage(context);

    // Message to customer
    const toCustomer = language === 'ar'
      ? this.getArabicHandoffMessage(escalation)
      : this.getEnglishHandoffMessage(escalation);

    // Context for human agent
    const toAgent = this.getAgentBriefing(escalation, context);

    // Suggested actions for agent
    const suggestedActions = this.getSuggestedActions(escalation);

    return {
      toCustomer,
      toAgent,
      priority: escalation.priority,
      suggestedActions
    };
  }

  /**
   * Get English handoff message
   */
  private getEnglishHandoffMessage(escalation: EscalationRecord): string {
    const { priority, routingDecision } = escalation;

    if (priority === 'critical' || priority === 'high') {
      return "I understand this is urgent. Let me connect you with one of our specialists who can help you right away. Please hold for a moment...";
    }

    if (routingDecision.category === 'complaint') {
      return "I sincerely apologize for the inconvenience. Let me transfer you to a senior team member who can address your concerns properly and find the best solution for you.";
    }

    if (routingDecision.category === 'sales_consultation') {
      return "This requires detailed consultation. Let me connect you with one of our sales specialists who can provide expert guidance tailored to your needs.";
    }

    if (routingDecision.category === 'technical_support') {
      return "Let me connect you with our technical support team who can diagnose and resolve this issue for you. One moment please...";
    }

    return "To better assist you, I'm connecting you with one of our team members. They'll be with you shortly!";
  }

  /**
   * Get Arabic handoff message
   */
  private getArabicHandoffMessage(escalation: EscalationRecord): string {
    const { priority, routingDecision } = escalation;

    if (priority === 'critical' || priority === 'high') {
      return "أفهم أن الموضوع عاجل. خليني أحولك لأحد المختصين اللي يقدر يساعدك فوراً. لحظة من فضلك...";
    }

    if (routingDecision.category === 'complaint') {
      return "أعتذر بشدة عن الإزعاج. خليني أحولك لأحد المسؤولين اللي يقدر يحل الموضوع بشكل صحيح ويلاقي لك أفضل حل.";
    }

    if (routingDecision.category === 'sales_consultation') {
      return "هذا الموضوع يحتاج استشارة تفصيلية. خليني أحولك لأحد مختصي المبيعات اللي يقدر يعطيك نصائح متخصصة حسب احتياجاتك.";
    }

    if (routingDecision.category === 'technical_support') {
      return "خليني أحولك لفريق الدعم الفني اللي يقدر يشخص المشكلة ويحلها لك. لحظة من فضلك...";
    }

    return "عشان أقدر أساعدك بشكل أفضل، خليني أحولك لأحد الزملاء. بيكون معاك بعد شوي!";
  }

  /**
   * Get agent briefing
   */
  private getAgentBriefing(
    escalation: EscalationRecord,
    context: any
  ): string {
    
    const briefing: string[] = [];

    briefing.push('=== ESCALATION BRIEFING ===');
    briefing.push(`ID: ${escalation.escalationId}`);
    briefing.push(`Priority: ${escalation.priority.toUpperCase()}`);
    briefing.push(`Category: ${escalation.routingDecision.category}`);
    briefing.push(`Urgency: ${escalation.routingDecision.urgency}`);
    briefing.push(`Reason: ${escalation.reason}`);
    briefing.push('');

    briefing.push('CONVERSATION CONTEXT:');
    briefing.push(escalation.conversationSummary);
    briefing.push('');

    // Add routing reasoning
    briefing.push('ROUTING DECISION:');
    briefing.push(escalation.routingDecision.reasoning);
    briefing.push('');

    // Customer sentiment
    if (context.sentiment) {
      briefing.push(`Customer Sentiment: ${context.sentiment.toUpperCase()}`);
      if (context.sentiment === 'negative') {
        briefing.push('⚠️ Customer may be frustrated - Handle with extra care!');
      }
    }

    return briefing.join('\n');
  }

  /**
   * Get suggested actions for agent
   */
  private getSuggestedActions(escalation: EscalationRecord): string[] {
    const actions: string[] = [];
    const { category, urgency } = escalation.routingDecision;

    if (urgency === 'critical' || urgency === 'high') {
      actions.push('Respond within 2 minutes');
      actions.push('Prioritize resolution over documentation');
    }

    if (category === 'complaint') {
      actions.push('Acknowledge the issue and apologize');
      actions.push('Offer concrete solution or compensation');
      actions.push('Follow up after resolution');
    }

    if (category === 'technical_support') {
      actions.push('Ask for specific error details');
      actions.push('Check warranty status');
      actions.push('Offer remote assistance if applicable');
    }

    if (category === 'sales_consultation') {
      actions.push('Understand customer requirements thoroughly');
      actions.push('Provide multiple options with comparisons');
      actions.push('Discuss budget and financing options');
    }

    if (category === 'order_management') {
      actions.push('Verify order details');
      actions.push('Check delivery status');
      actions.push('Provide tracking information');
    }

    return actions;
  }

  /**
   * Detect language from context
   */
  private detectLanguage(context: any): 'ar' | 'en' {
    if (!context.recentMessages || context.recentMessages.length === 0) {
      return 'en';
    }

    const lastUserMessage = context.recentMessages
      .filter((m: any) => m.role === 'user')
      .slice(-1)[0];

    if (!lastUserMessage) {
      return 'en';
    }

    return /[\u0600-\u06FF]/.test(lastUserMessage.content) ? 'ar' : 'en';
  }

  /**
   * Check if user should be offered escalation
   */
  shouldOfferEscalation(userId: string, context: any): boolean {
    const userEscalations = this.escalations.get(userId) || [];
    const recentEscalations = userEscalations.filter(e => 
      Date.now() - e.timestamp.getTime() < 24 * 60 * 60 * 1000 // Last 24 hours
    );

    // Offer if no recent escalations and:
    if (recentEscalations.length === 0) {
      // Long conversation
      if (context.conversationLength && context.conversationLength > 10) {
        return true;
      }

      // Negative sentiment
      if (context.sentiment === 'negative') {
        return true;
      }

      // Low confidence responses
      if (context.confidence && context.confidence < 0.4) {
        return true;
      }
    }

    return false;
  }

  /**
   * Generate escalation offer message
   */
  getEscalationOfferMessage(language: 'ar' | 'en' = 'en'): string {
    if (language === 'ar') {
      return "إذا تحب تتكلم مع أحد من فريقنا مباشرة، أقدر أحولك لهم. تبغى كذا؟";
    }
    return "Would you like me to connect you with one of our team members for more personalized assistance?";
  }

  /**
   * Mark escalation as resolved
   */
  resolveEscalation(
    escalationId: string,
    agentName: string,
    notes: string
  ): void {
    
    // Find escalation in all user records
    for (const [userId, userEscalations] of this.escalations.entries()) {
      const escalation = userEscalations.find(e => e.escalationId === escalationId);
      
      if (escalation) {
        escalation.status = 'resolved';
        escalation.assignedAgent = agentName;
        escalation.resolvedAt = new Date();
        escalation.resolutionNotes = notes;

        // Remove from queue
        this.escalationQueue = this.escalationQueue.filter(
          e => e.escalationId !== escalationId
        );

        console.log(`✅ Escalation resolved: ${escalationId} by ${agentName}`);
        return;
      }
    }
  }

  /**
   * Get escalation statistics
   */
  getEscalationStats(): {
    total: number;
    pending: number;
    resolved: number;
    byPriority: Record<string, number>;
    byCategory: Record<string, number>;
    averageResolutionTime: number;
  } {
    
    let total = 0;
    let pending = 0;
    let resolved = 0;
    const byPriority: Record<string, number> = {};
    const byCategory: Record<string, number> = {};
    let totalResolutionTime = 0;
    let resolvedCount = 0;

    for (const userEscalations of this.escalations.values()) {
      userEscalations.forEach(esc => {
        total++;
        
        if (esc.status === 'pending') pending++;
        if (esc.status === 'resolved') {
          resolved++;
          if (esc.resolvedAt) {
            const resolutionTime = esc.resolvedAt.getTime() - esc.timestamp.getTime();
            totalResolutionTime += resolutionTime;
            resolvedCount++;
          }
        }

        byPriority[esc.priority] = (byPriority[esc.priority] || 0) + 1;
        byCategory[esc.routingDecision.category] = 
          (byCategory[esc.routingDecision.category] || 0) + 1;
      });
    }

    return {
      total,
      pending,
      resolved,
      byPriority,
      byCategory,
      averageResolutionTime: resolvedCount > 0 
        ? totalResolutionTime / resolvedCount / 1000 / 60 // in minutes
        : 0
    };
  }

  /**
   * Get escalation queue (sorted by priority)
   */
  getQueue(): EscalationRecord[] {
    return [...this.escalationQueue];
  }

  /**
   * Sort queue by priority
   */
  private sortQueue(): void {
    const priorityOrder = {
      critical: 0,
      high: 1,
      medium: 2,
      low: 3
    };

    this.escalationQueue.sort((a, b) => {
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });
  }

  /**
   * Get escalation history for user
   */
  getUserEscalations(userId: string): EscalationRecord[] {
    return this.escalations.get(userId) || [];
  }
}

// Export singleton
const escalationManager = new EscalationManager();
export default escalationManager;
export { EscalationRecord, HandoffMessage };
