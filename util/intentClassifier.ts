/**
 * Intent Classifier - Phase 1: Tone & Intent Detection
 * 
 * Classifies user messages into intent categories to enable
 * context-aware routing and prevent literal interpretation.
 */

interface IntentClassification {
  primaryIntent: IntentType;
  secondaryIntents: IntentType[];
  confidence: number;
  tone: ToneType;
  requiresAction: boolean;
  suggestedResponse: ResponseType;
}

type IntentType =
  | 'inquiry'           // Asking for information
  | 'complaint'         // Expressing dissatisfaction
  | 'clarification'     // Asking for clarification
  | 'contradiction'     // Contradicting previous statement
  | 'confirmation'      // Confirming understanding
  | 'feedback'          // Providing feedback
  | 'purchase_interest' // Interested in buying
  | 'technical_support' // Technical issue
  | 'greeting'          // Hi/Hello
  | 'appreciation'      // Thank you
  | 'sarcasm'           // Sarcastic/ironic
  | 'follow_up'         // Follow-up question
  | 'price_check'       // Asking for price
  | 'availability_check'; // Asking if available

type ToneType = 
  | 'formal' 
  | 'casual' 
  | 'frustrated' 
  | 'happy' 
  | 'neutral' 
  | 'urgent'
  | 'sarcastic';

type ResponseType = 
  | 'direct_answer' 
  | 'clarifying_question' 
  | 'empathetic_response'
  | 'fallback'
  | 'appreciation_reply';

class IntentClassifier {
  /**
   * Intent pattern definitions (bilingual)
   */
  private readonly intentPatterns = {
    inquiry: {
      keywords: [
        'عندكم', 'متوفر', 'موجود', 'available', 'have', 'do you',
        'كم', 'how much', 'what', 'ماذا', 'شو', 'ايش',
        'tell me', 'قلي', 'خبرني', 'أخبرني', 'هي', 'هو'
      ],
      patterns: [
        /\?(.*?)$/,  // Ends with question
        /^(do|can|could|would|is|are)\s/i,
        /^(هل|كيف|ماذا|متى|أين|لماذا)\s/,
        /^(ما|كيف)\s+(هي|هو|هم)/i, // "What is", "How is"
        /^(عندكم|تقدرون|ممكن)/i // Common Arabic question starters
      ]
    },
    
    confirmation: {
      keywords: [
        'yes', 'yeah', 'yep', 'sure', 'okay', 'ok', 'نعم', 'ايوه', 'أيوة',
        'زين', 'تمام', 'صح', 'أكيد', 'طبعا', 'of course'
      ],
      patterns: [
        /^(yes|yeah|yep|sure|ok)\b/i,
        /^(نعم|زين|تمام|صح|أكيد)\b/
      ]
    },

    contradiction: {
      keywords: [
        'no', 'not', 'لا', 'ليس', 'مش', 'but', 'لكن', 'بس',
        'however', 'wrong', 'غلط', 'خطأ', 'مو صح', 'you said', 'قلت'
      ],
      patterns: [
        /\b(no|not|never)\b/i,
        /\b(لا|ليس|مش)\b/,  // Removed "ما" as it's often used in questions
        /\b(but|however|لكن|بس)\b/,
        /but you said|you said.*was/i,
        /بس قلت|لكن قلت/i,
        /ما\s+(قلت|صح)/i // Only match "ما" when it's negation context
      ]
    },

    clarification: {
      keywords: [
        'mean', 'تقصد', 'يعني', 'what do you mean', 'ماذا تقصد',
        'explain', 'اشرح', 'وضح', 'clarify', 'confused', 'محتار',
        'what do you mean by that', 'by that'
      ],
      patterns: [
        /what (do you|did you) mean/i,
        /(ماذا|شو|ايش) تقصد/,
        /can you (explain|clarify)/i,
        /mean by (that|this)/i
      ]
    },

    complaint: {
      keywords: [
        'bad', 'terrible', 'سيء', 'زفت', 'مو زين', 'not good',
        'disappointed', 'خيبة', 'محبط', 'problem', 'مشكلة',
        'issue', 'broken', 'معطل', 'doesn\'t work', 'ما يشتغل',
        'never have', 'always', 'دايم', 'ما عندكم', 'third time', 'out of stock'
      ],
      patterns: [
        /\b(bad|terrible|awful|horrible)\b/i,
        /\b(سيء|زفت|مشكلة|معطل)\b/,
        /doesn'?t work/i,
        /(never|always|دايم|third time).*(have|stock|عندكم)/i,
        /ليش دايم/i
      ]
    },

    appreciation: {
      keywords: [
        'thanks', 'thank you', 'شكرا', 'تسلم', 'يعطيك العافية',
        'appreciate', 'مشكور', 'بارك الله', 'الله يوفقك'
      ],
      patterns: [
        /\b(thank|thanks|thx)\b/i,
        /\b(شكرا|تسلم|مشكور|يعطيك)\b/
      ]
    },

    purchase_interest: {
      keywords: [
        'buy', 'purchase', 'order', 'reserve', 'أبي', 'أريد', 'أبغى',
        'how much', 'price', 'كم', 'سعر', 'بكم', 'احجز', 'اشتري'
      ],
      patterns: [
        /\b(buy|purchase|order|get)\b/i,
        /\b(أبي|أريد|أبغى|احجز|اشتري)\b/,
        /how much|كم (سعر|ثمن)/i
      ]
    },

    availability_check: {
      keywords: [
        'available', 'متوفر', 'موجود', 'عندكم', 'في', 'stock',
        'have', 'تملكون', 'لديكم'
      ],
      patterns: [
        /\b(available|in stock|have)\b/i,
        /\b(متوفر|موجود|عندكم)\b/,
        /(do you have|is there|في|لديكم)/i
      ]
    },

    price_check: {
      keywords: [
        'price', 'cost', 'سعر', 'ثمن', 'كم', 'بكم', 'how much', 'سعره'
      ],
      patterns: [
        /\b(price|cost|how much)\b/i,
        /\b(سعر|ثمن|كم|بكم)\b/,
        /كم (سعر|ثمن|بـ|سعره)/i,
        /^كم سعره\?$/i
      ]
    },

    follow_up: {
      keywords: [
        'what about', 'and', 'و', 'وش', 'ماذا عن', 'also', 'كمان',
        'بعد', 'زيادة'
      ],
      patterns: [
        /^(what about|and|و|بعد)/i,
        /^(ماذا عن|وش عن|كيف)/,
        /^[^\s]{1,20}\?$/  // Short question (likely follow-up)
      ]
    },

    greeting: {
      keywords: [
        'hi', 'hello', 'hey', 'سلام', 'مرحبا', 'أهلا', 'هلا',
        'السلام عليكم', 'صباح', 'مساء'
      ],
      patterns: [
        /^(hi|hello|hey|greetings)\b/i,
        /^(سلام|مرحبا|أهلا|هلا|السلام)/,
        /^(صباح|مساء) (الخير|النور)/
      ]
    },

    sarcasm: {
      keywords: [
        'yeah right', 'sure', 'صح صح', 'أكيد', 'طبعا', 'obviously',
        'very helpful', 'great job', 'wonderful'
      ],
      patterns: [
        /yeah right|sure thing/i,
        /صح صح|أكيد أكيد/,
        /(yeah|sure).*(helpful|great)/i
      ]
    }
  };

