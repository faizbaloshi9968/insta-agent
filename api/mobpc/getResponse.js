/**
 * MOBPC Response Generator with GPT-OSS-20B Integration
 * 
 * Includes conversation memory and dialect matching for naturally
 * adaptive conversations that mirror customer communication style.
 */

const fs = require('fs');
const path = require('path');
const { generateWithHarmony, getParameters, MODEL_ID } = require('./harmonyClient');
const conversationMemory = require('../../util/conversationMemory');

// Load branch and stock data from Supabase
async function getBranchDataWithStock() {
  try {
    const branchManager = require('../../util/branchManager');
    
    // Get all branches
    const branches = await branchManager.getAllBranches();
    
    // For each branch, get stock summary
    const branchesWithStock = [];
    for (const branch of branches) {
      const stock = await branchManager.getBranchStock(branch.id, 20); // Get top 20 products
      
      branchesWithStock.push({
        name: branch.name,
        location: branch.location,
        contact_number: branch.contact_number,
        products: stock.map(item => ({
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

// REFACTOR 2024: Load unified agent settings instead of separate configs
let agentSettings;
try {
  agentSettings = JSON.parse(fs.readFileSync(path.join(__dirname, '../../config/agent_settings.json'), 'utf8'));
} catch (error) {
  console.error('Failed to load agent settings:', error);
  // Fallback settings
  agentSettings = {
    agent_identity: { name: 'Haitham', role: 'Customer Service Representative' },
    ai_model: { model: MODEL_ID, provider: 'huggingface' },
    conversation_settings: { languages: ['arabic', 'english'] }
  };
}

// Function to reload settings without restarting server
function reloadSettings() {
  try {
    agentSettings = JSON.parse(fs.readFileSync(path.join(__dirname, '../../config/agent_settings.json'), 'utf8'));
    console.log('✅ Agent settings reloaded');
    return true;
  } catch (error) {
    console.error('Failed to reload settings:', error);
    return false;
  }
}

// Arabic Unicode ranges for language detection
const arabicPattern = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

// Detect language from text
function detectLanguage(text) {
  return arabicPattern.test(text) ? 'ar' : 'en';
}

/**
 * Get AI response for the given messages
 * @param {Object} options Configuration options
 * @param {Array} options.messages Array of message objects with role and content
 * @param {string} options.userId User ID for tracking
 * @returns {Promise<string>} Generated response
 */
async function getResponse({ messages, userId = 'default-user' }) {
  // Detect language from the last message
  const lastMessage = messages[messages.length - 1]?.content || '';
  const language = detectLanguage(lastMessage);
  
  // Add user message to memory
  conversationMemory.addMessage(userId, 'user', lastMessage);
  
  // Get conversation context
  const context = conversationMemory.getContext(userId);
  
  // REFACTOR 2024: Use unified agent settings
  reloadSettings(); // Hot reload settings
  
  // Check for API key
  const apiKey = process.env.HUGGINGFACE_API_KEY;
  if (!apiKey) {
    throw new Error("HUGGINGFACE_API_KEY is not set in environment variables");
  }

  try {
    console.log(`Using ${language.toUpperCase()} config with GPT-OSS-20B`);
    console.log(`Model: ${MODEL_ID}`);
    console.log(`User ${userId} style:`, context.detectedStyle);
    
    // Build enhanced messages with context (now async to load stock)
    const enhancedMessages = await buildMessagesWithContext(messages, context);
    
    // Get optimal parameters with high temperature for naturally human responses
    const params = getParameters();
    
    // Get response from GPT-OSS-20B
    console.log('🚀 Sending request to GPT-OSS-20B with conversation context...');
    const response = await generateWithHarmony({ 
      messages: enhancedMessages,
      params
    });
    
    console.log('✅ Received GPT-OSS-20B response:', response.substring(0, 100) + (response.length > 100 ? '...' : ''));
    
    // Add assistant response to memory
    conversationMemory.addMessage(userId, 'assistant', response);
    
    return response;
  } catch (error) {
    console.error("Error in getResponse:", error);
    throw error;
  }
}

/**
 * Build messages array with conversation context
 * @param {Array} messages Original messages
 * @param {Object} context Conversation context
 * @returns {Array} Enhanced messages
 */
async function buildMessagesWithContext(messages, context) {
  const enhancedMessages = [];
  
  // Get the system message
  const systemMessage = messages.find(m => m.role === 'system');
  
  // Build enhanced system message with style context and custom instructions
  if (systemMessage) {
    let enhancedContent = systemMessage.content;
    
    // Add LIVE stock information from Supabase
    const branchesWithStock = await getBranchDataWithStock();
    if (branchesWithStock.length > 0) {
      enhancedContent += '\n\n📦 CURRENT STOCK AVAILABILITY (LIVE FROM DATABASE):\n';
      branchesWithStock.forEach(branch => {
        enhancedContent += `\n🏪 ${branch.name} (${branch.location}):\n`;
        enhancedContent += `   📞 ${branch.contact_number}\n`;
        if (branch.products && branch.products.length > 0) {
          enhancedContent += `   Available Products:\n`;
          branch.products.slice(0, 10).forEach(product => {
            enhancedContent += `   - ${product.name}: ${product.stock} in stock, ${product.price} OMR\n`;
          });
        } else {
          enhancedContent += `   No products currently in stock\n`;
        }
      });
      enhancedContent += '\n⚠️ USE THIS LIVE STOCK DATA TO ANSWER CUSTOMER QUESTIONS!\n';
    }
    
    // REFACTOR 2024: Add custom instructions to prevent mid-conversation introductions
    const hasIntroduced = context.conversationHistory && 
      context.conversationHistory.some(msg => 
        msg.role === 'assistant' && 
        (msg.content.includes('Haitham') || msg.content.includes('هيثم'))
      );
    
    if (hasIntroduced) {
      enhancedContent += '\n\nCRITICAL: You have already introduced yourself in this conversation. DO NOT introduce yourself again. DO NOT say your name unless specifically asked.';
    } else if (context.messageCount === 0) {
      enhancedContent += '\n\nThis is the first message in a new conversation. Briefly introduce yourself as Haitham from MOBPC.';
    }
    
    // Add conversation context awareness
    if (context.conversationHistory && context.conversationHistory.length > 0) {
      enhancedContent += '\n\n🔥 CRITICAL - CONVERSATION CONTEXT:\n';
      enhancedContent += 'This is a CONTINUING conversation. The customer just sent a follow-up message.\n\n';
      
      // Get last few messages for context
      const recentMessages = context.conversationHistory.slice(-4);
      enhancedContent += '📜 RECENT CONVERSATION:\n';
      recentMessages.forEach((msg, i) => {
        const role = msg.role === 'user' ? 'Customer' : 'You';
        const content = msg.content.substring(0, 100);
        enhancedContent += `${i + 1}. ${role}: "${content}"\n`;
      });
      
      enhancedContent += '\n⚠️ IMPORTANT RULES FOR FOLLOW-UP QUESTIONS:\n';
      enhancedContent += '1. If customer asks "وفرع X؟" or "And branch X?" - they are asking about THE SAME PRODUCT from previous message\n';
      enhancedContent += '2. If customer says "ماذا عن..." or "what about..." - they are referring to something from conversation\n';
      enhancedContent += '3. If they mention just a branch name - check if they asked about a product before\n';
      enhancedContent += '4. ALWAYS reference what was discussed before when answering\n';
      enhancedContent += '5. Short follow-ups like "وبركاء؟" mean "What about Barka branch for that same product?"\n\n';
      
      enhancedContent += 'READ THE CONVERSATION ABOVE and understand what they are asking about!\n';
    }
    
    // Add knowledge base (simplified single field)
    if (agentSettings.knowledge_base) {
      enhancedContent += '\n\n📚 COMPANY KNOWLEDGE BASE:\n' + agentSettings.knowledge_base;
    }
    
    // Add custom instructions from settings
    if (agentSettings.custom_instructions) {
      const instructions = agentSettings.custom_instructions;
      
      if (instructions.free_form_instructions) {
        enhancedContent += '\n\n⚡ HOW TO RESPOND (CRITICAL):\n' + instructions.free_form_instructions;
      }
      
      // Add system rules
      if (instructions.system_rules && instructions.system_rules.length > 0) {
        enhancedContent += '\n\n🚨 SYSTEM RULES (MUST FOLLOW):\n';
        instructions.system_rules.forEach((rule, i) => {
          enhancedContent += `${i + 1}. ${rule}\n`;
        });
      }
    }
    
    // Add style matching instructions
    if (context.detectedStyle.language) {
      enhancedContent += `\n\nCustomer Communication Style:`;
      
      if (context.detectedStyle.language === 'arabic') {
        enhancedContent += `\n- Language: Arabic`;
        if (context.detectedStyle.dialect) {
          enhancedContent += `\n- Dialect: ${context.detectedStyle.dialect}`;
        }
      } else if (context.detectedStyle.language === 'english') {
        enhancedContent += `\n- Language: English`;
        if (context.detectedStyle.dialect) {
          enhancedContent += `\n- Style: ${context.detectedStyle.dialect}`;
        }
      }
      
      if (context.detectedStyle.formality) {
        enhancedContent += `\n- Formality: ${context.detectedStyle.formality}`;
      }
      
      if (context.detectedStyle.uses_emojis) {
        enhancedContent += `\n- Uses emojis: Yes`;
      }
      
      enhancedContent += `\n\nPlease naturally match the customer's communication style in your response.`;
    }
    
    enhancedMessages.push({
      role: 'system',
      content: enhancedContent
    });
  }
  
  // Add recent conversation history if available
  if (context.conversationHistory && context.conversationHistory.length > 2) {
    // Add the last few exchanges for context (but not all to avoid confusion)
    const recentHistory = context.conversationHistory.slice(-6, -1); // Last 3 exchanges, excluding current
    
    for (const msg of recentHistory) {
      if (msg.role === 'user' || msg.role === 'assistant') {
        enhancedMessages.push({
          role: msg.role,
          content: msg.content
        });
      }
    }
  }
  
  // Add the current user message
  const currentUserMessage = messages[messages.length - 1];
  if (currentUserMessage && currentUserMessage.role === 'user') {
    enhancedMessages.push(currentUserMessage);
  }
  
  return enhancedMessages;
}

module.exports = {
  getResponse,
  detectLanguage,
  default: getResponse
};
