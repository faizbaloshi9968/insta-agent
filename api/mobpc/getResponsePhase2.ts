/**
 * Enhanced Response Generator - Phase 2 Integration
 * 
 * Integrates knowledge base intelligence with Phase 1 NLP pipeline
 */

import enhancedNLPPipeline from '../../util/enhancedNLPPipeline';
import knowledgeBaseLoader from '../../util/knowledgeBaseLoader';
import intelligentResponseGenerator from '../../util/intelligentResponseGenerator';

const fs = require('fs');
const path = require('path');
const conversationMemory = require('../../util/conversationMemory');
const { generateWithHarmony, getParameters, MODEL_ID } = require('./harmonyClient');

// Load agent settings
let agentSettings: any;
try {
  agentSettings = JSON.parse(
    fs.readFileSync(path.join(__dirname, '../../config/agent_settings.json'), 'utf8')
  );
} catch (error) {
  console.error('Failed to load agent settings:', error);
  agentSettings = {
    agent_identity: { name: 'Haitham', role: 'Customer Service' },
    conversation_settings: { languages: ['arabic', 'english'] }
  };
}

// Initialize knowledge base on startup
let kbInitialized = false;

async function initializeKnowledgeBase() {
  if (kbInitialized) return;
  
  try {
    console.log('🔄 Initializing knowledge base...');
    await knowledgeBaseLoader.loadAll();
    kbInitialized = true;
    console.log('✅ Knowledge base ready');
  } catch (error) {
    console.error('⚠️ Knowledge base initialization failed:', error);
  }
}

interface GetResponseOptions {
  messages: Array<{ role: string; content: string }>;
  userId?: string;
}

/**
 * Enhanced response generation with Phase 1 + Phase 2
 */
async function getResponsePhase2(options: GetResponseOptions): Promise<string> {
  const { messages, userId = 'default-user' } = options;
  
  const userMessage = messages[messages.length - 1]?.content || '';
  console.log('\n🚀 === Enhanced Response Generator (Phase 1 + 2) ===');
  console.log(`📨 User Message: "${userMessage}"`);

  // Ensure KB is initialized
  await initializeKnowledgeBase();

  // Get conversation context
  const context = conversationMemory.getContext(userId);
  const conversationHistory = context.conversationHistory || [];
  const previousResponses = conversationHistory
    .filter((m: any) => m.role === 'assistant')
    .map((m: any) => m.content);

  try {
    // PHASE 1: Run NLP Pipeline
    console.log('\n🧠 PHASE 1: NLP Analysis...');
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

    // Decision: Use KB response or generate with AI
    if (kbResponse.source === 'knowledge_base' && kbResponse.confidence >= 0.75) {
      // High confidence KB match - use directly
      console.log('   ✅ Using knowledge base response');
      console.log(`   Reasoning: ${kbResponse.traceback.decisionReasoning}`);

      conversationMemory.addMessage(userId, 'user', userMessage);
      conversationMemory.addMessage(userId, 'assistant', kbResponse.response);

      return kbResponse.response;

    } else if (kbResponse.source === 'knowledge_base' && kbResponse.confidence >= 0.5) {
      // Medium confidence - augment AI prompt with KB info
      console.log('   📝 Augmenting AI prompt with KB context');

      const enhancedSystemPrompt = await buildEnhancedSystemPrompt(
        messages,
        nlpAnalysis,
        context,
        kbResponse
      );

      const aiResponse = await generateAIResponse(enhancedSystemPrompt, conversationHistory, userMessage);

      conversationMemory.addMessage(userId, 'user', userMessage);
      conversationMemory.addMessage(userId, 'assistant', aiResponse);

      return aiResponse;

    } else {
      // Low/no KB confidence - use pure AI with NLP guidance
      console.log('   🤖 Generating AI response with NLP guidance');

      if (nlpAnalysis.requiresClarification && nlpAnalysis.fallbackResponse) {
        console.log('   💬 Using fallback response (low confidence)');
        
        conversationMemory.addMessage(userId, 'user', userMessage);
        conversationMemory.addMessage(userId, 'assistant', nlpAnalysis.fallbackResponse.message);
        
        return nlpAnalysis.fallbackResponse.message;
      }

      const enhancedSystemPrompt = await buildEnhancedSystemPrompt(
        messages,
        nlpAnalysis,
        context,
        null
      );

      const aiResponse = await generateAIResponse(enhancedSystemPrompt, conversationHistory, userMessage);

      conversationMemory.addMessage(userId, 'user', userMessage);
      conversationMemory.addMessage(userId, 'assistant', aiResponse);

      return aiResponse;
    }

  } catch (error) {
    console.error('❌ Error in enhanced response generation:', error);
    
    const language = detectLanguage(userMessage);
    const fallback = language === 'ar'
      ? 'عذراً، فيه مشكلة مؤقتة. ممكن تعيد المحاولة؟'
      : 'Sorry, there was a temporary issue. Could you please try again?';
    
    return fallback;
  }
}

