/**
 * Enhanced NLP Pipeline - Phase 1 Integration
 * 
 * Orchestrates semantic analysis, intent classification, and confidence
 * evaluation to prevent literal interpretations and enable smart routing.
 */

import semanticAnalyzer from './semanticAnalyzerSimple'; // Using proven algorithms
import intentClassifier from './intentClassifier';
import confidenceEvaluator from './confidenceEvaluator';

interface PipelineInput {
  message: string;
  userId: string;
  conversationHistory?: Array<{ role: string; content: string }>;
  previousResponses?: string[];
}

interface PipelineOutput {
  // Analysis results
  intent: {
    primary: string;
    secondary: string[];
    confidence: number;
    tone: string;
  };
  semantic: {
    hasImplicitReference: boolean;
    confidence: number;
    possibleReference?: string;
  };
  confidence: {
    overall: number;
    shouldFallback: boolean;
    suggestedAction: string;
    fallbackReason?: string;
  };
  
  // Routing decisions
  shouldRespond: boolean;
  requiresClarification: boolean;
  responseGuidance: {
    type: string;
    contextToInclude?: string[];
    warningsToAvoid?: string[];
  };
  
  // Fallback if needed
  fallbackResponse?: {
    message: string;
    type: string;
  };
}

class EnhancedNLPPipeline {
  /**
   * Process user message through complete NLP pipeline
   */
  async process(input: PipelineInput): Promise<PipelineOutput> {
    const {
      message,
      userId,
      conversationHistory = [],
      previousResponses = []
    } = input;

    console.log('\n🧠 === Enhanced NLP Pipeline Processing ===');
    console.log(`📝 Message: "${message}"`);
    console.log(`👤 User: ${userId}`);

    // Step 1: Intent Classification
    console.log('\n🎯 Step 1: Intent Classification...');
    const userMessages = conversationHistory
      .filter(m => m.role === 'user')
      .map(m => m.content);
    
    const intentResult = intentClassifier.classifyIntent(message, userMessages);
    console.log(`   Primary Intent: ${intentResult.primaryIntent} (${(intentResult.confidence * 100).toFixed(1)}% confidence)`);
    console.log(`   Tone: ${intentResult.tone}`);
    console.log(`   Suggested Response: ${intentResult.suggestedResponse}`);

    // Step 2: Semantic Analysis
    console.log('\n🔍 Step 2: Semantic Analysis...');
    const semanticResult = await semanticAnalyzer.detectImplicitMeaning(
      message,
      userMessages
    );
    console.log(`   Has Implicit Reference: ${semanticResult.hasImplicitReference}`);
    console.log(`   Semantic Confidence: ${(semanticResult.confidence * 100).toFixed(1)}%`);
    if (semanticResult.possibleReference) {
      console.log(`   Reference Context: "${semanticResult.possibleReference.substring(0, 50)}..."`);
    }

    // Step 3: Check for sarcasm/contradiction
    console.log('\n🤔 Step 3: Tone Analysis...');
    const sarcasmCheck = intentClassifier.detectSarcasm(message, userMessages);
    if (sarcasmCheck.isSarcastic) {
      console.log(`   ⚠️ Sarcasm detected (${(sarcasmCheck.confidence * 100).toFixed(1)}% confidence)`);
    }

    // Check for contradiction if there's history
    let contradictionDetected = false;
    if (userMessages.length > 0) {
      const lastMessage = userMessages[userMessages.length - 1];
      const contradiction = await semanticAnalyzer.detectContradiction(lastMessage, message);
      if (contradiction.isContradiction) {
        console.log(`   ⚠️ Contradiction detected with previous message`);
        contradictionDetected = true;
      }
    }

    // Step 4: Confidence Evaluation
    console.log('\n📊 Step 4: Confidence Evaluation...');
    const contextMatch = conversationHistory.length > 0 && semanticResult.hasImplicitReference;
    const hasKBMatch = intentResult.confidence > 0.5; // Simplified KB check
    
    const confidenceScore = confidenceEvaluator.evaluateConfidence(
      intentResult.confidence,
      semanticResult.confidence,
      contextMatch,
      hasKBMatch
    );

    console.log(`   Overall Confidence: ${(confidenceScore.overall * 100).toFixed(1)}%`);
    console.log(`   Should Fallback: ${confidenceScore.shouldFallback}`);
    console.log(`   Suggested Action: ${confidenceScore.suggestedAction}`);

    // Step 5: Generate routing decision
    console.log('\n🧭 Step 5: Routing Decision...');
    const shouldRespond = !confidenceScore.shouldFallback || 
                          confidenceScore.suggestedAction === 'respond';
    
    const requiresClarification = confidenceScore.suggestedAction === 'clarify';

    console.log(`   Should Respond: ${shouldRespond}`);
    console.log(`   Requires Clarification: ${requiresClarification}`);

    // Step 6: Build response guidance
    const responseGuidance = this.buildResponseGuidance(
      intentResult,
      semanticResult,
      sarcasmCheck,
      contradictionDetected,
      conversationHistory
    );

    // Step 7: Generate fallback if needed
    let fallbackResponse;
    if (requiresClarification || confidenceScore.shouldFallback) {
      const language = this.detectLanguage(message);
      fallbackResponse = confidenceEvaluator.generateFallbackResponse(
        message,
        confidenceScore,
        language
      );
      console.log(`   📤 Fallback Response Generated: ${fallbackResponse.type}`);
    }

    console.log('\n✅ === Pipeline Processing Complete ===\n');

    return {
      intent: {
        primary: intentResult.primaryIntent,
        secondary: intentResult.secondaryIntents,
        confidence: intentResult.confidence,
        tone: intentResult.tone
      },
      semantic: {
        hasImplicitReference: semanticResult.hasImplicitReference,
        confidence: semanticResult.confidence,
        possibleReference: semanticResult.possibleReference
      },
      confidence: {
        overall: confidenceScore.overall,
        shouldFallback: confidenceScore.shouldFallback,
        suggestedAction: confidenceScore.suggestedAction,
        fallbackReason: confidenceScore.fallbackReason
      },
      shouldRespond,
      requiresClarification,
      responseGuidance,
      fallbackResponse
    };
  }

