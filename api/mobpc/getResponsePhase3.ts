/**
 * Enhanced Response Generator - Phase 3 Integration
 * 
 * Integrates Phases 1, 2, and 3:
 * - Phase 1: NLP intelligence
 * - Phase 2: Knowledge base search
 * - Phase 3: Enhanced conversation memory
 */

import enhancedNLPPipeline from '../../util/enhancedNLPPipeline';
import knowledgeBaseLoader from '../../util/knowledgeBaseLoader';
import intelligentResponseGenerator from '../../util/intelligentResponseGenerator';
import enhancedConversationMemory from '../../util/enhancedConversationMemory';
import contextContinuityManager from '../../util/contextContinuityManager';

const fs = require('fs');
const path = require('path');
const { generateWithHarmony, getParameters, MODEL_ID } = require('./harmonyClient');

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
}

/**
 * Enhanced response generation with Phases 1, 2, and 3
 */
async function getResponsePhase3(options: GetResponseOptions): Promise<string> {
  const { messages, userId = 'default-user' } = options;
  
  const userMessage = messages[messages.length - 1]?.content || '';
  console.log('\n🚀 === Enhanced Response Generator (Phases 1+2+3) ===');
  console.log(`📨 User: ${userId}`);
  console.log(`💬 Message: "${userMessage}"`);

  await initializeKnowledgeBase();

  try {
    // PHASE 3: Get conversation context
    console.log('\n🧠 PHASE 3: Analyzing conversation context...');
    const contextAnalysis = contextContinuityManager.analyzeContext(userId, userMessage);
    const followUpCheck = contextContinuityManager.detectFollowUpReference(userId, userMessage);
    const topicShift = contextContinuityManager.detectTopicShift(userId, userMessage);

    console.log(`   Phase: ${contextAnalysis.conversationPhase}`);
    console.log(`   Active topics: ${contextAnalysis.currentTopics.join(', ') || 'none'}`);
    console.log(`   Follow-up: ${followUpCheck.isFollowUp ? 'Yes' : 'No'}`);
    if (topicShift.hasShifted) {
      console.log(`   Topic shift: ${topicShift.fromTopic} → ${topicShift.toTopic}`);
    }

    // Get enhanced context
    const sessionContext = enhancedConversationMemory.getContext(userId);
    const conversationHistory = sessionContext.recentMessages.map(m => ({
      role: m.role,
      content: m.content
    }));

    const previousResponses = conversationHistory
      .filter((m: any) => m.role === 'assistant')
      .map((m: any) => m.content);

    // PHASE 1: Run NLP Pipeline
    console.log('\n🎯 PHASE 1: NLP Analysis...');
    const nlpAnalysis = await enhancedNLPPipeline.process({
      message: userMessage,
      userId,
      conversationHistory,
      previousResponses
    });

    console.log(`   Intent: ${nlpAnalysis.intent.primary} (${(nlpAnalysis.intent.confidence * 100).toFixed(1)}%)`);
    console.log(`   Tone: ${nlpAnalysis.intent.tone}`);

    // PHASE 2: Knowledge Base Search
    console.log('\n📚 PHASE 2: Knowledge Base Search...');
    const kbResponse = await intelligentResponseGenerator.generateResponse(
      userMessage,
      conversationHistory.map((m: any) => m.content)
    );

    console.log(`   Source: ${kbResponse.source}`);
    console.log(`   Confidence: ${(kbResponse.confidence * 100).toFixed(1)}%`);

    // Build enhanced prompt with all phases
    const enhancedSystemPrompt = buildPhase3SystemPrompt(
      messages,
      nlpAnalysis,
      kbResponse,
      userId,
      contextAnalysis,
      followUpCheck
    );

    // Generate response
    let finalResponse: string;

    if (kbResponse.source === 'knowledge_base' && kbResponse.confidence >= 1.0) {
      // High confidence KB match
      console.log('   ✅ Using direct KB answer');
      finalResponse = kbResponse.response;
    } else if (nlpAnalysis.requiresClarification && nlpAnalysis.fallbackResponse) {
      // Low confidence fallback
      console.log('   💬 Using fallback response');
      finalResponse = nlpAnalysis.fallbackResponse.message;
    } else {
      // Generate AI response with full context
      console.log('   🤖 Generating contextual AI response');
      const aiMessages = [
        { role: 'system', content: enhancedSystemPrompt },
        ...conversationHistory.slice(-6),
        { role: 'user', content: userMessage }
      ];

      const params = getParameters();
      finalResponse = await generateWithHarmony({
        messages: aiMessages,
        params
      });
    }

    // PHASE 3: Store in enhanced memory with metadata
    console.log('\n💾 PHASE 3: Storing in enhanced memory...');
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
      {
        intent: nlpAnalysis.intent.primary
      }
    );

    const stats = enhancedConversationMemory.getSessionStats(userId);
    console.log(`   Session: ${stats?.messageCount} messages, ${stats?.topicsDiscussed} topics`);
    console.log('✅ === Response Generation Complete ===\n');

    return finalResponse;

  } catch (error) {
    console.error('❌ Error in Phase 3 response generation:', error);
    
    const language = detectLanguage(userMessage);
    return language === 'ar'
      ? 'عذراً، فيه مشكلة مؤقتة. ممكن تعيد المحاولة؟'
      : 'Sorry, there was a temporary issue. Could you please try again?';
  }
}

