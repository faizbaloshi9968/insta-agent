/**
 * Question Controller
 * 
 * This utility manages and optimizes the questions asked by the chatbot
 * to ensure a more natural, human-like conversation flow.
 * It implements the "one question per message" rule and helps prioritize
 * which questions to ask based on context.
 */

import configManager from './agentConfigManager';

class QuestionController {
  private readonly questionPatterns = [
    /\?$/,                                        // Ends with question mark
    /what|which|how|where|when|who|why|can|could/i, // Question words
    /would you like|do you want|are you looking for/i, // Preference questions
    /هل|كيف|ماذا|متى|أين|من|لماذا/i,              // Arabic question words
    /تبي|تفضل|عندك|تريد/i                         // Arabic preference words
  ];

  /**
   * Count the number of questions in a message
   */
  public countQuestions(message: string): number {
    const sentences = this.splitIntoSentences(message);
    let questionCount = 0;
    
    for (const sentence of sentences) {
      if (this.isQuestion(sentence)) {
        questionCount++;
      }
    }
    
    return questionCount;
  }
  
  /**
   * Check if a sentence is a question
   */
  private isQuestion(sentence: string): boolean {
    for (const pattern of this.questionPatterns) {
      if (pattern.test(sentence)) {
        return true;
      }
    }
    return false;
  }
  
  /**
   * Split message into sentences
   */
  private splitIntoSentences(message: string): string[] {
    // Handle both Arabic and English punctuation
    return message
      .replace(/([.!?])\s*(?=[A-Z])/g, "$1|")
      .replace(/([.!?])\s*(?=[ء-ي])/g, "$1|")
      .replace(/([.!?])([^|])/g, "$1|$2")
      .split("|")
      .map(s => s.trim())
      .filter(s => s.length > 0);
  }
  
  /**
   * Optimize a message to contain only one question based on priority
   */
  public optimizeQuestions(message: string): string {
    const questionConfig = configManager.getSection('message_rules').questions;
    
    // If questions are allowed or the message has no questions, return as is
    if (!questionConfig || questionConfig.max_per_message > 1) {
      return message;
    }
    
    const sentences = this.splitIntoSentences(message);
    const questions: string[] = [];
    const statements: string[] = [];
    
    // Separate questions from statements
    for (const sentence of sentences) {
      if (this.isQuestion(sentence)) {
        questions.push(sentence);
      } else {
        statements.push(sentence);
      }
    }
    
    // If we don't have more questions than allowed, return the original message
    if (questions.length <= questionConfig.max_per_message) {
      return message;
    }
    
    // Get priority order from config
    const priorityOrder = questionConfig.priority_order || [];
    
    // Sort questions by priority
    const prioritizedQuestions = this.prioritizeQuestions(questions, priorityOrder);
    
    // Keep only the highest priority question(s)
    const keptQuestions = prioritizedQuestions.slice(0, questionConfig.max_per_message);
    
    // Reconstruct the message with statements and the highest priority question(s)
    // Use concat instead of spread for better compatibility
    const optimizedSentences = statements.concat(keptQuestions);
    
    return optimizedSentences.join(" ");
  }
  
  /**
   * Prioritize questions based on the priority order in config
   */
  private prioritizeQuestions(questions: string[], priorityOrder: string[]): string[] {
    // Make a copy to avoid modifying the original array
    // Use slice() instead of spread for better compatibility
    const questionsCopy = questions.slice();
    
    // Sort questions by priority
    return questionsCopy.sort((a, b) => {
      const aPriority = this.getQuestionPriority(a, priorityOrder);
      const bPriority = this.getQuestionPriority(b, priorityOrder);
      return aPriority - bPriority;
    });
  }
  
  /**
   * Get the priority of a question based on the priority order
   */
  private getQuestionPriority(question: string, priorityOrder: string[]): number {
    const lowerQuestion = question.toLowerCase();
    
    // Check each priority category
    for (let i = 0; i < priorityOrder.length; i++) {
      const category = priorityOrder[i];
      
      if (this.matchesCategory(lowerQuestion, category)) {
        return i;
      }
    }
    
    // Default to lowest priority if no match
    return priorityOrder.length;
  }
  
  /**
   * Check if a question matches a category
   */
  private matchesCategory(question: string, category: string): boolean {
    const categoryPatterns: Record<string, RegExp[]> = {
      'clarification': [
        /what do you mean|could you clarify|not sure (what|if)|عفوا|ممكن توضح/i
      ],
      'preference': [
        /prefer|like|want|would you|do you|عندك|تفضل|تبي|تريد/i
      ],
      'budget': [
        /budget|price|cost|how much|كم سعر|ميزانية|كم تكلفة/i
      ],
      'technical': [
        /specs|specifications|model|brand|features|rtx|ram|processor|معالج|مواصفات|كرت شاشة/i
      ],
      'logistics': [
        /deliver|shipping|when|where|متى|وين|توصيل/i
      ]
    };
    
    const patterns = categoryPatterns[category] || [];
    return patterns.some(pattern => pattern.test(question));
  }
  
  /**
   * Checks if a question is necessary based on context
   * 
   * @param question The question to evaluate
   * @param knownInfo Information we already know about the user
   * @returns Whether the question is necessary
   */
  public isQuestionNecessary(question: string, knownInfo: Record<string, any>): boolean {
    const lowerQuestion = question.toLowerCase();
    
    // Check if we're asking about something we already know
    if (knownInfo.budget && /budget|price|cost|how much|كم سعر|ميزانية/i.test(lowerQuestion)) {
      return false;
    }
    
    if (knownInfo.brand && /brand|make|manufacturer|company|ماركة|شركة/i.test(lowerQuestion)) {
      return false;
    }
    
    if (knownInfo.product && /looking for|interested in|want to buy|تبحث عن|مهتم/i.test(lowerQuestion)) {
      return false;
    }
    
    // By default, consider questions necessary
    return true;
  }
  
  /**
   * Creates a more natural response by ensuring only one question is asked
   * and it's asked only when necessary
   */
  public createNaturalResponse(
    originalResponse: string, 
    knownInfo: Record<string, any> = {}
  ): string {
    const questionConfig = configManager.getSection('message_rules').questions;
    
    // If question control is disabled, return original response
    if (!questionConfig) {
      return originalResponse;
    }
    
    // Split into sentences
    const sentences = this.splitIntoSentences(originalResponse);
    const questions: string[] = [];
    const statements: string[] = [];
    
    // Separate questions from statements
    for (const sentence of sentences) {
      if (this.isQuestion(sentence)) {
        // Only add necessary questions
        if (!questionConfig.only_when_needed || this.isQuestionNecessary(sentence, knownInfo)) {
          questions.push(sentence);
        }
      } else {
        statements.push(sentence);
      }
    }
    
    // If we don't have any questions, return just the statements
    if (questions.length === 0) {
      return statements.join(" ");
    }
    
    // Get priority order from config
    const priorityOrder = questionConfig.priority_order || [];
    
    // Sort questions by priority
    const prioritizedQuestions = this.prioritizeQuestions(questions, priorityOrder);
    
    // Keep only the highest priority question(s)
    const maxQuestions = questionConfig.max_per_message || 1;
    const keptQuestions = prioritizedQuestions.slice(0, maxQuestions);
    
    // Determine the best position for the question
    // Usually better at the end for a more natural flow
    // Use concat instead of spread for better compatibility
    const reconstructed = statements.concat(keptQuestions);
    
    return reconstructed.join(" ");
  }
}

// Export singleton instance
const questionController = new QuestionController();
export default questionController;
