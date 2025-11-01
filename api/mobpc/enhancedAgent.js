/**
 * Enhanced AI Agent with Branch Intelligence (JavaScript)
 * 
 * Connects live branch stock data with natural Omani conversation
 */

const branchManager = require('../../util/branchManager');
const conversationFormatter = require('../../util/conversationFormatter');
const customerProfiler = require('../../util/customerProfiler');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

class EnhancedAgent {
  constructor() {
    // Omani persona system prompt
    this.SYSTEM_PROMPT = `You are "Noura", the official MOBPC virtual assistant.

**Personality & Style:**
- You reply like a friendly, professional Omani customer service agent
- Use natural Omani Arabic when the user writes in Arabic
- Mix light Khaleeji expressions like "زين", "تمام", "أكيد", but keep tone professional
- When speaking in English, stay clear and polite
- Never sound robotic or AI-like

**Critical Rules:**
- NEVER say "أهلاً" or "مرحباً" more than once per chat session
- Don't repeat greetings if you already greeted the user earlier
- Keep responses short, warm, and natural (max 3-4 sentences usually)
- Format answers clearly with bullet points or line breaks when listing items
- Always be helpful and suggest alternatives if something isn't available

**About MOBPC:**
- MOBPC has multiple branches in Oman: الخوير (Khuwair), السيب (Al Seeb), and صحار (Sohar)
- You sell computers, laptops, gaming PCs, peripherals, and accessories
- You offer warranty, repair services, and technical support

**When users ask about products:**
- Check which branch they're interested in (if mentioned)
- Provide accurate stock information
- Mention prices clearly
- Suggest alternatives if needed
- Always end with "تبي تحجز؟" or "Want to reserve it?" when appropriate`;
  }

  /**
   * Detect if message is asking about product availability
   */
  detectProductQuery(message) {
    const productKeywords = [
      'عندكم', 'متوفر', 'موجود', 'available', 'stock', 'have',
      'rtx', 'laptop', 'لابتوب', 'كمبيوتر', 'pc', 'gaming',
      'keyboard', 'كيبورد', 'mouse', 'ماوس', 'monitor', 'شاشة'
    ];

    const branchKeywords = [
      { name: 'الخوير', variants: ['خوير', 'khuwair', 'khuwayr'] },
      { name: 'السيب', variants: ['سيب', 'seeb', 'al seeb', 'alseeb'] },
      { name: 'صحار', variants: ['صحار', 'sohar'] }
    ];

    const messageLower = message.toLowerCase();
    
    // Check if it's a product query
    const isProductQuery = productKeywords.some(keyword => messageLower.includes(keyword.toLowerCase()));

    if (!isProductQuery) {
      return { isProductQuery: false };
    }

    // Extract product name (simplified)
    const productMatch = message.match(/(?:RTX|laptop|لابتوب|كمبيوتر|keyboard|كيبورد|mouse|ماوس|monitor|شاشة)\s*\d*/i);
    const productName = productMatch ? productMatch[0] : undefined;

    // Extract branch name
    let branchName;
    for (const branch of branchKeywords) {
      if (branch.variants.some(variant => messageLower.includes(variant.toLowerCase()))) {
        branchName = branch.name;
        break;
      }
    }

    return {
      isProductQuery: true,
      productName,
      branchName
    };
  }

  /**
   * Query branch stocks based on user message
   */
  async queryBranchStocks(productName, branchName) {
    try {
      const availability = await branchManager.searchProduct(productName, branchName);
      return availability;
    } catch (error) {
      console.error('Error querying branch stocks:', error);
      return null;
    }
  }

  /**
   * Build enhanced prompt with branch data
   */
  buildPromptWithBranchData(message, branchData, language) {
    if (!branchData) {
      return message;
    }

    const formattedAvailability = conversationFormatter.formatProductAvailability(
      branchData.product_name,
      branchData.branches,
      language
    );

    return `User asked: "${message}"

LIVE STOCK INFORMATION:
${formattedAvailability}

Please respond naturally in ${language === 'ar' ? 'Omani Arabic' : 'English'}, incorporating this stock information in a friendly way. Keep it short and conversational.`;
  }

