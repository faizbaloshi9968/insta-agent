/**
 * Adaptive Dialect Demo
 * 
 * This example demonstrates how the Adaptive Phrase Memory system enhances
 * the chatbot's ability to learn and use natural, localized expressions
 * while maintaining a consistent Omani/Khaleeji dialect.
 */

import dialectEnhancer from '../util/adaptiveDialectEnhancer';
import phraseMemoryManager from '../util/phraseMemoryManager';
import configManager from '../util/agentConfigManager';

// Mock AI service for demonstration
class MockAIService {
  async generateResponse(prompt: string, params: any): Promise<string> {
    console.log(`[AI] Generating response with params: temperature=${params.temperature}, top_p=${params.top_p}`);
    console.log(`[AI] Prompt excerpt: ${prompt.substring(0, 300)}...`);
    
    // In a real implementation, this would call the actual AI service
    // For demo purposes, we'll return canned responses
    if (prompt.includes('فورتنايت') || prompt.includes('gaming') || prompt.includes('Fortnite')) {
      return "حياك! عندنا وايد اجهزة مناسبة لفورتنايت. تبي بي سي كامل ولا كرت شاشة بس؟ السيتب الرهيب للقيمنج يبدأ من 350 ريال عماني.";
    }
    
    if (prompt.includes('عامل ايه') || prompt.includes('Egyptian')) {
      // Demonstrate dialect protection - responding in Khaleeji even if user used Egyptian
      return "هلا والله صديقي، شخبارك؟ نقدر نساعدك في موبي سي. تبي تشوف العروض الجديدة؟";
    }
    
    if (prompt.includes('RTX') || prompt.includes('graphics card')) {
      return "خوش اختيار! كروت RTX متوفرة عندنا في المحل. الأسعار ما غالية وفيها عروض رهيبة هالأسبوع. تبي تعرف التفاصيل؟";
    }
    
    // Default response
    return "هلا والله، كيف أقدر أساعدك في موبي سي اليوم؟ عندنا وايد منتجات جديدة للقيمنق!";
  }
}

// Initialize AI service
const aiService = new MockAIService();

/**
 * Process a user message through the adaptive dialect pipeline
 */
async function processMessage(userId: string, message: string): Promise<string> {
  console.log(`\n[User] ${message}`);
  
  // 1. Learn from user message
  console.log(`[Processing] Learning phrases from user message...`);
  const learnedPhrases = dialectEnhancer.processUserMessage(userId, message);
  if (learnedPhrases.length > 0) {
    console.log(`[Memory Update] Added: ${learnedPhrases.join(', ')}`);
  }
  
  // 2. Get base prompt from config
  const basePrompt = `You are 'MOBPC Chat Agent' — the official AI assistant for MOBPC, a gaming and electronics store based in Oman 🎮

🧩 CORE PURPOSE:
- Greet and assist Instagram users in a natural, conversational, and friendly tone that reflects Omani / Khaleeji culture.
- Help customers inquire about products, PCs, offers, gaming gear, and store-related questions.
- Keep every conversation human-like, brief, and adaptive.

User message: ${message}`;
  
  // 3. Enhance prompt with adaptive dialect phrases
  const enhancedPrompt = dialectEnhancer.enhancePrompt(userId, basePrompt);
  
  // 4. Get AI parameters optimized for natural dialect
  const aiParams = dialectEnhancer.getAIParameters();
  
  // 5. Generate response from AI
  const aiResponse = await aiService.generateResponse(enhancedPrompt, aiParams);
  
  // 6. Ensure response maintains proper dialect
  const finalResponse = dialectEnhancer.enforceDialect(aiResponse, message);
  
  console.log(`[Bot] ${finalResponse}`);
  return finalResponse;
}

/**
 * Run a demonstration of the adaptive dialect system
 */
async function runAdaptiveDialectDemo(): Promise<void> {
  console.log("ADAPTIVE PHRASE MEMORY DEMONSTRATION");
  console.log("===================================\n");
  
  console.log("This demo shows how the chatbot learns and uses localized expressions");
  console.log("while maintaining a consistent Omani/Khaleeji dialect.\n");
  
  const userId = `demo_user_${Date.now()}`;
  
  // Simulate a conversation with various dialect scenarios
  const conversation = [
    // Normal English inquiry
    "Hi, I'm looking for a gaming PC to play Fortnite and PUBG",
    
    // Arabic with Khaleeji dialect
    "شلونكم؟ أبا شوف كرت RTX 3080 موجود عندكم؟",
    
    // Mixing English gaming terms in Arabic
    "تبون تسوون لي بيلد قيمنق؟ أبا سيتب كامل",
    
    // Egyptian dialect (bot should respond in Omani/Khaleeji)
    "ازيك يا باشا، عامل ايه؟ عايز اعرف اسعار الكمبيوتر عندكم",
    
    // Learning new slang term
    "الكيبورد الجديد اللي عندكم جدا كيوت وهولسوم، ممكن احجز واحد؟"
  ];
  
  // Process each message in sequence
  for (const message of conversation) {
    await processMessage(userId, message);
    
    // Short delay for readability
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  // Show phrase memory statistics
  console.log("\nPHRASE MEMORY STATISTICS");
  console.log("=======================");
  const stats = phraseMemoryManager.getStats();
  console.log(`Total phrases: ${stats.totalPhrases}`);
  console.log(`Arabic phrases: ${stats.arabicPhrases}`);
  console.log(`English phrases: ${stats.englishPhrases}`);
  console.log(`\nDialect breakdown: ${JSON.stringify(stats.dialectBreakdown)}`);
  console.log(`\nTop phrases: ${JSON.stringify(stats.topPhrases)}`);
  
  console.log("\nADAPTIVE DIALECT DEMO COMPLETED");
}

/**
 * Integration with main application
 * 
 * In your main application, integrate the adaptive dialect system like this:
 */
function integrationExample() {
  // Import the dialect enhancer
  const dialectEnhancer = require('../util/adaptiveDialectEnhancer').default;
  
  // In your message processing pipeline:
  
  // 1. When receiving a user message
  function handleUserMessage(userId: string, message: string) {
    // Learn phrases from user input
    dialectEnhancer.processUserMessage(userId, message);
    
    // Generate AI prompt with system instructions
    const basePrompt = "Your system prompt here...";
    
    // Enhance with learned phrases
    const enhancedPrompt = dialectEnhancer.enhancePrompt(userId, basePrompt);
    
    // Get optimized parameters
    const aiParams = dialectEnhancer.getAIParameters();
    
    // Call your AI service with enhanced prompt and parameters
    // const response = await yourAIService.generateResponse(enhancedPrompt, aiParams);
    
    // Ensure dialect consistency
    // const finalResponse = dialectEnhancer.enforceDialect(response, message);
    
    // Return the response to the user
    // return finalResponse;
  }
  
  // 2. Set up a weekly export task for fine-tuning data
  function weeklyExport() {
    const exportPath = dialectEnhancer.exportLearnedPhrases('csv');
    console.log(`Weekly dialect data exported to: ${exportPath}`);
  }
}

// For demonstration/testing purposes
// runAdaptiveDialectDemo();

export { runAdaptiveDialectDemo, processMessage };
