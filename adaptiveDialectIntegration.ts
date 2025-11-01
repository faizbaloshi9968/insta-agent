/**
 * Adaptive Dialect Integration
 * 
 * This file serves as the integration point for the Adaptive Phrase Memory system
 * with the main MOBPC chatbot application. It provides the necessary hooks and
 * utilities to enhance the chatbot with dynamic language learning capabilities.
 */

import dialectEnhancer from './util/adaptiveDialectEnhancer';
import phraseMemoryManager from './util/phraseMemoryManager';
import configManager from './util/agentConfigManager';
import fs from 'fs';
import path from 'path';

/**
 * Process a user message through the adaptive dialect system
 * before sending to the AI model
 * 
 * @param userId Instagram user ID
 * @param message User message text
 * @returns Learned phrases from the message
 */
export function processIncomingMessage(userId: string, message: string): string[] {
  return dialectEnhancer.processUserMessage(userId, message);
}

/**
 * Enhance the system prompt with learned phrases
 * 
 * @param userId Instagram user ID
 * @param basePrompt The original system prompt
 * @returns Enhanced prompt with adaptive phrases
 */
export function enhanceSystemPrompt(userId: string, basePrompt: string): string {
  return dialectEnhancer.enhancePrompt(userId, basePrompt);
}

/**
 * Get optimized AI model parameters for natural dialect
 * 
 * @returns AI model parameters
 */
export function getDialectOptimizedParameters(): any {
  return dialectEnhancer.getAIParameters();
}

/**
 * Process an AI response to ensure dialect consistency
 * 
 * @param response AI-generated response
 * @param userMessage Original user message
 * @returns Processed response with consistent dialect
 */
export function ensureDialectConsistency(response: string, userMessage: string): string {
  return dialectEnhancer.enforceDialect(response, userMessage);
}

/**
 * Export learned phrases for analysis or fine-tuning
 * 
 * @param format Output format ('json' or 'csv')
 * @returns Path to the exported file
 */
export function exportLearnedPhrases(format: 'json' | 'csv' = 'json'): string {
  return phraseMemoryManager.exportMemory(format);
}

/**
 * Get statistics about the phrase memory
 * 
 * @returns Statistics object with phrase counts, dialect breakdown, etc.
 */
export function getPhraseMemoryStats(): any {
  return phraseMemoryManager.getStats();
}

/**
 * Example of a complete message processing pipeline with adaptive dialect
 */
export async function processMessage(
  userId: string,
  message: string,
  aiService: any // Your AI service interface
): Promise<string> {
  // Step 1: Learn from user message
  const learnedPhrases = processIncomingMessage(userId, message);
  if (learnedPhrases.length > 0) {
    console.log(`[Memory Update] Added: ${learnedPhrases.join(', ')}`);
  }
  
  // Step 2: Get base prompt from config
  const config = configManager.getConfig();
  const basePrompt = `You are '${config.name}' — the official AI assistant for ${config.company}, a gaming and electronics store based in Oman 🎮

🧩 CORE PURPOSE:
- Greet and assist Instagram users in a natural, conversational, and friendly tone that reflects Omani / Khaleeji culture.
- Help customers inquire about products, PCs, offers, gaming gear, and store-related questions.
- Keep every conversation human-like, brief, and adaptive.

User message: ${message}`;
  
  // Step 3: Enhance prompt with adaptive dialect phrases
  const enhancedPrompt = enhanceSystemPrompt(userId, basePrompt);
  
  // Step 4: Get AI parameters optimized for natural dialect
  const aiParams = getDialectOptimizedParameters();
  
  // Step 5: Generate response from AI
  const aiResponse = await aiService.generateResponse(enhancedPrompt, aiParams);
  
  // Step 6: Ensure response maintains proper dialect
  const finalResponse = ensureDialectConsistency(aiResponse, message);
  
  return finalResponse;
}

/**
 * Schedule a weekly export of learned phrases
 * (Call this when your application starts)
 */
export function scheduleWeeklyExport(): void {
  const WEEK_IN_MS = 7 * 24 * 60 * 60 * 1000;
  
  setInterval(() => {
    const date = new Date().toISOString().split('T')[0];
    const exportPath = exportLearnedPhrases('csv');
    console.log(`[${date}] Weekly phrase memory export completed: ${exportPath}`);
  }, WEEK_IN_MS);
  
  console.log('[Dialect System] Scheduled weekly exports of learned phrases');
}

// Export default interface for simpler imports
export default {
  processIncomingMessage,
  enhanceSystemPrompt,
  getDialectOptimizedParameters,
  ensureDialectConsistency,
  exportLearnedPhrases,
  getPhraseMemoryStats,
  processMessage,
  scheduleWeeklyExport
};