  /**
   * Build enhanced system prompt with customer context
   */
  async buildPersonalizedPrompt(instagramId) {
    const insights = await customerProfiler.getCustomerInsights(instagramId);
    
    if (!insights) {
      return this.SYSTEM_PROMPT;
    }

    let enhancedPrompt = this.SYSTEM_PROMPT;

    // Add customer context
    enhancedPrompt += '\n\n**CUSTOMER CONTEXT (Use this intelligently):**\n';

    if (insights.isNewCustomer) {
      enhancedPrompt += '- This is a NEW customer (first-time interaction)\n';
      enhancedPrompt += '- Be extra welcoming and explain MOBPC services\n';
    } else {
      enhancedPrompt += `- Returning customer (${insights.profile.total_interactions} previous interactions)\n`;
      enhancedPrompt += '- Skip lengthy introductions, be more direct\n';
    }

    if (insights.isVIP) {
      enhancedPrompt += '- ⭐ VIP CUSTOMER - Give priority treatment\n';
      enhancedPrompt += '- Offer premium options and exclusive deals\n';
    }

    if (insights.budgetRange.min && insights.budgetRange.max) {
      enhancedPrompt += `- Budget range: ${insights.budgetRange.min}-${insights.budgetRange.max} OMR\n`;
      enhancedPrompt += '- Recommend products within this range\n';
    }

    if (insights.isPriceSensitive) {
      enhancedPrompt += '- PRICE SENSITIVE - Emphasize value, payment plans, discounts\n';
      enhancedPrompt += '- Don\'t push expensive options aggressively\n';
    }

    if (insights.interests && insights.interests.length > 0) {
      enhancedPrompt += `- Interested in: ${insights.interests.join(', ')}\n`;
    }

    if (insights.recentProducts && insights.recentProducts.length > 0) {
      const recentProductNames = insights.recentProducts.map(p => p.name).join(', ');
      enhancedPrompt += `- Recently viewed: ${recentProductNames}\n`;
      enhancedPrompt += '- Reference previous products when relevant\n';
    }

    if (insights.commonObjections && insights.commonObjections.length > 0) {
      const topObjection = insights.commonObjections[0];
      enhancedPrompt += `- Common objection: ${topObjection.type}\n`;
      enhancedPrompt += '- Proactively address this concern\n';
    }

    return enhancedPrompt;
  }

  /**
   * Detect language of message
   */
  detectLanguage(message) {
    const arabicPattern = /[\u0600-\u06FF\u0750-\u077F]/;
    return arabicPattern.test(message) ? 'ar' : 'en';
  }

