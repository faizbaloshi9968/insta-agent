/**
 * Confidence Evaluator - Phase 1: Smart Fallback System
 * 
 * Evaluates response confidence and triggers fallback mechanisms
 * to prevent uncertain or inappropriate responses.
 */

interface ConfidenceScore {
  overall: number;
  intentConfidence: number;
  semanticConfidence: number;
  contextConfidence: number;
  shouldFallback: boolean;
  fallbackReason?: string;
  suggestedAction: 'respond' | 'clarify' | 'escalate' | 'search_kb';
}

interface FallbackResponse {
  message: string;
  type: 'clarification' | 'apology' | 'redirect' | 'options';
  language: 'ar' | 'en';
}

class ConfidenceEvaluator {
  private readonly CONFIDENCE_THRESHOLD = 0.6;  // Minimum confidence to respond directly
  private readonly CLARIFICATION_THRESHOLD = 0.4; // Below this, ask for clarification

  /**
   * Evaluate overall confidence for a response
   */
  evaluateConfidence(
    intentConfidence: number,
    semanticConfidence: number,
    contextMatch: boolean,
    hasKnowledgeBaseMatch: boolean
  ): ConfidenceScore {
    // Calculate context confidence
    const contextConfidence = contextMatch ? 0.9 : 0.5;

    // KB match bonus
    const kbBonus = hasKnowledgeBaseMatch ? 0.1 : 0;

    // Calculate overall confidence (weighted average)
    const overall = (
      intentConfidence * 0.4 +
      semanticConfidence * 0.3 +
      contextConfidence * 0.3
    ) + kbBonus;

    // Determine if fallback is needed
    const shouldFallback = overall < this.CONFIDENCE_THRESHOLD;

    // Determine suggested action
    let suggestedAction: 'respond' | 'clarify' | 'escalate' | 'search_kb';
    let fallbackReason: string | undefined;

    if (overall >= this.CONFIDENCE_THRESHOLD) {
      suggestedAction = 'respond';
    } else if (overall >= this.CLARIFICATION_THRESHOLD) {
      suggestedAction = 'clarify';
      fallbackReason = 'Confidence below threshold, needs clarification';
    } else if (intentConfidence < 0.3) {
      suggestedAction = 'search_kb';
      fallbackReason = 'Intent unclear, search knowledge base';
    } else {
      suggestedAction = 'clarify';
      fallbackReason = 'Low overall confidence';
    }

    return {
      overall,
      intentConfidence,
      semanticConfidence,
      contextConfidence,
      shouldFallback,
      fallbackReason,
      suggestedAction
    };
  }

  /**
   * Generate appropriate fallback response
   */
  generateFallbackResponse(
    userMessage: string,
    confidence: ConfidenceScore,
    language: 'ar' | 'en' = 'ar'
  ): FallbackResponse {
    const { suggestedAction, intentConfidence } = confidence;

    switch (suggestedAction) {
      case 'clarify':
        return this.createClarificationResponse(userMessage, language);
      
      case 'search_kb':
        return this.createSearchSuggestion(userMessage, language);
      
      case 'escalate':
        return this.createEscalationResponse(language);
      
      default:
        return this.createGenericFallback(language);
    }
  }

  /**
   * Create clarification response
   */
  private createClarificationResponse(
    userMessage: string,
    language: 'ar' | 'en'
  ): FallbackResponse {
    const templates = {
      ar: [
        'عذراً، ممكن توضح أكثر؟ تقصد {topic}؟',
        'مو متأكد فهمت سؤالك زين. تقدر تعطيني تفاصيل أكثر؟',
        'حتى أقدر أساعدك بشكل أفضل، ممكن تشرح أكثر؟',
        'تقصد عن {topic}؟ ولا فيه شي ثاني؟'
      ],
      en: [
        'Could you clarify what you mean? Are you asking about {topic}?',
        'I\'m not entirely sure I understood. Can you provide more details?',
        'To help you better, could you explain a bit more?',
        'Are you asking about {topic}? Or something else?'
      ]
    };

    // Extract potential topic from message
    const topic = this.extractTopic(userMessage);
    
    const messages = templates[language];
    const randomMsg = messages[Math.floor(Math.random() * messages.length)];
    const message = topic 
      ? randomMsg.replace('{topic}', topic)
      : randomMsg.replace(' {topic}', '').replace('تقصد {topic}؟', 'بالضبط');

    return {
      message,
      type: 'clarification',
      language
    };
  }

  /**
   * Create search suggestion response
   */
  private createSearchSuggestion(
    userMessage: string,
    language: 'ar' | 'en'
  ): FallbackResponse {
    const templates = {
      ar: [
        'دعني أساعدك. تبي تعرف عن:\n1️⃣ الأسعار\n2️⃣ المنتجات المتوفرة\n3️⃣ الفروع\n4️⃣ شي ثاني',
        'ممكن أساعدك بـ:\n• أسعار المنتجات\n• التوفر في الفروع\n• التوصيل\nشو تحتاج؟',
        'أنا هنا لمساعدتك! ممكن تسأل عن:\n- الأجهزة المتوفرة\n- الأسعار\n- خدمات الصيانة'
      ],
      en: [
        'Let me help you. Would you like to know about:\n1️⃣ Prices\n2️⃣ Available products\n3️⃣ Branches\n4️⃣ Something else',
        'I can help you with:\n• Product prices\n• Branch availability\n• Delivery\nWhat do you need?',
        'I\'m here to help! You can ask about:\n- Available devices\n- Prices\n- Repair services'
      ]
    };

    const messages = templates[language];
    const message = messages[Math.floor(Math.random() * messages.length)];

    return {
      message,
      type: 'options',
      language
    };
  }

