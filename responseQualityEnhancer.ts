/**
 * Response Quality Enhancer
 * 
 * This module integrates all response quality improvement systems to ensure
 * the MOBPC Chat Agent communicates naturally, maintains consistent Omani dialect,
 * avoids inappropriate greetings, and never reveals its AI nature.
 * 
 * It serves as the main integration point for:
 * 1. Response blacklist management
 * 2. Response logging and analysis
 * 3. Prompt enhancement with learned corrections
 */

import responseBlacklistManager from './util/responseBlacklistManager';
import responseLogger from './util/responseLogger';
import phraseMemoryManager from './util/phraseMemoryManager';
import configManager from './util/agentConfigManager';
import fs from 'fs';
import path from 'path';

/**
 * Enhanced Response Type with quality data
 */
interface EnhancedResponse {
  originalResponse: string;
  enhancedResponse: string;
  wasEnhanced: boolean;
  issues?: Array<{
    phrase: string;
    reason: string;
    replacement?: string;
    severity: number;
  }>;
  qualityScore: number;
}

/**
 * Response Quality Enhancer provides methods to improve chatbot responses
 * and track quality issues over time
 */
class ResponseQualityEnhancer {
  // Conversation tracking to determine if a message is first in conversation
  private conversationState: Record<string, {
    lastMessageTime: number;
    messageCount: number;
    language: string;
  }> = {};
  
  // Time threshold for new conversation (in milliseconds)
  private readonly NEW_CONVERSATION_THRESHOLD = 30 * 60 * 1000; // 30 minutes
  
  constructor() {
    console.log('[ResponseQuality] Initializing Response Quality Enhancement System');
    
    // Create necessary directories
    this.ensureDirectories();
  }
  
  /**
   * Ensure required directories exist
   */
  private ensureDirectories(): void {
    const dirs = [
      path.join(process.cwd(), 'data', 'logs'),
      path.join(process.cwd(), 'data', 'analytics')
    ];
    
    dirs.forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }
  
  /**
   * Determine if this is a new conversation based on time since last message
   */
  private isNewConversation(userId: string): boolean {
    const now = Date.now();
    
    if (!this.conversationState[userId]) {
      return true;
    }
    
    const timeSinceLastMessage = now - this.conversationState[userId].lastMessageTime;
    return timeSinceLastMessage > this.NEW_CONVERSATION_THRESHOLD;
  }
  
  /**
   * Update conversation state for a user
   */
  private updateConversationState(userId: string, language: string = 'ar'): void {
    const now = Date.now();
    
    if (!this.conversationState[userId] || this.isNewConversation(userId)) {
      this.conversationState[userId] = {
        lastMessageTime: now,
        messageCount: 1,
        language
      };
    } else {
      this.conversationState[userId].lastMessageTime = now;
      this.conversationState[userId].messageCount++;
      this.conversationState[userId].language = language;
    }
  }
  
  /**
   * Process an incoming user message
   * - Learns new phrases
   * - Updates conversation state
   */
  public processUserMessage(userId: string, message: string): void {
    // Detect language
    const language = this.detectLanguage(message);
    
    // Update conversation state
    this.updateConversationState(userId, language);
    
    // Learn phrases from message
    const learnedPhrases = phraseMemoryManager.addPhrasesFromMessage(userId, message);
    if (learnedPhrases.length > 0) {
      console.log(`[PhraseMemory] Learned ${learnedPhrases.length} new phrases: ${learnedPhrases.join(', ')}`);
    }
  }
  
  /**
   * Simple language detection
   */
  private detectLanguage(text: string): string {
    // Arabic Unicode ranges
    const arabicPattern = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
    
    // Check if text contains Arabic characters
    return arabicPattern.test(text) ? 'ar' : 'en';
  }
  
  /**
   * Enhance a system prompt with quality guidelines
   */
  public enhancePrompt(userId: string, basePrompt: string): string {
    // Get phrase additions
    const phraseAddition = phraseMemoryManager.generatePromptAddition(userId);
    
    // Get blacklist additions
    const blacklistAddition = responseBlacklistManager.generateBlacklistPrompt();
    
    // Get log-based additions
    const logAdditions = responseLogger.generatePromptAdditions();
    
    // Combine and return
    return `${basePrompt}\n\n${phraseAddition}\n\n${blacklistAddition}\n\n${logAdditions}`;
  }
  
