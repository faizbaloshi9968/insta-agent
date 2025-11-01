/**
 * Enhanced Response Generator - Phase 1 Integration
 * 
 * Integrates semantic analysis, intent classification, and confidence
 * evaluation into the main response generation pipeline.
 */

import enhancedNLPPipeline from '../../util/enhancedNLPPipeline';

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

interface GetResponseOptions {
  messages: Array<{ role: string; content: string }>;
  userId?: string;
}

/**
 * Enhanced response generation with Phase 1 NLP pipeline
 */
async function getResponseEnhanced(options: GetResponseOptions): Promise<string> {
  const { messages, userId = 'default-user' } = options;
  
  const userMessage = messages[messages.length - 1]?.content || '';
  console.log('\n🚀 === Enhanced Response Generator (Phase 1) ===');
  console.log(`📨 User Message: "${userMessage}"`);

  // Get conversation context
  const context = conversationMemory.getContext(userId);
  const conversationHistory = context.conversationHistory || [];
  const previousResponses = conversationHistory
    .filter((m: any) => m.role === 'assistant')
    .map((m: any) => m.content);

  try {
    // Phase 1: Run NLP Pipeline
    const nlpAnalysis = await enhancedNLPPipeline.process({
      message: userMessage,
      userId,
      conversationHistory,
      previousResponses
    });

    // Check if we should use fallback response
    if (nlpAnalysis.requiresClarification && nlpAnalysis.fallbackResponse) {
      console.log('📤 Using fallback response (low confidence)');
      const fallbackMsg = nlpAnalysis.fallbackResponse.message;
      
      // Add to memory
      conversationMemory.addMessage(userId, 'user', userMessage);
      conversationMemory.addMessage(userId, 'assistant', fallbackMsg);
      
      return fallbackMsg;
    }

    // Phase 2: Build enhanced system prompt with NLP guidance
    const enhancedSystemPrompt = await buildEnhancedSystemPrompt(
      messages,
      nlpAnalysis,
      context
    );

    // Phase 3: Generate AI response
    console.log('\n🤖 Generating AI response...');
    const enhancedMessages = [
      {
        role: 'system',
        content: enhancedSystemPrompt
      },
      ...conversationHistory.slice(-6), // Last 3 exchanges
      {
        role: 'user',
        content: userMessage
      }
    ];

    const params = getParameters();
    const response = await generateWithHarmony({
      messages: enhancedMessages,
      params
    });

    console.log(`✅ AI Response Generated: ${response.substring(0, 100)}...`);

    // Phase 4: Validate response quality
    const validation = await enhancedNLPPipeline.validateResponse(
      response,
      userMessage,
      previousResponses
    );

    if (!validation.isValid) {
      console.warn('⚠️ Response validation issues detected:');
      validation.issues.forEach(issue => console.warn(`   - ${issue}`));
      
      // If critical issues, use fallback
      if (validation.issues.some(issue => issue.includes('Language mismatch'))) {
        const language = detectLanguage(userMessage);
        const fallbackObj = nlpAnalysis.fallbackResponse;
        const fallbackMsg = fallbackObj 
          ? fallbackObj.message 
          : generateSimpleFallback(language);
        
        conversationMemory.addMessage(userId, 'user', userMessage);
        conversationMemory.addMessage(userId, 'assistant', fallbackMsg);
        
        return fallbackMsg;
      }
    }

    // Phase 5: Add to memory and return
    conversationMemory.addMessage(userId, 'user', userMessage);
    conversationMemory.addMessage(userId, 'assistant', response);

    console.log('✅ === Response Generation Complete ===\n');
    return response;

  } catch (error) {
    console.error('❌ Error in enhanced response generation:', error);
    
    // Fallback to safe response
    const language = detectLanguage(userMessage);
    const fallback = language === 'ar'
      ? 'عذراً، فيه مشكلة مؤقتة. ممكن تعيد المحاولة؟'
      : 'Sorry, there was a temporary issue. Could you please try again?';
    
    return fallback;
  }
}

/**
 * Build enhanced system prompt with NLP analysis guidance
 */