  /**
   * Create escalation response
   */
  private createEscalationResponse(language: 'ar' | 'en'): FallbackResponse {
    const templates = {
      ar: 'هذا السؤال يحتاج تفاصيل أكثر. ممكن تتواصل معنا مباشرة على:\n📞 +968 2444 5555\n📧 support@mobpc.om',
      en: 'This question requires more details. You can contact us directly at:\n📞 +968 2444 5555\n📧 support@mobpc.om'
    };

    return {
      message: templates[language],
      type: 'redirect',
      language
    };
  }

  /**
   * Create generic fallback
   */
  private createGenericFallback(language: 'ar' | 'en'): FallbackResponse {
    const templates = {
      ar: 'عذراً، ما فهمت السؤال بشكل كامل. ممكن تعيد صياغته؟',
      en: 'Sorry, I didn\'t fully understand. Could you rephrase that?'
    };

    return {
      message: templates[language],
      type: 'apology',
      language
    };
  }

  /**
   * Extract potential topic from user message
   */
  private extractTopic(message: string): string | null {
    const topicKeywords = {
      ar: {
        'laptop|لابتوب|كمبيوتر محمول': 'اللابتوبات',
        'pc|كمبيوتر|جهاز': 'الأجهزة',
        'rtx|gpu|كرت شاشة': 'كروت الشاشة',
        'price|سعر|كم': 'الأسعار',
        'branch|فرع': 'الفروع',
        'delivery|توصيل': 'التوصيل',
        'warranty|ضمان': 'الضمان'
      },
      en: {
        'laptop|notebook': 'laptops',
        'pc|computer|desktop': 'PCs',
        'rtx|gpu|graphics card': 'graphics cards',
        'price|cost': 'pricing',
        'branch|store|location': 'branches',
        'delivery|shipping': 'delivery',
        'warranty|guarantee': 'warranty'
      }
    };

    const messageLower = message.toLowerCase();

    // Try Arabic topics first
    for (const [pattern, topic] of Object.entries(topicKeywords.ar)) {
      const regex = new RegExp(pattern, 'i');
      if (regex.test(messageLower)) {
        return topic;
      }
    }

    // Try English topics
    for (const [pattern, topic] of Object.entries(topicKeywords.en)) {
      const regex = new RegExp(pattern, 'i');
      if (regex.test(messageLower)) {
        return topic;
      }
    }

    return null;
  }

  /**
   * Validate response quality before sending
   */
  validateResponse(
    response: string,
    originalMessage: string,
    previousResponses: string[]
  ): {
    isValid: boolean;
    issues: string[];
    suggestions: string[];
  } {
    const issues: string[] = [];
    const suggestions: string[] = [];

    // Check for repetitive greetings
    if (previousResponses.length > 0) {
      const hasGreeting = /^(hi|hello|مرحبا|أهلا|السلام)/i.test(response);
      const previousHadGreeting = previousResponses.some(r => 
        /^(hi|hello|مرحبا|أهلا|السلام)/i.test(r)
      );

      if (hasGreeting && previousHadGreeting) {
        issues.push('Repeated greeting detected');
        suggestions.push('Remove greeting from response');
      }
    }

    // Check for very short responses (might be incomplete)
    if (response.length < 15 && !this.isValidShortResponse(response)) {
      issues.push('Response too short');
      suggestions.push('Provide more context or detail');
    }

    // Check for repetition with previous responses
    for (const prevResponse of previousResponses) {
      const similarity = this.calculateSimpleSimilarity(response, prevResponse);
      if (similarity > 0.8) {
        issues.push('Response too similar to previous response');
        suggestions.push('Rephrase or provide new information');
      }
    }

    // Check if response matches language of question
    const questionLang = this.detectLanguage(originalMessage);
    const responseLang = this.detectLanguage(response);
    
    if (questionLang !== responseLang && questionLang !== 'mixed') {
      issues.push(`Language mismatch: question in ${questionLang}, response in ${responseLang}`);
      suggestions.push(`Respond in ${questionLang}`);
    }

    return {
      isValid: issues.length === 0,
      issues,
      suggestions
    };
  }

  /**
   * Check if short response is valid (like yes/no, ok, etc.)
   */
  private isValidShortResponse(response: string): boolean {
    const validShort = [
      /^(yes|no|ok|sure|نعم|لا|تمام|زين)\b/i,
      /^(thank|شكر)/i
    ];

    return validShort.some(pattern => pattern.test(response));
  }

  /**
   * Simple similarity calculation (Jaccard)
   */
  private calculateSimpleSimilarity(text1: string, text2: string): number {
    const words1 = new Set(text1.toLowerCase().split(/\s+/));
    const words2 = new Set(text2.toLowerCase().split(/\s+/));

    const intersection = new Set([...words1].filter(x => words2.has(x)));
    const union = new Set([...words1, ...words2]);

    return intersection.size / union.size;
  }

  /**
   * Simple language detection
   */
  private detectLanguage(text: string): 'ar' | 'en' | 'mixed' {
    const arabicPattern = /[\u0600-\u06FF]/;
    const englishPattern = /[a-zA-Z]/;

    const hasArabic = arabicPattern.test(text);
    const hasEnglish = englishPattern.test(text);

    if (hasArabic && !hasEnglish) return 'ar';
    if (hasEnglish && !hasArabic) return 'en';
    return 'mixed';
  }
}

// Export singleton
const confidenceEvaluator = new ConfidenceEvaluator();
export default confidenceEvaluator;