  /**
   * Tone detection patterns
   */
  private readonly tonePatterns = {
    frustrated: ['!', 'why', 'ليش', 'كيف', 'مافي', 'مش', 'لا'],
    happy: ['great', 'awesome', 'تمام', 'زين', 'perfect', '😊', '😄'],
    urgent: ['urgent', 'asap', 'now', 'quickly', 'عاجل', 'حالا', 'سريع', '!!'],
    sarcastic: ['yeah right', 'sure', 'obviously', 'صح صح', 'طبعا طبعا']
  };

  /**
   * Classify user message intent
   */
  classifyIntent(message: string, conversationHistory?: string[]): IntentClassification {
    const messageLower = message.toLowerCase();
    const intentScores: Record<IntentType, number> = {
      inquiry: 0,
      complaint: 0,
      clarification: 0,
      contradiction: 0,
      confirmation: 0,
      feedback: 0,
      purchase_interest: 0,
      technical_support: 0,
      greeting: 0,
      appreciation: 0,
      sarcasm: 0,
      follow_up: 0,
      price_check: 0,
      availability_check: 0
    };

    // Score each intent type
    for (const [intent, config] of Object.entries(this.intentPatterns)) {
      let score = 0;

      // Check keywords
      for (const keyword of config.keywords) {
        if (messageLower.includes(keyword.toLowerCase())) {
          score += 1;
        }
      }

      // Check patterns (higher weight for more precise matching)
      for (const pattern of config.patterns) {
        if (pattern.test(message)) {
          score += 5;
        }
      }

      intentScores[intent as IntentType] = score;
    }

    // Special case: follow-up detection based on message length and history
    if (conversationHistory && conversationHistory.length > 0) {
      if (message.length < 30 && message.includes('?')) {
        intentScores.follow_up += 5;
      }
    }

    // Get primary intent (highest score)
    const sortedIntents = Object.entries(intentScores)
      .sort(([, a], [, b]) => b - a);
    
    const primaryIntent = sortedIntents[0][0] as IntentType;
    const primaryScore = sortedIntents[0][1];

    // Get secondary intents (score > 0 and not primary)
    const secondaryIntents = sortedIntents
      .slice(1)
      .filter(([, score]) => score > 0)
      .map(([intent]) => intent as IntentType);

    // Calculate confidence (0-1 scale)
    const totalScore = Object.values(intentScores).reduce((a, b) => a + b, 0);
    const confidence = totalScore > 0 ? primaryScore / totalScore : 0;

    // Detect tone
    const tone = this.detectTone(message);

    // Determine required action
    const requiresAction = this.requiresAction(primaryIntent);

    // Suggest response type
    const suggestedResponse = this.suggestResponseType(primaryIntent, confidence);

    return {
      primaryIntent,
      secondaryIntents,
      confidence,
      tone,
      requiresAction,
      suggestedResponse
    };
  }

