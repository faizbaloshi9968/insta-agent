/**
 * Conversation Memory Demo
 * 
 * This example demonstrates how the conversation memory and context control
 * system works to maintain context throughout a conversation.
 */

import conversationMemory from '../util/conversationMemory';
import contextController from '../util/contextController';
import responseGenerator from '../util/responseGenerator';
import languageDetector from '../util/languageDetector';

/**
 * Simulate a conversation to demonstrate memory capabilities
 */
async function simulateConversation() {
  console.log("CONVERSATION MEMORY DEMONSTRATION");
  console.log("=================================\n");
  
  // Create a test user ID
  const userId = "test_user_" + Date.now();
  
  // Simulate a conversation
  const conversation = [
    {
      user: "Hi, I'm looking for a gaming PC",
      ai: "Hey there! Welcome to MOBPC. What kind of games do you usually play? This will help me recommend the right PC for you."
    },
    {
      user: "I play a lot of Fortnite and Call of Duty",
      ai: "Nice choices! For Fortnite and Call of Duty, you'll want a PC with a good graphics card. What's your budget for this gaming setup?"
    },
    {
      user: "My budget is around 500 OMR",
      ai: "Got it! With a 500 OMR budget, we can build you a solid mid-range gaming PC that will handle Fortnite and Call of Duty well. Would you prefer an Intel or AMD processor?"
    },
    {
      user: "I prefer AMD actually",
      ai: "Great choice! AMD offers excellent performance for the price. We can put together an AMD Ryzen 5 system with an RX 6600 graphics card within your 500 OMR budget. Would you like me to show you some options?"
    }
  ];
  
  // Process the conversation
  console.log("INITIAL CONVERSATION:");
  // Use traditional for loop instead of entries() for better compatibility
  for (let index = 0; index < conversation.length; index++) {
    const exchange = conversation[index];
    console.log(`\nUser: ${exchange.user}`);
    
    // Process the message and build context
    const messageContext = contextController.processMessage(userId, exchange.user);
    console.log(`[Context] Topics: ${messageContext.topics.join(', ')}`);
    console.log(`[Context] Entities: ${JSON.stringify(messageContext.entities)}`);
    
    // Store the AI response
    conversationMemory.addMessage(userId, {
      role: 'assistant',
      content: exchange.ai,
      topics: messageContext.topics
    });
    
    console.log(`AI: ${exchange.ai}`);
  }
  
  // Show what's in memory
  console.log("\nMEMORY CONTENTS:");
  const memoryContents = conversationMemory.getRecentContext(userId);
  console.log(`Active topics: ${memoryContents.activeTopics.join(', ')}`);
  console.log(`Messages stored: ${memoryContents.messages.length}`);
  
  // Simulate coming back to the conversation later
  console.log("\nRETURNING TO CONVERSATION AFTER SOME TIME:");
  
  // Force a conversation reset by mocking the time
  const memory = conversationMemory.loadMemory(userId);
  memory.lastInteraction = Date.now() - (25 * 60 * 60 * 1000); // 25 hours ago
  conversationMemory.isConversationReset(userId); // This will detect the reset
  
  // New user message
  const newUserMessage = "Hey, do you have any ASUS monitors?";
  console.log(`\nUser: ${newUserMessage}`);
  
  // Generate an AI response with context
  const contextAwareResponse = "I see you were looking at AMD gaming PCs earlier. Yes, we have several ASUS monitors that would pair nicely with the AMD system we discussed. What size and refresh rate are you looking for?";
  const enhancedResponse = responseGenerator.generateResponse(userId, newUserMessage, contextAwareResponse);
  
  console.log(`AI: ${enhancedResponse}`);
  
  // Demonstrate reference to previous conversation
  const followUpMessage = "I think I want a 27-inch monitor";
  console.log(`\nUser: ${followUpMessage}`);
  
  const followUpContext = contextController.processMessage(userId, followUpMessage);
  console.log(`[Context] Reference available: ${followUpContext.reference !== null ? 'Yes' : 'No'}`);
  
  const followUpResponse = "Great choice! For your AMD gaming PC with a budget of 500 OMR, I'd recommend the ASUS VG27AQ - it's a 27-inch monitor with 165Hz refresh rate and works perfectly for games like Fortnite and Call of Duty. Would you like to see more options?";
  const enhancedFollowUp = responseGenerator.generateResponse(userId, followUpMessage, followUpResponse);
  
  console.log(`AI: ${enhancedFollowUp}`);
  
  // Show memory summary
  console.log("\nCONTEXT SUMMARY:");
  console.log(contextController.generateContextSummary(userId));
}

/**
 * Real-world implementation of handling a user message with memory
 */
function handleUserMessage(userId: string, userMessage: string): string {
  // 1. Process the message to extract context
  const messageContext = contextController.processMessage(userId, userMessage);
  
  // 2. Detect language
  const language = languageDetector.detectLanguage(userMessage);
  
  // 3. Generate an AI prompt with context
  const contextPrompt = responseGenerator.generatePromptWithContext(userId, userMessage);
  
  // 4. In a real implementation, you would call your AI service here
  // const aiResponse = await callAIService(contextPrompt);
  
  // For demo purposes, generate a mock response
  let aiResponse = "";
  if (userMessage.toLowerCase().includes('gaming pc')) {
    aiResponse = language === 'ar' 
      ? 'لدينا مجموعة رائعة من أجهزة الألعاب! ما هي الألعاب التي تلعبها عادة؟' 
      : 'We have an amazing selection of gaming PCs! What games do you usually play?';
  } else if (userMessage.toLowerCase().includes('budget') || userMessage.includes('سعر')) {
    aiResponse = language === 'ar'
      ? 'رائع! بناءً على ميزانيتك، يمكننا تقديم بعض الخيارات الممتازة. هل تفضل AMD أو Intel؟'
      : 'Great! Based on your budget, we can offer some excellent options. Do you prefer AMD or Intel?';
  } else {
    aiResponse = language === 'ar'
      ? 'كيف يمكنني مساعدتك اليوم في MOBPC؟'
      : 'How can I help you with MOBPC today?';
  }
  
  // 5. Enhance the response with memory context
  const enhancedResponse = responseGenerator.generateResponse(userId, userMessage, aiResponse);
  
  return enhancedResponse;
}

/**
 * Example of how to integrate with the main application
 * 
 * In your main application, you would:
 * 
 * 1. Import the conversation memory modules:
 *    - conversationMemory
 *    - contextController
 *    - responseGenerator
 * 
 * 2. When receiving a user message:
 *    - Process the message with contextController
 *    - Generate context-aware AI prompts
 *    - Enhance AI responses with memory references
 * 
 * 3. Regularly maintain the memory:
 *    - conversationMemory.cleanupOldMemories()
 */

export { simulateConversation, handleUserMessage };
