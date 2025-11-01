/**
 * Complete Response Generator - Phase 4 Integration
 * 
 * Integrates all 4 phases:
 * - Phase 1: NLP Intelligence
 * - Phase 2: Knowledge Base Search
 * - Phase 3: Enhanced Memory
 * - Phase 4: Smart Routing & Escalation
 */

import enhancedNLPPipeline from '../../util/enhancedNLPPipeline';
import knowledgeBaseLoader from '../../util/knowledgeBaseLoader';
import intelligentResponseGenerator from '../../util/intelligentResponseGenerator';
import enhancedConversationMemory from '../../util/enhancedConversationMemory';
import contextContinuityManager from '../../util/contextContinuityManager';
import smartRouter from '../../util/smartRouter';
import escalationManager from '../../util/escalationManager';

const fs = require('fs');
const path = require('path');
const { generateWithHarmony, getParameters } = require('./harmonyClient');

// Load agent settings
let agentSettings: any;
try {
  agentSettings = JSON.parse(
    fs.readFileSync(path.join(__dirname, '../../config/agent_settings.json'), 'utf8')
  );
} catch (error) {
  agentSettings = {
    agent_identity: { name: 'Haitham', role: 'Customer Service' },
    conversation_settings: { languages: ['arabic', 'english'] }
  };
}

// Initialize KB
let kbInitialized = false;

async function initializeKnowledgeBase() {
  if (kbInitialized) return;
  try {
    await knowledgeBaseLoader.loadAll();
    kbInitialized = true;
  } catch (error) {
    console.error('⚠️ KB initialization failed:', error);
  }
}

interface GetResponseOptions {
  messages: Array<{ role: string; content: string }>;
  userId?: string;
  allowEscalation?: boolean;
}

interface PhaseResult {
  phase: number;
  component: string;
  data: any;
  duration: number;
}

/**
 * Complete response generation with all 4 phases
 */