  /**
   * Detect message tone
   */
  private detectTone(message: string): ToneType {
    const messageLower = message.toLowerCase();

    // Check for tone patterns
    for (const [tone, patterns] of Object.entries(this.tonePatterns)) {
      for (const pattern of patterns) {
        if (messageLower.includes(pattern.toLowerCase())) {
          return tone as ToneType;
        }
      }
    }

    // Check formality markers
    const formalMarkers = ['please', 'kindly', 'من فضلك', 'لو سمحت'];
    const casualMarkers = ['hey', 'hi', 'يا', 'هلا'];

    for (const marker of formalMarkers) {
      if (messageLower.includes(marker.toLowerCase())) {
        return 'formal';
      }
    }

    for (const marker of casualMarkers) {
      if (messageLower.includes(marker.toLowerCase())) {
        return 'casual';
      }
    }

    return 'neutral';
  }

  /**
   * Determine if intent requires immediate action
   */
  private requiresAction(intent: IntentType): boolean {
    const actionIntents: IntentType[] = [
      'complaint',
      'technical_support',
      'purchase_interest',
      'clarification'
    ];

    return actionIntents.includes(intent);
  }

  /**
   * Suggest response type based on intent and confidence
   */
  private suggestResponseType(intent: IntentType, confidence: number): ResponseType {
    // Low confidence = need clarification
    if (confidence < 0.4) {
      return 'clarifying_question';
    }

    // Intent-based routing
    switch (intent) {
      case 'complaint':
      case 'technical_support':
        return 'empathetic_response';
      
      case 'appreciation':
        return 'appreciation_reply';
      
      case 'clarification':
      case 'follow_up':
        return 'clarifying_question';
      
      case 'inquiry':
      case 'availability_check':
      case 'price_check':
        return 'direct_answer';
      
      default:
        return 'direct_answer';
    }
  }

  /**
   * Detect if message is sarcastic/ironic
   */
  detectSarcasm(message: string, context?: string[]): {
    isSarcastic: boolean;
    confidence: number;
  } {
    const messageLower = message.toLowerCase();
    
    // Sarcasm indicators
    const sarcasmIndicators = [
      'yeah right',
      'sure thing',
      'obviously',
      'of course',
      'صح صح',
      'أكيد أكيد',
      'طبعا طبعا'
    ];

    // Check for repeated affirmations (often sarcastic)
    const repeatedAffirmation = /(\b\w+\b)\s+\1\b/i;
    
    let sarcasmScore = 0;

    for (const indicator of sarcasmIndicators) {
      if (messageLower.includes(indicator)) {
        sarcasmScore += 0.3;
      }
    }

    if (repeatedAffirmation.test(message)) {
      sarcasmScore += 0.4;
    }

    // Context check: if previous was negative and current is overly positive
    if (context && context.length > 0) {
      const lastMessage = context[context.length - 1].toLowerCase();
      const hasNegative = /\b(no|not|لا|ليس|مش)\b/.test(lastMessage);
      const hasPositive = /\b(yes|great|تمام|زين)\b/.test(messageLower);
      
      if (hasNegative && hasPositive && message.length < 30) {
        sarcasmScore += 0.3;
      }
    }

    return {
      isSarcastic: sarcasmScore >= 0.5,
      confidence: Math.min(sarcasmScore, 1.0)
    };
  }
}

// Export singleton
const intentClassifier = new IntentClassifier();
export default intentClassifier;