/**
 * Build enhanced system prompt with Phase 1 + Phase 2 context
 */
async function buildEnhancedSystemPrompt(
  originalMessages: any[],
  nlpAnalysis: any,
  context: any,
  kbResponse: any
): Promise<string> {
  const systemMessage = originalMessages.find((m: any) => m.role === 'system');
  let prompt = systemMessage?.content || getDefaultSystemPrompt();

  // Add Phase 1 NLP guidance
  prompt += '\n\n🧠 === PHASE 1: NLP ANALYSIS ===\n';
  prompt += `Intent: ${nlpAnalysis.intent.primary} (${(nlpAnalysis.intent.confidence * 100).toFixed(0)}%)\n`;
  prompt += `Tone: ${nlpAnalysis.intent.tone}\n`;

  if (nlpAnalysis.semantic.hasImplicitReference) {
    prompt += `\n⚠️ User is referencing previous conversation!\n`;
    if (nlpAnalysis.semantic.possibleReference) {
      prompt += `Context: "${nlpAnalysis.semantic.possibleReference.substring(0, 100)}"\n`;
    }
  }

  // Add Phase 2 KB context
  if (kbResponse && kbResponse.traceback.matchedKBItem) {
    prompt += '\n\n📚 === PHASE 2: KNOWLEDGE BASE CONTEXT ===\n';
    prompt += `Matched KB Item: "${kbResponse.traceback.matchedKBItem.question}"\n`;
    prompt += `Suggested Answer: "${kbResponse.response.substring(0, 200)}"\n`;
    prompt += `Confidence: ${(kbResponse.confidence * 100).toFixed(1)}%\n`;
    prompt += `\n💡 Use this KB information to enhance your response!\n`;
  }

  // Add response guidance
  const guidance = nlpAnalysis.responseGuidance;
  
  if (guidance.contextToInclude && guidance.contextToInclude.length > 0) {
    prompt += '\n\n✅ MUST INCLUDE:\n';
    guidance.contextToInclude.forEach((item: string, i: number) => {
      prompt += `   ${i + 1}. ${item}\n`;
    });
  }

  if (guidance.warningsToAvoid && guidance.warningsToAvoid.length > 0) {
    prompt += '\n\n🚫 NEVER DO THIS:\n';
    guidance.warningsToAvoid.forEach((item: string, i: number) => {
      prompt += `   ${i + 1}. ${item}\n`;
    });
  }

  // Add stock data (from original implementation)
  const branchesWithStock = await getBranchDataWithStock();
  if (branchesWithStock.length > 0) {
    prompt += '\n\n📦 LIVE STOCK DATA:\n';
    branchesWithStock.forEach((branch: any) => {
      prompt += `${branch.name}: `;
      if (branch.products && branch.products.length > 0) {
        prompt += branch.products.slice(0, 5).map((p: any) => 
          `${p.name} (${p.stock})`
        ).join(', ');
      }
      prompt += '\n';
    });
  }

  return prompt;
}

/**
 * Generate AI response
 */
async function generateAIResponse(
  systemPrompt: string,
  conversationHistory: any[],
  userMessage: string
): Promise<string> {
  const enhancedMessages = [
    { role: 'system', content: systemPrompt },
    ...conversationHistory.slice(-6),
    { role: 'user', content: userMessage }
  ];

  const params = getParameters();
  const response = await generateWithHarmony({
    messages: enhancedMessages,
    params
  });

  return response;
}

/**
 * Get default system prompt
 */
function getDefaultSystemPrompt(): string {
  return `You are ${agentSettings.agent_identity.name}, a ${agentSettings.agent_identity.role} at MOBPC Oman.

**Your Role:**
- Help customers with product inquiries, pricing, and availability
- Provide accurate information using knowledge base and live stock data
- Communicate naturally in both Arabic and English

**Critical Rules:**
- Use knowledge base information when available
- Never repeat greetings if you've already introduced yourself
- Keep responses concise and natural
- Always be helpful and suggest alternatives when needed`;
}

/**
 * Load branch data with stock
 */
async function getBranchDataWithStock(): Promise<any[]> {
  try {
    const branchManager = require('../../util/branchManager');
    const branches = await branchManager.getAllBranches();
    const branchesWithStock = [];
    
    for (const branch of branches) {
      const stock = await branchManager.getBranchStock(branch.id, 10);
      branchesWithStock.push({
        name: branch.name,
        location: branch.location,
        contact_number: branch.contact_number,
        products: stock.map((item: any) => ({
          name: item.product_name,
          category: item.category,
          price: item.price,
          stock: item.stock_quantity
        }))
      });
    }
    
    return branchesWithStock;
  } catch (error) {
    return [];
  }
}

/**
 * Detect language
 */
function detectLanguage(text: string): 'ar' | 'en' {
  const arabicPattern = /[\u0600-\u06FF]/;
  return arabicPattern.test(text) ? 'ar' : 'en';
}

export { getResponsePhase2, getResponsePhase2 as default, initializeKnowledgeBase };