async function getResponsePhase4(options: GetResponseOptions): Promise<{
  response: string;
  routing?: any;
  escalation?: any;
  phaseResults?: PhaseResult[];
}> {
  const { messages, userId = 'default-user', allowEscalation = true } = options;
  
  const userMessage = messages[messages.length - 1]?.content || '';
  const phaseResults: PhaseResult[] = [];
  
  console.log('\n🚀 === Complete Response Generator (All 4 Phases) ===');
  console.log(`📨 User: ${userId}`);
  console.log(`💬 Message: "${userMessage}"`);

  await initializeKnowledgeBase();

  try {
    // PHASE 3: Get conversation context
    const phase3Start = Date.now();
    console.log('\n🧠 PHASE 3: Analyzing conversation context...');
    
    const contextAnalysis = contextContinuityManager.analyzeContext(userId, userMessage);
    const followUpCheck = contextContinuityManager.detectFollowUpReference(userId, userMessage);
    const sessionContext = enhancedConversationMemory.getContext(userId);
    const sessionStats = enhancedConversationMemory.getSessionStats(userId);
    
    phaseResults.push({
      phase: 3,
      component: 'Enhanced Memory',
      data: { contextAnalysis, sessionStats },
      duration: Date.now() - phase3Start
    });

    console.log(`   Phase: ${contextAnalysis.conversationPhase}`);
    console.log(`   Active topics: ${contextAnalysis.currentTopics.join(', ') || 'none'}`);
    console.log(`   Follow-up: ${followUpCheck.isFollowUp ? 'Yes' : 'No'}`);

    // PHASE 1: Run NLP Pipeline
    const phase1Start = Date.now();
    console.log('\n🎯 PHASE 1: NLP Analysis...');
    
    const conversationHistory = sessionContext.recentMessages.map(m => ({
      role: m.role,
      content: m.content
    }));

    const previousResponses = conversationHistory
      .filter((m: any) => m.role === 'assistant')
      .map((m: any) => m.content);

    const nlpAnalysis = await enhancedNLPPipeline.process({
      message: userMessage,
      userId,
      conversationHistory,
      previousResponses
    });

    phaseResults.push({
      phase: 1,
      component: 'NLP Intelligence',
      data: nlpAnalysis,
      duration: Date.now() - phase1Start
    });

    console.log(`   Intent: ${nlpAnalysis.intent.primary} (${(nlpAnalysis.intent.confidence * 100).toFixed(1)}%)`);
    console.log(`   Tone: ${nlpAnalysis.intent.tone}`);

    // PHASE 2: Knowledge Base Search
    const phase2Start = Date.now();
    console.log('\n📚 PHASE 2: Knowledge Base Search...');
    
    const kbResponse = await intelligentResponseGenerator.generateResponse(
      userMessage,
      conversationHistory.map((m: any) => m.content)
    );

    phaseResults.push({
      phase: 2,
      component: 'Knowledge Base',
      data: kbResponse,
      duration: Date.now() - phase2Start
    });

    console.log(`   Source: ${kbResponse.source}`);
    console.log(`   Confidence: ${(kbResponse.confidence * 100).toFixed(1)}%`);

    // PHASE 4: Smart Routing & Escalation
    const phase4Start = Date.now();
    console.log('\n🎯 PHASE 4: Smart Routing...');
    
    const routingDecision = await smartRouter.route(userMessage, {
      intent: nlpAnalysis.intent.primary,
      tone: nlpAnalysis.intent.tone,
      confidence: nlpAnalysis.intent.confidence,
      kbConfidence: kbResponse.confidence,
      conversationLength: sessionStats?.messageCount || 0
    });

    phaseResults.push({
      phase: 4,
      component: 'Smart Router',
      data: routingDecision,
      duration: Date.now() - phase4Start
    });

    console.log(`   Category: ${routingDecision.category}`);
    console.log(`   Channel: ${routingDecision.channel}`);
    console.log(`   Urgency: ${routingDecision.urgency}`);
    console.log(`   Escalation needed: ${routingDecision.requiresEscalation ? 'Yes' : 'No'}`);
    console.log(`   Reasoning: ${routingDecision.reasoning}`);

    // Check if escalation is needed
    let escalationInfo = null;
    
    if (allowEscalation && routingDecision.requiresEscalation) {
      console.log('\n📞 ESCALATION: Creating handoff...');
      
      const handoff = await escalationManager.createEscalation(
        userId,
        routingDecision,
        `${routingDecision.category} - ${routingDecision.urgency} urgency`
      );

      escalationInfo = {
        required: true,
        handoff,
        escalationId: Date.now().toString()
      };

      console.log(`   Priority: ${handoff.priority}`);
      console.log(`   Handoff message prepared`);

      // Store in memory before returning handoff
      enhancedConversationMemory.addMessage(
        userId,
        'user',
        userMessage,
        {
          intent: nlpAnalysis.intent.primary,
          sentiment: mapToneToSentiment(nlpAnalysis.intent.tone),
          confidence: nlpAnalysis.intent.confidence
        }
      );

      enhancedConversationMemory.addMessage(
        userId,
        'assistant',
        handoff.toCustomer,
        { intent: 'escalation' }
      );

      console.log('✅ === Response Generation Complete (Escalated) ===\n');

      return {
        response: handoff.toCustomer,
        routing: routingDecision,
        escalation: escalationInfo,
        phaseResults
      };
    }

    // Offer escalation if appropriate (not required but suggested)
    let escalationOffer = '';
    if (allowEscalation && escalationManager.shouldOfferEscalation(userId, {
      conversationLength: sessionStats?.messageCount || 0,
      sentiment: sessionContext.sentiment,
      confidence: nlpAnalysis.intent.confidence
    })) {
      const language = detectLanguage(userMessage);
      escalationOffer = '\n\n' + escalationManager.getEscalationOfferMessage(language);
    }

    // Generate response based on routing decision
    let finalResponse: string;

    if (routingDecision.channel === 'ai_direct') {
      // Direct AI response
      if (kbResponse.source === 'knowledge_base' && kbResponse.confidence >= 0.5) {
        console.log('   ✅ Using KB answer (AI Direct)');
        finalResponse = kbResponse.response + escalationOffer;
      } else {
        console.log('   🤖 Generating AI response (AI Direct)');
        finalResponse = await generateAIResponse(
          messages,
          nlpAnalysis,
          kbResponse,
          userId,
          contextAnalysis,
          followUpCheck,
          conversationHistory,
          userMessage
        ) + escalationOffer;
      }
    } else if (routingDecision.channel === 'ai_assisted') {
      // AI response with human review suggestion
      console.log('   🤖 Generating AI response (AI Assisted)');
      finalResponse = await generateAIResponse(
        messages,
        nlpAnalysis,
        kbResponse,
        userId,
        contextAnalysis,
        followUpCheck,
        conversationHistory,
        userMessage
      );

      // Add assistance offer
      const language = detectLanguage(userMessage);
      const assistOffer = language === 'ar'
        ? '\n\nإذا تحب أي مساعدة إضافية، أنا هنا!'
        : '\n\nIf you need any additional help, I\'m here for you!';
      
      finalResponse += assistOffer + escalationOffer;
    } else {
      // Shouldn't reach here if escalation is handled above
      console.log('   💬 Using fallback response');
      finalResponse = nlpAnalysis.fallbackResponse?.message || 
                      'I want to make sure you get the best help. Let me connect you with someone who can assist you better.';
    }

    // Store in enhanced memory
    console.log('\n💾 Storing in enhanced memory...');
    enhancedConversationMemory.addMessage(
      userId,
      'user',
      userMessage,
      {
        intent: nlpAnalysis.intent.primary,
        sentiment: mapToneToSentiment(nlpAnalysis.intent.tone),
        confidence: nlpAnalysis.intent.confidence
      }
    );

    enhancedConversationMemory.addMessage(
      userId,
      'assistant',
      finalResponse,
      { intent: nlpAnalysis.intent.primary }
    );

    console.log('✅ === Response Generation Complete ===\n');

    return {
      response: finalResponse,
      routing: routingDecision,
      escalation: escalationInfo,
      phaseResults
    };

  } catch (error) {
    console.error('❌ Error in Phase 4 response generation:', error);
    
    const language = detectLanguage(userMessage);
    const fallback = language === 'ar'
      ? 'عذراً، فيه مشكلة مؤقتة. ممكن تعيد المحاولة؟'
      : 'Sorry, there was a temporary issue. Could you please try again?';
    
    return { response: fallback };
  }
}

