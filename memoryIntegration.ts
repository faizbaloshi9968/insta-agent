/**
 * Memory Integration
 * 
 * This file serves as the integration point between the conversation memory system
 * and the main Instagram chatbot application. It provides a simplified interface
 * for using memory features in the main application flow.
 */

import conversationMemory from './util/conversationMemory';
import contextController from './util/contextController';
import responseGenerator from './util/responseGenerator';
import languageDetector from './util/languageDetector';
import configManager from './util/agentConfigManager';

/**
 * Main function to process an incoming user message
 * 
 * @param userId The Instagram user ID
 * @param userMessage The message from the user
 * @param aiResponse The initial AI-generated response (before memory enhancement)
 * @returns Enhanced response with context from conversation memory
 */
export function processUserMessage(userId: string, userMessage: string, aiResponse: string): string {
  // 1. Process the message to build context
  const messageContext = contextController.processMessage(userId, userMessage, 'user');
  
  // 2. Enhance the response with context references
  const enhancedResponse = responseGenerator.generateResponse(
    userId, 
    userMessage,
    aiResponse
  );
  
  return enhancedResponse;
}

/**
 * Generate a context-aware prompt for the AI model
 * 
 * @param userId The Instagram user ID
 * @param userMessage The message from the user
 * @returns A prompt containing conversation context and history
 */
export function generateContextAwarePrompt(userId: string, userMessage: string): string {
  return responseGenerator.generatePromptWithContext(userId, userMessage);
}

/**
 * Handle returning users with a contextually appropriate greeting
 * 
 * @param userId The Instagram user ID
 * @param language The detected language ('en' or 'ar')
 * @returns A contextually appropriate greeting or empty string
 */
export function handleReturningUser(userId: string, language: 'en' | 'ar' = 'en'): string {
  // Check if this is a conversation reset
  const isReset = conversationMemory.isConversationReset(userId);
  
  if (isReset) {
    // Mark conversation as reset
    conversationMemory.markConversationReset(userId);
    
    // Return appropriate greeting
    return contextController.getGreeting(userId, language);
  }
  
  return '';
}

/**
 * Extract previous preferences and interests
 * 
 * @param userId The Instagram user ID
 * @returns Object containing user preferences and interests
 */
export function getUserPreferences(userId: string): {
  interests: string[],
  preferences: Record<string, any>,
  language: string
} {
  const context = conversationMemory.getRecentContext(userId);
  const memory = conversationMemory.loadMemory(userId);
  
  return {
    interests: context.activeTopics || [],
    preferences: context.preferences || {},
    language: memory.language
  };
}

/**
 * Update user preferences based on their message
 * 
 * @param userId The Instagram user ID
 * @param type Preference type (e.g. 'budget', 'brand')
 * @param value The preference value
 * @param source Whether it was explicitly stated or inferred
 */
export function updateUserPreference(
  userId: string, 
  type: string, 
  value: any,
  source: 'explicit' | 'inferred' = 'inferred'
): void {
  conversationMemory.addPreference(userId, type, value, source);
}

/**
 * Get last N messages of the conversation
 * 
 * @param userId The Instagram user ID
 * @param count Number of messages to retrieve (default: 10)
 * @returns Array of previous messages
 */
export function getRecentMessages(userId: string, count: number = 10): any[] {
  const context = conversationMemory.getRecentContext(userId);
  return context.messages.slice(-count);
}

/**
 * Maintenance function to clean up old memories
 * 
 * Call this function periodically (e.g., once a day) to prevent memory buildup
 */
export function performMemoryMaintenance(): void {
  conversationMemory.cleanupOldMemories(
    configManager.getSection('memory').context_lifespan_days
  );
}

/**
 * Should be called when the Instagram bot starts up
 * 
 * Initializes the memory system
 */
export function initializeMemorySystem(): void {
  // Make sure memory directories exist
  // (This happens automatically when adding messages)
  
  // Log memory system initialization
  console.log('Conversation memory system initialized');
  console.log(`Memory storage: ${conversationMemory.MEMORY_DIR}`);
  console.log(`Memory limit: ${conversationMemory.MEMORY_LIMIT} messages`);
}

/**
 * FOR TESTING: Simulate a full conversation with memory
 */
export function runMemoryTest(): void {
  const testUserId = `test_${Date.now()}`;
  const exchanges = [
    { user: "Hi there, I'm looking for a gaming PC", ai: "Hey! What kind of games do you play?" },
    { user: "I play Fortnite and Call of Duty", ai: "Nice! For those games, you'll want something with a good graphics card. What's your budget?" },
    { user: "Around 500 OMR", ai: "Got it. At that budget, we can build you a great mid-range gaming PC. Are you interested in AMD or Intel?" },
    { user: "AMD please", ai: "Great choice! AMD gives excellent performance for the price. Let me show you some options that would work well." }
  ];
  
  console.log("MEMORY TEST CONVERSATION:");
  
  exchanges.forEach(exchange => {
    console.log(`\nUser: ${exchange.user}`);
    const enhancedResponse = processUserMessage(testUserId, exchange.user, exchange.ai);
    console.log(`AI: ${enhancedResponse}`);
  });
  
  console.log("\nMEMORY TEST - SIMULATING CONVERSATION RESET");
  
  // Force reset by modifying last interaction time
  const memory = conversationMemory.loadMemory(testUserId);
  memory.lastInteraction = Date.now() - (25 * 60 * 60 * 1000); // 25 hours ago
  
  // New message after reset
  const newMessage = "Hi, do you have any ASUS monitors?";
  console.log(`\nUser: ${newMessage}`);
  const resumeResponse = "Yes, we have several ASUS monitors in stock! For gaming, I'd recommend the ASUS VG27AQ or the TUF Gaming series. What size are you looking for?";
  const enhancedResumeResponse = processUserMessage(testUserId, newMessage, resumeResponse);
  console.log(`AI: ${enhancedResumeResponse}`);
  
  // Should reference previous conversation
  console.log("\nMEMORY CONTEXT SUMMARY:");
  console.log(contextController.generateContextSummary(testUserId));
}

// Export key functions for integration
export default {
  processUserMessage,
  generateContextAwarePrompt,
  handleReturningUser,
  getUserPreferences,
  updateUserPreference,
  getRecentMessages,
  performMemoryMaintenance,
  initializeMemorySystem,
  runMemoryTest
};