/**
 * Build Phase 3 enhanced system prompt
 */
function buildPhase3SystemPrompt(
  originalMessages: any[],
  nlpAnalysis: any,
  kbResponse: any,
  userId: string,
  contextAnalysis: any,
  followUpCheck: any
): string {
  const systemMessage = originalMessages.find((m: any) => m.role === 'system');
  let prompt = systemMessage?.content || getDefaultSystemPrompt();

  // Phase 3: Conversation Context
  prompt += contextContinuityManager.buildContextPrompt(userId);

  // Phase 1: NLP Analysis
  prompt += '\n🎯 === PHASE 1: NLP ANALYSIS ===\n';
  prompt += `Intent: ${nlpAnalysis.intent.primary} (${(nlpAnalysis.intent.confidence * 100).toFixed(0)}%)\n`;
  prompt += `Tone: ${nlpAnalysis.intent.tone}\n`;

  // Follow-up detection
  if (followUpCheck.isFollowUp) {
    prompt += `\n⚠️ FOLLOW-UP DETECTED!\n`;
    prompt += `Referenced topic: ${followUpCheck.referencedTopic}\n`;
    prompt += `Previous context:\n${followUpCheck.previousContext}\n`;
    prompt += `IMPORTANT: This is a follow-up question about ${followUpCheck.referencedTopic}!\n`;
  }

  // Semantic context
  if (nlpAnalysis.semantic.hasImplicitReference) {
    prompt += `\n🔗 IMPLICIT REFERENCE DETECTED\n`;
    prompt += `User is referencing previous conversation.\n`;
  }

  // Phase 2: KB Context
  if (kbResponse && kbResponse.traceback.matchedKBItem) {
    prompt += '\n\n📚 === PHASE 2: KNOWLEDGE BASE ===\n';
    prompt += `Matched: "${kbResponse.traceback.matchedKBItem.question}"\n`;
    prompt += `Answer: "${kbResponse.response.substring(0, 200)}"\n`;
    prompt += `Use this KB information in your response!\n`;
  }

  // Response guidance
  const guidance = nlpAnalysis.responseGuidance;
  
  if (guidance.contextToInclude && guidance.contextToInclude.length > 0) {
    prompt += '\n\n✅ MUST INCLUDE:\n';
    guidance.contextToInclude.forEach((item: string, i: number) => {
      prompt += `   ${i + 1}. ${item}\n`;
    });
  }

  if (guidance.warningsToAvoid && guidance.warningsToAvoid.length > 0) {
    prompt += '\n🚫 NEVER DO:\n';
    guidance.warningsToAvoid.forEach((item: string, i: number) => {
      prompt += `   ${i + 1}. ${item}\n`;
    });
  }

  return prompt;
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
- Help customers with inquiries naturally
- Maintain conversation context
- Never repeat greetings
- Be concise and helpful`;
}

/**
 * Detect language
 */
function detectLanguage(text: string): 'ar' | 'en' {
  return /[\u0600-\u06FF]/.test(text) ? 'ar' : 'en';
}

export { getResponsePhase3, getResponsePhase3 as default, initializeKnowledgeBase };
