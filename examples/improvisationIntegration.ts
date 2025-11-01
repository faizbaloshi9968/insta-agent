/**
 * Example of how to integrate the conversation improvisation features
 * with the main MOBPC chatbot application
 */

import messageEnhancer from '../util/messageEnhancer';
import conversationImprover from '../util/conversationImprovement';

/**
 * Example function showing how to use the message enhancer in the main application flow
 */
async function processUserMessageExample(userId: string, userMessage: string, isFirstInteraction = false): Promise<string> {
  // 1. Detect language from user message
  const language = conversationImprover.determineLanguage(userMessage);
  
  // 2. Determine if this is a returning user
  const isReturningUser = conversationImprover.isReturningUser(userId);
  
  // 3. Get user conversation memory
  const memory = conversationImprover.getOrCreateMemory(userId);
  
  console.log(`Processing message from ${isReturningUser ? 'returning' : 'new'} user in ${language} language`);
  
  // 4. In the real application, you would now generate the AI response
  // This is just a placeholder for demonstration
  let aiResponse = "Welcome to MOBPC! How can I help you today? We have great gaming PCs and components!";
  
  if (language === 'ar') {
    aiResponse = "أهلا بك في MOBPC! كيف يمكنني مساعدتك اليوم؟ لدينا أجهزة وقطع ألعاب رائعة!";
  }
  
  // 5. Enhance the AI response to sound more natural
  const enhancedResponse = messageEnhancer.enhanceMessage(
    userId, 
    aiResponse, 
    isFirstInteraction || conversationImprover.shouldUseGreeting(userId)
  );
  
  // 6. Track topics discussed (in a real app, you'd extract topics from the conversation)
  const exampleTopic = language === 'ar' ? 'كروت الشاشة' : 'graphics cards';
  conversationImprover.trackTopic(userId, exampleTopic);
  
  // 7. Return the enhanced response
  return enhancedResponse;
}

/**
 * Example of how the main application could integrate this functionality
 */
async function mainApplicationExample() {
  // Example user IDs
  const newUserId = 'user123';
  const returningUserId = 'user456';
  
  // Example messages
  const newUserMessage = "Hi there, I'm looking for a gaming PC";
  const returningUserMessageEn = "Do you have RTX 4080 in stock?";
  const returningUserMessageAr = "هل لديكم كرت شاشة RTX 4080 متوفر؟";
  
  // Example for a new user
  console.log("NEW USER INTERACTION:");
  const newUserResponse = await processUserMessageExample(newUserId, newUserMessage, true);
  console.log(`User: ${newUserMessage}`);
  console.log(`Bot: ${newUserResponse}`);
  
  // Example for a returning user (English)
  console.log("\nRETURNING USER INTERACTION (ENGLISH):");
  const returningResponseEn = await processUserMessageExample(returningUserId, returningUserMessageEn, false);
  console.log(`User: ${returningUserMessageEn}`);
  console.log(`Bot: ${returningResponseEn}`);
  
  // Example for a returning user (Arabic)
  console.log("\nRETURNING USER INTERACTION (ARABIC):");
  const returningResponseAr = await processUserMessageExample(returningUserId, returningUserMessageAr, false);
  console.log(`User: ${returningUserMessageAr}`);
  console.log(`Bot: ${returningResponseAr}`);
}

// This would be executed in the main application
// mainApplicationExample();

/**
 * How to integrate these improvements into the main application:
 * 
 * 1. Import the messageEnhancer and conversationImprover in your main bot file
 * 2. Before sending the AI response to the user, run it through messageEnhancer.enhanceMessage()
 * 3. Track conversation state using the conversationImprover functions
 * 4. Make sure to periodically run conversationImprover.cleanupOldMemories() to manage memory usage
 */

export { processUserMessageExample };