  /**
   * Build response guidance for the AI model
   */
  private buildResponseGuidance(
    intent: any,
    semantic: any,
    sarcasm: any,
    contradiction: boolean,
    history: any[]
  ): PipelineOutput['responseGuidance'] {
    const contextToInclude: string[] = [];
    const warningsToAvoid: string[] = [];

    // Add context based on semantic analysis
    if (semantic.hasImplicitReference && semantic.possibleReference) {
      contextToInclude.push(
        `User is referencing previous message: "${semantic.possibleReference.substring(0, 100)}"`
      );
    }

    // Add guidance based on intent
    switch (intent.primaryIntent) {
      case 'follow_up':
        contextToInclude.push('This is a follow-up question. Reference the previous topic.');
        break;
      
      case 'contradiction':
        contextToInclude.push('User is contradicting something. Clarify politely.');
        break;
      
      case 'complaint':
        contextToInclude.push('User is expressing frustration. Be empathetic and solution-focused.');
        warningsToAvoid.push('Do not dismiss the complaint or make excuses.');
        break;
      
      case 'clarification':
        contextToInclude.push('User needs clarification. Provide clear, simple explanation.');
        break;
      
      case 'purchase_interest':
        contextToInclude.push('User is interested in buying. Provide product details and next steps.');
        break;
    }

    // Add guidance based on tone
    if (intent.tone === 'frustrated') {
      contextToInclude.push('User seems frustrated. Use empathetic language.');
      warningsToAvoid.push('Avoid robotic or generic responses.');
    }

    if (sarcasm.isSarcastic) {
      contextToInclude.push('User might be sarcastic. Handle with care and genuine helpfulness.');
      warningsToAvoid.push('Do not respond with sarcasm back.');
    }

    if (contradiction) {
      contextToInclude.push('User is contradicting previous statement. Acknowledge and clarify.');
    }

    // Prevent repeated greetings
    if (history.length > 0) {
      const hasGreetingBefore = history.some(msg => 
        msg.role === 'assistant' && /^(hi|hello|مرحبا|أهلا|السلام)/i.test(msg.content)
      );
      
      if (hasGreetingBefore) {
        warningsToAvoid.push('DO NOT greet again. You already greeted the user.');
      }
    }

    return {
      type: intent.suggestedResponse,
      contextToInclude,
      warningsToAvoid
    };
  }

  /**
   * Detect message language
   */
  private detectLanguage(text: string): 'ar' | 'en' {
    const arabicPattern = /[\u0600-\u06FF]/;
    return arabicPattern.test(text) ? 'ar' : 'en';
  }

  /**
   * Validate outgoing response before sending
   */
  async validateResponse(
    response: string,
    originalMessage: string,
    previousResponses: string[]
  ): Promise<{
    isValid: boolean;
    issues: string[];
    suggestions: string[];
    improvedResponse?: string;
  }> {
    console.log('\n🔍 Validating response quality...');
    
    // Basic validation
    const basicValidation = confidenceEvaluator.validateResponse(
      response,
      originalMessage,
      previousResponses
    );

    // Check for duplicate response
    if (previousResponses.length > 0) {
      const duplication = await semanticAnalyzer.detectResponseDuplication(
        response,
        previousResponses
      );
      
      if (duplication.isDuplicate) {
        basicValidation.issues.push('Response is duplicate or too similar to previous response');
        basicValidation.suggestions.push('Generate a different response with new information');
      }
    }

    console.log(`   Valid: ${basicValidation.isValid}`);
    if (basicValidation.issues.length > 0) {
      console.log(`   Issues Found:`);
      basicValidation.issues.forEach(issue => console.log(`     - ${issue}`));
    }

    return basicValidation;
  }
}

// Export singleton
const enhancedNLPPipeline = new EnhancedNLPPipeline();
export default enhancedNLPPipeline;