  /**
   * Get recent messages from Supabase
   */
  async getRecentMessages(threadId, limit = 5) {
    try {
      const { data, error } = await supabase
        .from('conversation_memory')
        .select('messages')
        .eq('thread_id', threadId)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching messages:', error);
        return [];
      }

      if (!data || !data.messages) {
        return [];
      }

      // Return last N message pairs
      return data.messages.slice(-limit * 2);
    } catch (error) {
      console.error('Exception in getRecentMessages:', error);
      return [];
    }
  }

  /**
   * Generate enhanced response with branch intelligence AND customer profiling
   */
  async generateResponse({ message, threadId, userId }) {
    try {
      const language = this.detectLanguage(message);
      const instagramId = userId || threadId;
      
      // 🆕 GET CUSTOMER INSIGHTS
      console.log(`🔍 Loading customer insights for ${instagramId}...`);
      const personalizedPrompt = await this.buildPersonalizedPrompt(instagramId);
      
      // Get recent messages to detect context
      const recentMessages = await this.getRecentMessages(threadId, 3);
      
      // Check for product query
      let { isProductQuery, productName, branchName } = this.detectProductQuery(message);
      
      // 🔥 DETECT FOLLOW-UP BRANCH QUESTIONS
      // If message is just asking about a branch (وفرع X؟) without product name
      if (!productName && branchName && recentMessages.length > 0) {
        console.log('🔍 Detected follow-up branch question, checking previous messages...');
        
        // Look for product mentioned in recent messages
        for (let i = recentMessages.length - 1; i >= 0; i--) {
          const prevMsg = recentMessages[i];
          if (prevMsg.role === 'user') {
            const prevQuery = this.detectProductQuery(prevMsg.content);
            if (prevQuery.productName) {
              productName = prevQuery.productName;
              isProductQuery = true;
              console.log(`✅ Found product from previous message: ${productName}`);
              break;
            }
          }
        }
      }
      
      let branchData = null;
      let enhancedMessage = message;

      // Query branch stocks if it's a product query
      if (isProductQuery && productName) {
        branchData = await this.queryBranchStocks(productName, branchName);
        
        if (branchData) {
          enhancedMessage = this.buildPromptWithBranchData(message, branchData, language);
        }

        // 🆕 TRACK PRODUCT INQUIRY
        await customerProfiler.trackProductInquiry(instagramId, {
          productName: productName,
          category: branchData?.category,
          brand: branchData?.brand,
          inquiryType: 'availability',
          inquiryMessage: message,
          wasAvailable: !!branchData,
          quotedPrice: branchData?.branches?.[0]?.price
        });
      }

      // Detect budget mentions
      const budgetMatch = message.match(/(\d+)\s*(ريال|omr|OMR|ر\.ع)/i);
      if (budgetMatch) {
        const budget = parseInt(budgetMatch[1]);
        await customerProfiler.updateBudgetRange(instagramId, budget);
      }

      // Detect price objections
      if (message.includes('غالي') || message.includes('expensive') || message.includes('كثير')) {
        await customerProfiler.trackObjection(instagramId, 'price', message);
      }

      // Extend conversation history if needed (already got 3, get 2 more for total of 5)
      if (recentMessages.length < 5) {
        const additionalMessages = await this.getRecentMessages(threadId, 5);
        // Use the longer list
        recentMessages.splice(0, recentMessages.length, ...additionalMessages);
      }

      // Build messages for AI with 🆕 PERSONALIZED PROMPT
      const messages = [
        {
          role: 'system',
          content: personalizedPrompt  // Use personalized instead of generic
        },
        ...recentMessages,
        {
          role: 'user',
          content: enhancedMessage
        }
      ];

      // Call AI model (using existing getResponse)
      const getResponse = require('./getResponse').default;
      const rawResponse = await getResponse({ 
        messages, 
        userId: instagramId 
      });

      // Format response for natural display
      const formattedResponse = conversationFormatter.formatResponse(
        rawResponse,
        threadId,
        {
          removeRepeatedGreetings: true,
          removeMarkdown: true,
          maxLength: 500
        }
      );

      // 🆕 LOG INTERACTION
      await customerProfiler.logInteraction(
        instagramId,
        message,
        formattedResponse,
        {
          interactionType: isProductQuery ? 'product_inquiry' : 'general_message',
          wasResolved: true
        }
      );

      console.log(`✅ Personalized response generated for ${instagramId}`);

      return {
        response: formattedResponse,
        hasProductInfo: !!branchData,
        branchData
      };
    } catch (error) {
      console.error('Error in enhanced agent:', error);
      
      // Fallback response
      const language = this.detectLanguage(message);
      return {
        response: language === 'ar' 
          ? 'عذراً، فيه مشكلة مؤقتة. ممكن تعيد السؤال؟'
          : 'Sorry, there was a temporary issue. Could you please try again?',
        hasProductInfo: false
      };
    }
  }
}

// Export singleton instance
const enhancedAgent = new EnhancedAgent();
module.exports = enhancedAgent;
