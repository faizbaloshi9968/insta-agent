/**
 * Enhanced AI Agent with Branch Intelligence
 * 
 * Connects live branch stock data with natural Omani conversation
 */

import branchManager from '../../util/branchManager';
import conversationFormatter from '../../util/conversationFormatter';
import supabaseConversationMemory from '../../util/supabaseConversationMemory';

interface EnhancedAgentProps {
  message: string;
  threadId: string;
  userId?: string;
}

interface AgentResponse {
  response: string;
  hasProductInfo: boolean;
  branchData?: any;
}

class EnhancedAgent {
  // Omani persona system prompt
  private readonly SYSTEM_PROMPT = `You are "Noura", the official MOBPC virtual assistant.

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

  /**
   * Detect if message is asking about product availability
   */
  private detectProductQuery(message: string): { isProductQuery: boolean; productName?: string; branchName?: string } {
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

    // Extract product name (simplified - can be enhanced with NLP)
    const productMatch = message.match(/(?:RTX|laptop|لابتوب|كمبيوتر|keyboard|كيبورد|mouse|ماوس|monitor|شاشة)\s*\d*/i);
    const productName = productMatch ? productMatch[0] : undefined;

    // Extract branch name
    let branchName: string | undefined;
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
  private async queryBranchStocks(productName: string, branchName?: string): Promise<any> {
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
  private buildPromptWithBranchData(
    message: string,
    branchData: any,
    language: 'ar' | 'en'
  ): string {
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
   * Detect language from message
   */
  private detectLanguage(message: string): 'ar' | 'en' {
    const arabicPattern = /[\u0600-\u06FF\u0750-\u077F]/;
    return arabicPattern.test(message) ? 'ar' : 'en';
  }

  /**
   * Generate enhanced response with branch intelligence
   */
  async generateResponse({ message, threadId, userId }: EnhancedAgentProps): Promise<AgentResponse> {
    try {
      const language = this.detectLanguage(message);
      
      // Check for product query
      const { isProductQuery, productName, branchName } = this.detectProductQuery(message);
      
      let branchData = null;
      let enhancedMessage = message;

      // Query branch stocks if it's a product query
      if (isProductQuery && productName) {
        branchData = await this.queryBranchStocks(productName, branchName);
        
        if (branchData) {
          enhancedMessage = this.buildPromptWithBranchData(message, branchData, language);
        }
      }

      // Get conversation history
      const recentMessages = await supabaseConversationMemory.getRecentMessages(threadId, 5);

      // Build messages for AI
      const messages = [
        {
          role: 'system',
          content: this.SYSTEM_PROMPT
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
        userId: userId || threadId 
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
export default enhancedAgent;
