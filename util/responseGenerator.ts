/**
 * Response Generator
 * 
 * This module leverages the conversation memory and context to generate
 * appropriate, contextually-aware responses that maintain continuity.
 */

import conversationMemory from './conversationMemory';
import contextController from './contextController';
import configManager from './agentConfigManager';
import languageDetector from './languageDetector';
import questionController from './questionController';

class ResponseGenerator {
  /**
   * Generate a response based on user message and conversation context
   */
  public generateResponse(userId: string, userMessage: string, aiResponse: string): string {
    // Process the user message to extract context
    const messageContext = contextController.processMessage(userId, userMessage);
    
    // Handle conversation reset (long time since last message)
    if (messageContext.isReset) {
      // Convert mixed language to default 'en' to avoid type error
      const language = messageContext.language === 'mixed' ? 'en' : messageContext.language;
      const greeting = contextController.getGreeting(userId, language);
      if (greeting) {
        // Add a gentle reset greeting to acknowledge the return
        return `${greeting} ${aiResponse}`;
      }
    }
    
    // Enhance the AI response with context references when appropriate
    let enhancedResponse = this.enhanceWithContext(userId, aiResponse, messageContext);
    
    // Control the number of questions based on config
    enhancedResponse = questionController.createNaturalResponse(
      enhancedResponse,
      this.extractKnownInfo(userId)
    );
    
    // Apply message rules from central config
    enhancedResponse = configManager.applyMessageRules(enhancedResponse);
    
    // Add the assistant's message to memory
    conversationMemory.addMessage(userId, {
      role: 'assistant',
      content: enhancedResponse,
      topics: messageContext.topics
    });
    
    return enhancedResponse;
  }
  
  /**
   * Enhance an AI response with contextual references when appropriate
   */
  private enhanceWithContext(userId: string, response: string, messageContext: any): string {
    // Get recent conversation context
    const context = conversationMemory.getRecentContext(userId);
    
    // If we have active topics and should include a reference
    if (context.activeTopics.length > 0 && contextController.shouldIncludeReference(response)) {
      const reference = conversationMemory.generateReference(userId);
      if (reference) {
        // If the reference is a question, ensure we don't have two questions
        if (reference.endsWith('?') && response.includes('?')) {
          // Replace the first question with our reference
          const parts = response.split('?');
          if (parts.length > 1) {
            return `${reference} ${parts[1].trim()}`;
          }
        }
        
        // Add reference at the beginning
        return `${reference} ${response}`;
      }
    }
    
    return response;
  }
  
  /**
   * Generate AI prompt with conversation context
   */
  public generatePromptWithContext(userId: string, userMessage: string): string {
    // Get recent conversation for context
    const context = conversationMemory.getRecentContext(userId);
    const language = languageDetector.detectLanguage(userMessage);
    
    // Get base prompt from config
    const basePrompt = "You are the MOBPC Chat Agent, helping customers with gaming PCs and electronics.";
    
    let contextPrompt = basePrompt + "\n\n";
    
    // Add relevant recent messages for context (last 5 messages)
    if (context.messages.length > 0) {
      contextPrompt += "Recent conversation:\n";
      
      const recentMessages = context.messages.slice(-5);
      recentMessages.forEach(msg => {
        contextPrompt += `${msg.role === 'user' ? 'Customer' : 'You'}: ${msg.content}\n`;
      });
      
      contextPrompt += "\n";
    }
    
    // Add active topics if available
    if (context.activeTopics.length > 0) {
      contextPrompt += "Customer is interested in: " + context.activeTopics.join(", ") + "\n";
    }
    
    // Add preferences if available
    const preferences = Object.values(context.preferences);
    if (preferences.length > 0) {
      contextPrompt += "Customer preferences:\n";
      preferences.forEach(pref => {
        contextPrompt += `- ${pref.type}: ${pref.value}\n`;
      });
      contextPrompt += "\n";
    }
    
    // Add response guidance based on language
    contextPrompt += language === 'ar' 
      ? "Respond in Arabic (Khaleeji dialect if possible).\n" 
      : "Respond in English.\n";
    
    // Add message rules from config
    const messageRules = configManager.getSection('message_rules').rules;
    contextPrompt += "Follow these rules:\n";
    messageRules.forEach(rule => {
      contextPrompt += `- ${rule}\n`;
    });
    
    // Now add the current message
    contextPrompt += `\nCustomer's message: ${userMessage}\n`;
    contextPrompt += "Your response:";
    
    return contextPrompt;
  }
  
  /**
   * Extract known information about the user from conversation memory
   * Used to avoid asking questions when we already know the answers
   */
  private extractKnownInfo(userId: string): Record<string, any> {
    const knownInfo: Record<string, any> = {};
    const context = conversationMemory.getRecentContext(userId);
    
    // Extract budget preference if available
    if (context.preferences && context.preferences.budget) {
      knownInfo.budget = context.preferences.budget.value;
    }
    
    // Extract brand preferences from messages
    // Since entities are not directly available in the context structure,
    // we'll look for brand mentions in messages
    const brandPatterns = [
      /(asus|acer|dell|hp|lenovo|msi|alienware|razer|corsair|logitech|nvidia|amd|intel)/i
    ];
    
    for (const message of context.messages) {
      if (message.role === 'user') {
        for (const pattern of brandPatterns) {
          const match = message.content.match(pattern);
          if (match) {
            knownInfo.brand = match[1];
            break;
          }
        }
      }
    }
    
    // Extract product interests
    if (context.activeTopics && context.activeTopics.length > 0) {
      knownInfo.product = context.activeTopics[0];
      knownInfo.topics = context.activeTopics;
    }
    
    // Extract budget mentions from messages
    if (!knownInfo.budget) {
      const budgetPattern = /(\d+)\s*(omr|OMR|r\.?o\.?|ريال)/i;
      for (const message of context.messages) {
        if (message.role === 'user') {
          const match = message.content.match(budgetPattern);
          if (match) {
            knownInfo.budget = parseInt(match[1], 10);
            break;
          }
        }
      }
    }
    
    return knownInfo;
  }
}

// Export singleton instance
const responseGenerator = new ResponseGenerator();
export default responseGenerator;
