/**
 * Smart Router - Phase 4
 * 
 * Intelligent routing system that:
 * - Categorizes queries into 7+ routing categories
 * - Determines appropriate response channel
 * - Evaluates query complexity
 * - Detects escalation needs
 */

import intentClassifier from './intentClassifier';

type RoutingCategory = 
  | 'simple_faq'           // Simple FAQ from KB
  | 'product_inquiry'      // Product availability/specs
  | 'technical_support'    // Technical issues/repairs
  | 'order_management'     // Orders, tracking, returns
  | 'complaint'            // Customer complaints
  | 'sales_consultation'   // Complex sales requiring human expertise
  | 'urgent_issue'         // Urgent problems needing immediate attention
  | 'general_chat';        // Small talk, greetings

type RoutingChannel = 
  | 'ai_direct'           // AI handles completely
  | 'ai_assisted'         // AI suggests, human reviews
  | 'human_priority'      // Route to human immediately
  | 'human_queue';        // Add to human queue

interface RoutingDecision {
  category: RoutingCategory;
  channel: RoutingChannel;
  confidence: number;
  urgency: 'low' | 'medium' | 'high' | 'critical';
  reasoning: string;
  suggestedAction: string;
  requiresEscalation: boolean;
  estimatedHandlingTime: number; // in seconds
}

class SmartRouter {
  /**
   * Route a query to appropriate category and channel
   */
  async route(
    userMessage: string,
    context: {
      intent?: string;
      tone?: string;
      confidence?: number;
      kbConfidence?: number;
      conversationLength?: number;
      previousEscalations?: number;
    }
  ): Promise<RoutingDecision> {
    
    // Analyze message
    const category = this.categorizeQuery(userMessage, context);
    const urgency = this.detectUrgency(userMessage, context);
    const complexity = this.evaluateComplexity(userMessage, context);
    
    // Determine routing channel
    const channel = this.determineChannel(category, urgency, complexity, context);
    
    // Check if escalation is needed
    const requiresEscalation = this.shouldEscalate(
      category,
      urgency,
      complexity,
      context
    );

    // Calculate confidence
    const confidence = this.calculateRoutingConfidence(category, context);

    // Build reasoning
    const reasoning = this.buildReasoningChain(
      category,
      channel,
      urgency,
      complexity,
      context
    );

    // Suggest action
    const suggestedAction = this.getSuggestedAction(category, channel, urgency);

    // Estimate handling time
    const estimatedHandlingTime = this.estimateHandlingTime(category, complexity);

    return {
      category,
      channel,
      confidence,
      urgency,
      reasoning,
      suggestedAction,
      requiresEscalation,
      estimatedHandlingTime
    };
  }

  /**
   * Categorize query into routing category
   */
  private categorizeQuery(
    message: string,
    context: any
  ): RoutingCategory {
    const lowerMsg = message.toLowerCase();
    const intent = context.intent || '';

    // Check if it's just asking for information (NOT urgent)
    const simpleInfoPatterns = [
      /ممكن رقم/i,        // "Can I have number"
      /what.*number/i,     // "What is the number"
      /phone number/i,     // "Phone number"
      /رقم.*فرع/i,        // "Branch number"
      /where.*located/i,   // "Where is located"
      /أين.*فرع/i,        // "Where is branch"
      /ساعات.*عمل/i,      // "Working hours"
      /كم.*سعر/i,         // "How much price"
    ];
    
    if (simpleInfoPatterns.some(p => p.test(message))) {
      return 'simple_faq';  // It's just asking for info, NOT urgent
    }

    // Complaint detection
    if (this.isComplaint(message, context)) {
      return 'complaint';
    }

    // ONLY escalate if user EXPLICITLY asks for human/supervisor
    const wantsHumanPatterns = [
      /تكلم.*مدير/i,          // "speak to manager"
      /أريد.*مسؤول/i,         // "I want supervisor"
      /موظف/i,                // "employee"
      /شخص.*آخر/i,            // "someone else"
      /human/i,
      /supervisor/i,
      /manager/i,
      /speak.*to.*someone/i,
      /talk.*to.*person/i
    ];
    
    if (wantsHumanPatterns.some(p => p.test(message))) {
      return 'urgent_issue';  // User explicitly wants human
    }
    
    // DO NOT auto-escalate based on keywords anymore

    // Technical support patterns
    const techPatterns = [
      /not working/i, /broken/i, /error/i, /problem/i, /issue/i,
      /fix/i, /repair/i, /مش شغال/i, /عطلان/i, /خربان/i, /مشكلة/i
    ];
    if (techPatterns.some(p => p.test(message))) {
      return 'technical_support';
    }

    // Order management patterns
    const orderPatterns = [
      /order/i, /tracking/i, /delivery/i, /return/i, /refund/i, /cancel/i,
      /طلب/i, /توصيل/i, /إرجاع/i, /استرجاع/i, /إلغاء/i
    ];
    if (orderPatterns.some(p => p.test(message))) {
      return 'order_management';
    }

    // Sales consultation (complex queries)
    const salesPatterns = [
      /recommend/i, /suggest/i, /best/i, /compare/i, /advice/i, /which should/i,
      /انصح/i, /أفضل/i, /اقترح/i, /مقارنة/i
    ];
    if (salesPatterns.some(p => p.test(message)) && message.split(' ').length > 10) {
      return 'sales_consultation';
    }

    // Product inquiry
    const productPatterns = [
      /price/i, /cost/i, /available/i, /stock/i, /have/i, /specs/i,
      /سعر/i, /ثمن/i, /متوفر/i, /موجود/i, /عندكم/i, /مواصفات/i
    ];
    if (productPatterns.some(p => p.test(message))) {
      return 'product_inquiry';
    }

    // Simple FAQ (high KB confidence)
    if (context.kbConfidence && context.kbConfidence > 1.0) {
      return 'simple_faq';
    }

    // Greeting/small talk
    if (intent === 'greeting' || lowerMsg.length < 20) {
      return 'general_chat';
    }

    // Default to product inquiry
    return 'product_inquiry';
  }

