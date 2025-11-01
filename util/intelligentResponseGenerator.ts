/**
 * Intelligent Response Generator - Phase 2
 * 
 * Combines intent classification with knowledge base search
 * to generate accurate, contextual responses with traceback
 */

import intentClassifier from './intentClassifier';
import knowledgeBaseLoader from './knowledgeBaseLoader';
import { SearchResult } from './knowledgeBaseVectorizer';

interface GeneratedResponse {
  response: string;
  confidence: number;
  source: 'knowledge_base' | 'ai_generated' | 'fallback';
  intent: string;
  traceback: ResponseTraceback;
}

interface ResponseTraceback {
  steps: string[];
  matchedKBItem?: {
    id: string;
    question: string;
    score: number;
  };
  intentDetection: {
    primary: string;
    confidence: number;
    tone: string;
  };
  decisionReasoning: string;
}

class IntelligentResponseGenerator {
  private readonly KB_CONFIDENCE_THRESHOLD = 0.5; // Lowered to support n-gram matching
  private readonly INTENT_CONFIDENCE_THRESHOLD = 0.5;

  /**
   * Generate intelligent response with full traceback
   */
  async generateResponse(
    userMessage: string,
    conversationHistory?: string[]
  ): Promise<GeneratedResponse> {
    const traceback: ResponseTraceback = {
      steps: [],
      intentDetection: {
        primary: '',
        confidence: 0,
        tone: ''
      },
      decisionReasoning: ''
    };

    try {
      // Step 1: Classify intent
      traceback.steps.push('1. Classifying user intent...');
      const intentResult = intentClassifier.classifyIntent(
        userMessage,
        conversationHistory
      );

      traceback.intentDetection = {
        primary: intentResult.primaryIntent,
        confidence: intentResult.confidence,
        tone: intentResult.tone
      };

      traceback.steps.push(
        `   ✓ Intent: ${intentResult.primaryIntent} (${(intentResult.confidence * 100).toFixed(1)}%)`
      );
      traceback.steps.push(`   ✓ Tone: ${intentResult.tone}`);

      // Step 2: Search knowledge base
      traceback.steps.push('2. Searching knowledge base...');
      const kbResults = knowledgeBaseLoader.search(
        userMessage,
        intentResult.primaryIntent,
        3
      );

      if (kbResults.length > 0) {
        traceback.steps.push(`   ✓ Found ${kbResults.length} potential matches`);
        kbResults.forEach((result, idx) => {
          traceback.steps.push(
            `     ${idx + 1}. "${result.item.question}" (score: ${result.score.toFixed(3)})`
          );
        });
      } else {
        traceback.steps.push('   ⚠️ No knowledge base matches found');
      }

      // Step 3: Decide on response strategy
      traceback.steps.push('3. Determining response strategy...');

      const bestMatch = kbResults[0];
      
      if (bestMatch && bestMatch.score >= this.KB_CONFIDENCE_THRESHOLD) {
        // High confidence KB match
        traceback.matchedKBItem = {
          id: bestMatch.item.id,
          question: bestMatch.item.question,
          score: bestMatch.score
        };

        traceback.decisionReasoning = `High KB confidence (${(bestMatch.score * 100).toFixed(1)}%) - Using direct answer`;
        traceback.steps.push(`   ✓ ${traceback.decisionReasoning}`);

        return {
          response: this.formatResponse(bestMatch, intentResult.tone),
          confidence: bestMatch.score,
          source: 'knowledge_base',
          intent: intentResult.primaryIntent,
          traceback
        };

      } else if (bestMatch && bestMatch.score >= 0.5) {
        // Medium confidence - augment with KB info
        traceback.decisionReasoning = `Medium KB confidence (${(bestMatch.score * 100).toFixed(1)}%) - Augmenting response`;
        traceback.steps.push(`   ✓ ${traceback.decisionReasoning}`);

        const augmentedResponse = this.createAugmentedResponse(
          bestMatch,
          intentResult.primaryIntent
        );

        return {
          response: augmentedResponse,
          confidence: bestMatch.score,
          source: 'knowledge_base',
          intent: intentResult.primaryIntent,
          traceback
        };

      } else {
        // Low/no KB match - use AI generation signal
        traceback.decisionReasoning = 'No confident KB match - Requires AI generation';
        traceback.steps.push(`   ⚠️ ${traceback.decisionReasoning}`);

        return {
          response: '', // Empty - signals need for AI generation
          confidence: 0,
          source: 'ai_generated',
          intent: intentResult.primaryIntent,
          traceback
        };
      }

    } catch (error) {
      console.error('Error generating response:', error);
      
      traceback.steps.push(`❌ Error: ${error}`);
      traceback.decisionReasoning = 'Error occurred - Using fallback';

      return {
        response: this.getFallbackResponse(userMessage),
        confidence: 0,
        source: 'fallback',
        intent: 'error',
        traceback
      };
    }
  }