  /**
   * Process and enhance an AI response
   */
  public enhanceResponse(userId: string, userMessage: string, aiResponse: string): EnhancedResponse {
    // Get conversation context
    const isFirstMessage = this.conversationState[userId]?.messageCount <= 1 || this.isNewConversation(userId);
    const language = this.conversationState[userId]?.language || this.detectLanguage(userMessage);
    
    // Log the response and get potential fixes
    const { fixedResponse, hadIssues, issues } = responseLogger.logResponse(
      userId,
      userMessage,
      aiResponse,
      language as any
    );
    
    // Calculate a quality score (0-100)
    const qualityScore = this.calculateQualityScore(aiResponse, issues);
    
    // Return the enhanced response
    return {
      originalResponse: aiResponse,
      enhancedResponse: fixedResponse,
      wasEnhanced: hadIssues,
      issues: issues.length > 0 ? issues : undefined,
      qualityScore
    };
  }
  
  /**
   * Calculate a quality score for a response (0-100)
   */
  private calculateQualityScore(response: string, issues: any[]): number {
    // Start with perfect score
    let score = 100;
    
    // Deduct points based on issues
    issues.forEach(issue => {
      // Deduct based on severity
      if (issue.severity === 3) {
        score -= 15; // Critical issue
      } else if (issue.severity === 2) {
        score -= 10; // Problematic issue
      } else {
        score -= 5; // Minor issue
      }
      
      // Additional deductions by type
      if (issue.reason === 'ai_revealing') {
        score -= 10; // Critical for human-like appearance
      } else if (issue.reason === 'dialect_inconsistency') {
        score -= 8; // Important for local authenticity
      } else if (issue.reason === 'inappropriate_greeting') {
        score -= 6; // Affects conversation flow
      }
    });
    
    // Normalize score between 0-100
    return Math.max(0, Math.min(100, score));
  }
  
  /**
   * Generate parameters for the AI model based on quality trends
   */
  public getOptimalParameters(): any {
    // Default parameters (from your requirements)
    const defaultParams = {
      temperature: 0.85,
      top_p: 0.9,
      presence_penalty: 0.7,
      frequency_penalty: 0.6,
      max_tokens: 512
    };
    
    // Get quality stats
    const stats = responseLogger.getStats();
    
    // If we have enough data, adjust parameters based on quality trends
    if (stats.totalResponses > 20) {
      const issueRate = stats.totalResponses > 0 ? stats.responsesWithIssues / stats.totalResponses : 0;
      
      // Adjust parameters if issue rate is high
      if (issueRate > 0.3) { // More than 30% of responses have issues
        return {
          temperature: 0.78, // Lower temperature for more predictable outputs
          top_p: 0.85,       // More conservative sampling
          presence_penalty: 0.8, // Higher presence penalty to reduce repetition
          frequency_penalty: 0.7, // Higher frequency penalty to encourage varied language
          max_tokens: 512
        };
      }
      // Adjust parameters if issue rate is very low
      else if (issueRate < 0.1) { // Less than 10% of responses have issues
        return {
          temperature: 0.87, // Slightly higher temperature for more creative outputs
          top_p: 0.92,
          presence_penalty: 0.65,
          frequency_penalty: 0.55,
          max_tokens: 512
        };
      }
    }
    
    // Return default parameters
    return defaultParams;
  }
  
  /**
   * Generate a comprehensive quality report
   */
  public generateQualityReport(): string {
    return responseLogger.generateReport();
  }
  
  /**
   * Export blacklisted words for analysis
   */
  public exportBlacklist(format: 'json' | 'csv' = 'json'): string {
    return responseBlacklistManager.exportBlacklist(format);
  }
  
  /**
   * Get statistics about response quality
   */
  public getQualityStats(): any {
    return {
      responseLogs: responseLogger.getStats(),
      blacklistStats: responseBlacklistManager.getStats(),
      phraseMemoryStats: phraseMemoryManager.getStats()
    };
  }
}

// Export singleton instance
const responseQualityEnhancer = new ResponseQualityEnhancer();
export default responseQualityEnhancer;

// Export key functions for simpler imports
export const {
  processUserMessage,
  enhancePrompt,
  enhanceResponse,
  getOptimalParameters,
  generateQualityReport,
  exportBlacklist,
  getQualityStats
} = responseQualityEnhancer;