  /**
   * Detect urgency level
   */
  private detectUrgency(message: string, context: any): 'low' | 'medium' | 'high' | 'critical' {
    // ===== URGENCY DETECTION DISABLED =====
    // Everything is LOW urgency for now
    return 'low';
    
    // Will re-enable proper urgency detection later
  }

  /**
   * Evaluate query complexity
   */
  private evaluateComplexity(
    message: string,
    context: any
  ): 'simple' | 'moderate' | 'complex' {
    
    // Word count
    const wordCount = message.split(/\s+/).length;

    // Multiple questions
    const questionCount = (message.match(/\?/g) || []).length;

    // Low confidence indicates complexity
    if (context.confidence && context.confidence < 0.5) {
      return 'complex';
    }

    // Long conversation might indicate complexity
    if (context.conversationLength && context.conversationLength > 8) {
      return 'complex';
    }

    // Simple: short, single question, high confidence
    if (wordCount < 10 && questionCount <= 1 && context.kbConfidence > 1.0) {
      return 'simple';
    }

    // Complex: long, multiple questions, or technical
    if (wordCount > 30 || questionCount > 2) {
      return 'complex';
    }

    return 'moderate';
  }

  /**
   * Determine routing channel
   */
  private determineChannel(
    category: RoutingCategory,
    urgency: string,
    complexity: string,
    context: any
  ): RoutingChannel {
    
    // Critical urgency always routes to human
    if (urgency === 'critical') {
      return 'human_priority';
    }

    // High urgency issues go to human
    if (urgency === 'high') {
      return 'human_priority';
    }

    // Complaints always need human attention
    if (category === 'complaint') {
      return 'human_priority';
    }

    // Sales consultation for complex queries or moderate complexity
    if (category === 'sales_consultation' && 
        (complexity === 'complex' || complexity === 'moderate')) {
      return 'human_queue';
    }

    // Technical support with medium+ urgency
    if (category === 'technical_support' && urgency === 'medium') {
      return 'ai_assisted';
    }

    // Urgent issues go to human
    if (category === 'urgent_issue') {
      return 'human_priority';
    }

    // Simple FAQ with high KB confidence
    if (category === 'simple_faq' && context.kbConfidence > 1.0) {
      return 'ai_direct';
    }

    // Product inquiry with good confidence
    if (category === 'product_inquiry' && context.confidence > 0.6) {
      return 'ai_direct';
    }

    // Order management might need human verification
    if (category === 'order_management') {
      return 'ai_assisted';
    }

    // General chat can be handled by AI
    if (category === 'general_chat') {
      return 'ai_direct';
    }

    // Default to AI assisted
    return 'ai_assisted';
  }

  /**
   * Check if escalation is needed
   */
  private shouldEscalate(
    category: RoutingCategory,
    urgency: string,
    complexity: string,
    context: any
  ): boolean {
    
    // ===== ESCALATION DISABLED =====
    // DO NOT ESCALATE ANYTHING
    return false;
    
    // Will re-enable after fixing the detection logic
  }

  /**
   * Calculate routing confidence
   */
  private calculateRoutingConfidence(
    category: RoutingCategory,
    context: any
  ): number {
    
    let confidence = 0.5; // Base confidence

    // High KB confidence boosts routing confidence
    if (context.kbConfidence && context.kbConfidence > 1.0) {
      confidence += 0.3;
    }

    // Clear intent boosts confidence
    if (context.confidence && context.confidence > 0.7) {
      confidence += 0.2;
    }

    // Simple FAQ is highly confident
    if (category === 'simple_faq') {
      confidence += 0.2;
    }

    // Cap at 1.0
    return Math.min(confidence, 1.0);
  }