  /**
   * Format KB response based on tone
   */
  private formatResponse(searchResult: SearchResult, tone: string): string {
    let response = searchResult.item.answer;

    // Adjust based on tone
    if (tone === 'formal') {
      // Keep formal
      response = response;
    } else if (tone === 'casual') {
      // Add casual touch
      const casualPrefixes = ['', 'Sure! ', 'Of course! ', 'زين، ', 'تمام، '];
      const prefix = casualPrefixes[Math.floor(Math.random() * casualPrefixes.length)];
      response = prefix + response;
    } else if (tone === 'frustrated') {
      // Add empathetic prefix
      const empathyPrefixes = [
        'I understand your concern. ',
        'I\'m sorry for the inconvenience. ',
        'أعتذر عن الإزعاج. ',
        'أتفهم قلقك. '
      ];
      const prefix = empathyPrefixes[Math.floor(Math.random() * empathyPrefixes.length)];
      response = prefix + response;
    }

    return response;
  }

  /**
   * Create augmented response (KB + context)
   */
  private createAugmentedResponse(
    searchResult: SearchResult,
    intent: string
  ): string {
    const baseAnswer = searchResult.item.answer;

    // Add context based on intent
    if (intent === 'availability_check') {
      return `${baseAnswer}\n\nWould you like me to check specific products for you?`;
    } else if (intent === 'price_check') {
      return `${baseAnswer}\n\nLet me know which product you're interested in for exact pricing.`;
    } else {
      return baseAnswer;
    }
  }

  /**
   * Get fallback response
   */
  private getFallbackResponse(userMessage: string): string {
    const language = /[\u0600-\u06FF]/.test(userMessage) ? 'ar' : 'en';

    if (language === 'ar') {
      return 'عذراً، ممكن توضح سؤالك أكثر؟ أنا هنا لمساعدتك.';
    } else {
      return 'Could you please clarify your question? I\'m here to help!';
    }
  }

  /**
   * Explain why a response was generated (for debugging/transparency)
   */
  explainResponse(generatedResponse: GeneratedResponse): string {
    const explanation = [
      '═══ RESPONSE GENERATION TRACEBACK ═══',
      '',
      'Processing Steps:',
      ...generatedResponse.traceback.steps,
      '',
      'Intent Detection:',
      `  Primary: ${generatedResponse.traceback.intentDetection.primary}`,
      `  Confidence: ${(generatedResponse.traceback.intentDetection.confidence * 100).toFixed(1)}%`,
      `  Tone: ${generatedResponse.traceback.intentDetection.tone}`,
      '',
      'Decision Reasoning:',
      `  ${generatedResponse.traceback.decisionReasoning}`,
      ''
    ];

    if (generatedResponse.traceback.matchedKBItem) {
      explanation.push(
        'Matched Knowledge Base Item:',
        `  ID: ${generatedResponse.traceback.matchedKBItem.id}`,
        `  Question: "${generatedResponse.traceback.matchedKBItem.question}"`,
        `  Score: ${generatedResponse.traceback.matchedKBItem.score.toFixed(3)}`,
        ''
      );
    }

    explanation.push(
      'Final Response:',
      `  Source: ${generatedResponse.source}`,
      `  Confidence: ${(generatedResponse.confidence * 100).toFixed(1)}%`,
      `  Intent: ${generatedResponse.intent}`,
      '',
      '═══════════════════════════════════'
    );

    return explanation.join('\n');
  }

  /**
   * Get multiple response options (for testing/comparison)
   */
  async generateMultipleOptions(
    userMessage: string,
    conversationHistory?: string[]
  ): Promise<GeneratedResponse[]> {
    const options: GeneratedResponse[] = [];

    // Get primary response
    const primary = await this.generateResponse(userMessage, conversationHistory);
    options.push(primary);

    // Get alternative KB matches
    const intentResult = intentClassifier.classifyIntent(userMessage, conversationHistory);
    const kbResults = knowledgeBaseLoader.search(userMessage, intentResult.primaryIntent, 3);

    for (let i = 1; i < Math.min(kbResults.length, 3); i++) {
      const result = kbResults[i];
      
      if (result.score >= 0.5) {
        options.push({
          response: this.formatResponse(result, intentResult.tone),
          confidence: result.score,
          source: 'knowledge_base',
          intent: intentResult.primaryIntent,
          traceback: {
            steps: [`Alternative match #${i + 1}`],
            matchedKBItem: {
              id: result.item.id,
              question: result.item.question,
              score: result.score
            },
            intentDetection: {
              primary: intentResult.primaryIntent,
              confidence: intentResult.confidence,
              tone: intentResult.tone
            },
            decisionReasoning: `Alternative KB match (score: ${result.score.toFixed(3)})`
          }
        });
      }
    }

    return options;
  }
}

// Export singleton
const intelligentResponseGenerator = new IntelligentResponseGenerator();
export default intelligentResponseGenerator;
export { GeneratedResponse, ResponseTraceback };