/**
 * Generate AI response with full context
 */
async function generateAIResponse(
  originalMessages: any[],
  nlpAnalysis: any,
  kbResponse: any,
  userId: string,
  contextAnalysis: any,
  followUpCheck: any,
  conversationHistory: any[],
  userMessage: string
): Promise<string> {
  
  const systemMessage = originalMessages.find((m: any) => m.role === 'system');
  let prompt = systemMessage?.content || getDefaultSystemPrompt();

  // Add Phase 3: Context
  prompt += contextContinuityManager.buildContextPrompt(userId);

  // Add Phase 1: NLP
  prompt += '\n\n🎯 === PHASE 1: NLP ANALYSIS ===\n';
  prompt += `Intent: ${nlpAnalysis.intent.primary} (${(nlpAnalysis.intent.confidence * 100).toFixed(0)}%)\n`;
  prompt += `Tone: ${nlpAnalysis.intent.tone}\n`;

  if (followUpCheck.isFollowUp) {
    prompt += `\n⚠️ FOLLOW-UP DETECTED!\n`;
    prompt += `Referenced topic: ${followUpCheck.referencedTopic}\n`;
  }

  // Add Phase 2: KB context
  if (kbResponse && kbResponse.traceback.matchedKBItem) {
    prompt += '\n\n📚 === PHASE 2: KNOWLEDGE BASE ===\n';
    prompt += `Matched: "${kbResponse.traceback.matchedKBItem.question}"\n`;
    prompt += `Answer: "${kbResponse.response.substring(0, 200)}"\n`;
  }

  const enhancedMessages = [
    { role: 'system', content: prompt },
    ...conversationHistory.slice(-6),
    { role: 'user', content: userMessage }
  ];

  const params = getParameters();
  return await generateWithHarmony({
    messages: enhancedMessages,
    params
  });
}

/**
 * Map tone to sentiment
 */
function mapToneToSentiment(tone: string): 'positive' | 'negative' | 'neutral' {
  if (tone === 'happy' || tone === 'casual') return 'positive';
  if (tone === 'frustrated' || tone === 'sarcastic') return 'negative';
  return 'neutral';
}

/**
 * Get default system prompt
 */
function getDefaultSystemPrompt(): string {
  return `You are ${agentSettings.agent_identity.name}, a ${agentSettings.agent_identity.role} at MOBPC Oman.

**Your Role:**
- Help customers naturally and professionally
- Provide accurate information
- Never repeat greetings
- Be concise and helpful`;
}

/**
 * Detect language
 */
function detectLanguage(text: string): 'ar' | 'en' {
  return /[\u0600-\u06FF]/.test(text) ? 'ar' : 'en';
}

export { getResponsePhase4, getResponsePhase4 as default, initializeKnowledgeBase };