  /**
   * Build reasoning chain
   */
  private buildReasoningChain(
    category: RoutingCategory,
    channel: RoutingChannel,
    urgency: string,
    complexity: string,
    context: any
  ): string {
    
    const reasons: string[] = [];

    reasons.push(`Category: ${category}`);
    reasons.push(`Urgency: ${urgency}`);
    reasons.push(`Complexity: ${complexity}`);

    if (context.kbConfidence) {
      reasons.push(`KB Confidence: ${(context.kbConfidence * 100).toFixed(0)}%`);
    }

    if (context.confidence) {
      reasons.push(`Intent Confidence: ${(context.confidence * 100).toFixed(0)}%`);
    }

    reasons.push(`→ Routed to: ${channel}`);

    return reasons.join(' | ');
  }

  /**
   * Get suggested action
   */
  private getSuggestedAction(
    category: RoutingCategory,
    channel: RoutingChannel,
    urgency: string
  ): string {
    
    if (channel === 'human_priority') {
      return 'Escalate to human agent immediately';
    }

    if (channel === 'human_queue') {
      return 'Add to human agent queue';
    }

    if (channel === 'ai_assisted') {
      return 'AI responds with human review option';
    }

    if (urgency === 'critical' || urgency === 'high') {
      return 'Respond quickly and offer escalation';
    }

    return 'AI handles directly';
  }

  /**
   * Estimate handling time
   */
  private estimateHandlingTime(
    category: RoutingCategory,
    complexity: string
  ): number {
    
    const baseTime = {
      simple_faq: 5,
      product_inquiry: 10,
      technical_support: 20,
      order_management: 15,
      complaint: 25,
      sales_consultation: 30,
      urgent_issue: 5,
      general_chat: 5
    };

    const complexityMultiplier = {
      simple: 1.0,
      moderate: 1.5,
      complex: 2.0
    };

    return baseTime[category] * complexityMultiplier[complexity];
  }

  /**
   * Check if message is a complaint
   */
  private isComplaint(message: string, context: any): boolean {
    // ONLY actual complaint keywords
    const complaintPatterns = [
      /complaint/i, /terrible/i, /worst/i, /unacceptable/i, /disgusted/i,
      /refund/i, /money back/i, /شكوى رسمية/i, /مقبول ابداً/i, /فضيحة/i
    ];

    // DO NOT rely on tone alone - need actual complaint words
    if (complaintPatterns.some(p => p.test(message))) {
      return true;
    }

    // Ignore tone detection - it's too unreliable
    return false;
  }

  /**
   * Check if message indicates urgency
   */
  private isUrgent(message: string): boolean {
    // First check if it's a simple info request
    const simpleInfoPatterns = [
      /ممكن رقم/i, /what.*number/i, /phone number/i,
      /رقم.*فرع/i, /where/i, /أين/i, /location/i,
      /ساعات/i, /hours/i, /كم.*سعر/i, /price/i
    ];
    
    // If it's a simple info request, it's NOT urgent
    if (simpleInfoPatterns.some(p => p.test(message))) {
      return false;
    }
    
    const urgentPatterns = [
      /urgent/i, /emergency/i, /asap/i, /immediately/i, /critical/i,
      /عاجل/i, /طوارئ/i, /فوري/i, /ضروري/i
    ];

    return urgentPatterns.some(p => p.test(message));
  }

  /**
   * Get routing statistics
   */
  getRoutingStats(decisions: RoutingDecision[]): {
    byCategory: Record<string, number>;
    byChannel: Record<string, number>;
    byUrgency: Record<string, number>;
    escalationRate: number;
    averageHandlingTime: number;
  } {
    
    const byCategory: Record<string, number> = {};
    const byChannel: Record<string, number> = {};
    const byUrgency: Record<string, number> = {};
    let escalations = 0;
    let totalTime = 0;

    decisions.forEach(decision => {
      byCategory[decision.category] = (byCategory[decision.category] || 0) + 1;
      byChannel[decision.channel] = (byChannel[decision.channel] || 0) + 1;
      byUrgency[decision.urgency] = (byUrgency[decision.urgency] || 0) + 1;
      
      if (decision.requiresEscalation) {
        escalations++;
      }
      
      totalTime += decision.estimatedHandlingTime;
    });

    return {
      byCategory,
      byChannel,
      byUrgency,
      escalationRate: decisions.length > 0 ? escalations / decisions.length : 0,
      averageHandlingTime: decisions.length > 0 ? totalTime / decisions.length : 0
    };
  }
}

// Export singleton
const smartRouter = new SmartRouter();
export default smartRouter;
export { RoutingCategory, RoutingChannel, RoutingDecision };
