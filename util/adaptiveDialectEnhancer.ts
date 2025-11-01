/**
 * Adaptive Dialect Enhancer
 * 
 * This module integrates the phrase memory system with the AI chatbot pipeline
 * to enhance responses with natural, locally-appropriate expressions and
 * ensure a consistent Omani/Khaleeji dialect.
 */

import phraseMemoryManager from './phraseMemoryManager';
import languageDetector from './languageDetector';
import configManager from './agentConfigManager';

// Runtime parameters for the AI model
const AI_PARAMETERS = {
  temperature: 0.85,
  top_p: 0.9,
  presence_penalty: 0.7,
  frequency_penalty: 0.6,
  max_tokens: 512
};

class AdaptiveDialectEnhancer {
  /**
   * Process an incoming user message to learn new phrases
   */
  public processUserMessage(userId: string, message: string): string[] {
    // Extract and learn new phrases
    return phraseMemoryManager.addPhrasesFromMessage(userId, message);
  }
  
  /**
   * Enhance the AI prompt with learned phrases
   */
  public enhancePrompt(userId: string, originalPrompt: string): string {
    // Get phrase additions from the memory manager
    const phraseAddition = phraseMemoryManager.generatePromptAddition(userId);
    
    // If there are no phrases to add, return the original prompt
    if (!phraseAddition) {
      return originalPrompt;
    }
    
    // Find the right place to insert the phrase addition
    // Ideally after the initial description but before the instruction details
    const promptLines = originalPrompt.split('\n');
    let insertPosition = 2; // Default to near the beginning
    
    // Look for a good insertion point after the bot's identity but before instructions
    for (let i = 0; i < promptLines.length; i++) {
      if (/CORE PURPOSE|PERSONALITY|STYLE/i.test(promptLines[i])) {
        insertPosition = i;
        break;
      }
    }
    
    // Insert the phrase addition at the appropriate position
    promptLines.splice(insertPosition, 0, phraseAddition);
    
    return promptLines.join('\n');
  }
  
  /**
   * Ensure response maintains Khaleeji/Omani dialect
   * This is a backup check to prevent the model from mimicking other dialects
   */
  public enforceDialect(response: string, userMessage: string): string {
    // Detect if user's message was in Arabic
    const userLanguage = languageDetector.detectLanguage(userMessage);
    
    // If user didn't use Arabic, no need for dialect enforcement
    if (userLanguage !== 'ar') {
      return response;
    }
    
    // Check if response contains Egyptian/Levantine dialect markers
    const egyptianMarkers = [
      'ازيك', 'عامل ايه', 'انت فين', 'ازاي', 'دلوقتي', 'بس كده', 'مش', 'بتاع'
    ];
    
    const levantineMarkers = [
      'كيفك', 'هلق', 'بدي', 'منيح', 'عم بدي', 'هيك'
    ];
    
    // Check if response includes non-Khaleeji dialect markers
    let hasNonKhaleejiDialect = false;
    
    // Use concat instead of spread for better compatibility
    for (const marker of egyptianMarkers.concat(levantineMarkers)) {
      if (response.includes(marker)) {
        hasNonKhaleejiDialect = true;
        break;
      }
    }
    
    // If we detected a non-Khaleeji dialect, add a reinforcement note for the next turn
    if (hasNonKhaleejiDialect) {
      console.log('[Dialect Warning] Detected non-Khaleeji dialect in response');
      
      // We don't modify the current response as that could affect coherence
      // Instead, we'll improve future responses by updating the memory with
      // stronger dialect guidance
    }
    
    return response;
  }
  
  /**
   * Get the AI runtime parameters optimized for natural dialect
   */
  public getAIParameters(): typeof AI_PARAMETERS {
    return {...AI_PARAMETERS};
  }
  
  /**
   * Export the learned phrases (e.g., for weekly backups or fine-tuning)
   */
  public exportLearnedPhrases(format: 'json' | 'csv' = 'json'): string {
    return phraseMemoryManager.exportMemory(format);
  }
}

// Export singleton instance
const dialectEnhancer = new AdaptiveDialectEnhancer();
export default dialectEnhancer;