async function buildEnhancedSystemPrompt(
  originalMessages: any[],
  nlpAnalysis: any,
  context: any
): Promise<string> {
  const systemMessage = originalMessages.find((m: any) => m.role === 'system');
  let prompt = systemMessage?.content || getDefaultSystemPrompt();

  // Add NLP analysis guidance
  prompt += '\n\n🧠 === NLP ANALYSIS & GUIDANCE ===\n';
  
  // Intent information
  prompt += `\n📌 DETECTED INTENT: ${nlpAnalysis.intent.primary} (${(nlpAnalysis.intent.confidence * 100).toFixed(0)}% confidence)\n`;
  prompt += `   Tone: ${nlpAnalysis.intent.tone}\n`;
  
  if (nlpAnalysis.intent.secondary.length > 0) {
    prompt += `   Secondary Intents: ${nlpAnalysis.intent.secondary.join(', ')}\n`;
  }

  // Semantic context
  if (nlpAnalysis.semantic.hasImplicitReference) {
    prompt += `\n🔗 CONTEXT REFERENCE:\n`;
    prompt += `   User is referencing previous conversation.\n`;
    if (nlpAnalysis.semantic.possibleReference) {
      prompt += `   Previous context: "${nlpAnalysis.semantic.possibleReference.substring(0, 100)}"\n`;
    }
    prompt += `   ⚠️ IMPORTANT: Address this in context of what was discussed before!\n`;
  }

  // Response guidance
  const guidance = nlpAnalysis.responseGuidance;
  
  if (guidance.contextToInclude && guidance.contextToInclude.length > 0) {
    prompt += `\n✅ MUST INCLUDE IN RESPONSE:\n`;
    guidance.contextToInclude.forEach((item: string, i: number) => {
      prompt += `   ${i + 1}. ${item}\n`;
    });
  }

  if (guidance.warningsToAvoid && guidance.warningsToAvoid.length > 0) {
    prompt += `\n🚫 CRITICAL - NEVER DO THIS:\n`;
    guidance.warningsToAvoid.forEach((item: string, i: number) => {
      prompt += `   ${i + 1}. ${item}\n`;
    });
  }

  // Add stock data (from original implementation)
  const branchesWithStock = await getBranchDataWithStock();
  if (branchesWithStock.length > 0) {
    prompt += '\n\n📦 CURRENT STOCK AVAILABILITY:\n';
    branchesWithStock.forEach((branch: any) => {
      prompt += `\n🏪 ${branch.name} (${branch.location}):\n`;
      prompt += `   📞 ${branch.contact_number}\n`;
      if (branch.products && branch.products.length > 0) {
        branch.products.slice(0, 10).forEach((product: any) => {
          prompt += `   - ${product.name}: ${product.stock} in stock, ${product.price} OMR\n`;
        });
      }
    });
  }

  // Add knowledge base
  if (agentSettings.knowledge_base) {
    prompt += '\n\n📚 KNOWLEDGE BASE:\n' + agentSettings.knowledge_base;
  }

  // Add custom instructions
  if (agentSettings.custom_instructions?.free_form_instructions) {
    prompt += '\n\n⚡ RESPONSE STYLE:\n' + agentSettings.custom_instructions.free_form_instructions;
  }

  return prompt;
}

/**
 * Get default system prompt
 */
function getDefaultSystemPrompt(): string {
  return `You are ${agentSettings.agent_identity.name}, a ${agentSettings.agent_identity.role} at MOBPC Oman.

**Your Role:**
- Help customers with product inquiries, pricing, and availability
- Provide information about MOBPC branches and services
- Communicate naturally in both Arabic and English
- Match the customer's communication style

**Critical Rules:**
- Never repeat greetings if you've already introduced yourself
- Keep responses concise and natural (2-4 sentences usually)
- Always be helpful and suggest alternatives when needed
- Use live stock data to answer availability questions accurately`;
}

/**
 * Load branch data with stock (from original)
 */
async function getBranchDataWithStock(): Promise<any[]> {
  try {
    const branchManager = require('../../util/branchManager');
    const branches = await branchManager.getAllBranches();
    const branchesWithStock = [];
    
    for (const branch of branches) {
      const stock = await branchManager.getBranchStock(branch.id, 20);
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
    console.error('Failed to load branch stock data:', error);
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

/**
 * Generate simple fallback
 */
function generateSimpleFallback(language: 'ar' | 'en'): string {
  return language === 'ar'
    ? 'ممكن توضح السؤال أكثر؟ حتى أقدر أساعدك بشكل أفضل.'
    : 'Could you clarify your question? I want to help you better.';
}

export { getResponseEnhanced, getResponseEnhanced as default };
