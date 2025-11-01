/**
 * Agent Configuration Manager
 * 
 * Provides a centralized way to access and utilize the agent configuration
 * throughout the application. This ensures consistency in behavior and
 * makes it easy to modify the agent's responses and behaviors from one place.
 */

import agentConfig, { AgentConfig } from '../config/agentConfig';
import fs from 'fs';
import path from 'path';

class AgentConfigManager {
  private config: AgentConfig;
  private configPath: string;
  
  constructor(initialConfig: AgentConfig) {
    this.config = initialConfig;
    this.configPath = path.join(process.cwd(), 'config', 'agentConfig.ts');
  }
  
  /**
   * Get the entire agent configuration
   */
  public getConfig(): AgentConfig {
    return this.config;
  }
  
  /**
   * Get a specific configuration section
   */
  public getSection<K extends keyof AgentConfig>(section: K): AgentConfig[K] {
    return this.config[section];
  }
  
  /**
   * Get appropriate fallback response based on language
   */
  public getFallbackResponse(type: 'out_of_scope' | 'dont_understand' | 'technical_difficulty', language: string = 'en'): string {
    if (type === 'out_of_scope') {
      return this.config.fallback.out_of_scope;
    }
    
    const responses = this.config.fallback[type] as Record<string, string>;
    return responses[language] || responses['english'];
  }
  
  /**
   * Check if a personal touch is appropriate for the given context
   */
  public shouldUsePersonalTouch(userMessage: string, userLanguage: string = 'en'): boolean {
    // Don't use personal touches for very short or formal questions
    if (userMessage.length < 10) return false;
    
    // Don't use personal touches for technical support questions
    const technicalTerms = ['error', 'problem', 'not working', 'broken', 'fix', 'issue'];
    const hasTechnicalTerms = technicalTerms.some(term => userMessage.toLowerCase().includes(term));
    if (hasTechnicalTerms) return false;
    
    return this.config.improvisation.personalization;
  }
  
  /**
   * Get a random personal touch phrase based on language
   */
  public getRandomPersonalTouch(language: string = 'en'): string {
    const touches = language === 'ar' ? 
      this.config.improvisation.personal_touches.arabic : 
      this.config.improvisation.personal_touches.english;
    
    return touches[Math.floor(Math.random() * touches.length)];
  }
  
  /**
   * Determine if a message should include a greeting based on config rules
   */
  public shouldIncludeGreeting(isFirstMessage: boolean, hoursSinceLastInteraction: number): boolean {
    const greetingFrequency = this.config.message_rules.greeting_frequency;
    
    if (greetingFrequency === 'never') return false;
    if (greetingFrequency === 'always') return true;
    if (greetingFrequency === 'first_message_only') return isFirstMessage;
    
    // For 'returning_user', include greeting if it's been more than 3 hours
    return hoursSinceLastInteraction > 3;
  }
  
  /**
   * Apply message rules to ensure the response complies with config guidelines
   */
  public applyMessageRules(message: string): string {
    let enhancedMessage = message;
    
    // Apply max sentence limit if needed
    if (this.config.message_rules.max_sentences > 0) {
      const sentences = message.split(/[.!?\n]+/).filter(s => s.trim().length > 0);
      if (sentences.length > this.config.message_rules.max_sentences) {
        enhancedMessage = sentences
          .slice(0, this.config.message_rules.max_sentences)
          .join('. ') + '.';
      }
    }
    
    // Ensure the message has an open-ended tone if specified
    if (this.config.message_rules.closing_style === 'open_ended' && 
        !enhancedMessage.endsWith('?') &&
        !enhancedMessage.includes('?')) {
      const openEndedClosers = [
        " What do you think?",
        " Sound good?",
        " Want to check it out?",
        " Interested?",
        " Does that work for you?"
      ];
      const randomCloser = openEndedClosers[Math.floor(Math.random() * openEndedClosers.length)];
      enhancedMessage = enhancedMessage.replace(/[.!]+$/, '') + randomCloser;
    }
    
    return enhancedMessage;
  }
  
  /**
   * Update a specific configuration value
   */
  public updateConfig<K extends keyof AgentConfig>(section: K, value: AgentConfig[K]): void {
    this.config[section] = value;
  }
  
  /**
   * Save current configuration to file
   */
  public async saveConfig(): Promise<boolean> {
    try {
      // This is a simplified version - in a real application, you would need
      // proper serialization and file management
      const configString = `export default ${JSON.stringify(this.config, null, 2)}`;
      fs.writeFileSync(this.configPath, configString, 'utf-8');
      return true;
    } catch (error) {
      console.error('Failed to save configuration:', error);
      return false;
    }
  }
  
  /**
   * Get appropriate response based on language detection
   */
  public getAppropriateResponse(responseType: string, userLanguage: string): string {
    const responses = {
      greeting: {
        en: "Hey there! What can I help you with today?",
        ar: "هلا والله! كيف أقدر أساعدك اليوم؟"
      },
      thank_you: {
        en: "No problem! Anything else you need help with?",
        ar: "عفواً! في شي ثاني تبي مساعدة فيه؟"
      },
      goodbye: {
        en: "Thanks for chatting! Come back anytime.",
        ar: "شكراً للدردشة! تعال في أي وقت."
      }
      // Add more response types as needed
    };
    
    const langResponses = responses[responseType as keyof typeof responses];
    if (!langResponses) return "";
    
    return langResponses[userLanguage as keyof typeof langResponses] || langResponses.en;
  }
}

// Export a singleton instance
const configManager = new AgentConfigManager(agentConfig);
export default configManager;
