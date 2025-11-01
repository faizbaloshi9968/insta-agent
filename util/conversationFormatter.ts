/**
 * Conversation Formatter
 * 
 * Formats AI responses to be natural, human-like, and beautifully displayed
 */

interface FormattingOptions {
  removeMarkdown?: boolean;
  addHtmlFormatting?: boolean;
  removeRepeatedGreetings?: boolean;
  maxLength?: number;
}

class ConversationFormatter {
  private greetingPatterns = [
    /^(أهلاً|مرحباً|أهلا|مرحبا|هلا|السلام عليكم)/i,
    /^(hello|hi|hey|greetings)/i
  ];

  private hasGreetedInSession: Map<string, boolean> = new Map();

  /**
   * Format AI response for natural display
   */
  formatResponse(
    response: string,
    threadId: string,
    options: FormattingOptions = {}
  ): string {
    let formatted = response;

    // Remove repeated greetings if user was already greeted
    if (options.removeRepeatedGreetings !== false) {
      formatted = this.removeRepeatedGreetings(formatted, threadId);
    }

    // Convert markdown to HTML if requested
    if (options.addHtmlFormatting) {
      formatted = this.markdownToHtml(formatted);
    } else if (options.removeMarkdown) {
      formatted = this.removeMarkdown(formatted);
    }

    // Clean up excessive whitespace
    formatted = this.cleanWhitespace(formatted);

    // Ensure proper punctuation
    formatted = this.fixPunctuation(formatted);

    // Truncate if too long
    if (options.maxLength && formatted.length > options.maxLength) {
      formatted = formatted.substring(0, options.maxLength) + '...';
    }

    return formatted.trim();
  }

  /**
   * Remove repeated greetings from response
   */
  private removeRepeatedGreetings(response: string, threadId: string): string {
    const hasGreeted = this.hasGreetedInSession.get(threadId);

    if (hasGreeted) {
      // Remove greeting if it exists at the start
      for (const pattern of this.greetingPatterns) {
        response = response.replace(pattern, '').trim();
        // Remove comma or exclamation after greeting
        response = response.replace(/^[,!]\s*/, '');
      }
    } else {
      // Mark as greeted
      this.hasGreetedInSession.set(threadId, true);
    }

    return response;
  }

  /**
   * Convert markdown to HTML
   */
  private markdownToHtml(text: string): string {
    // Bold text
    text = text.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    text = text.replace(/\*(.+?)\*/g, '<i>$1</i>');
    
    // Line breaks
    text = text.replace(/\n/g, '<br>');
    
    // Lists
    text = text.replace(/^- (.+)$/gm, '• $1');
    text = text.replace(/^\d+\. (.+)$/gm, '$1');
    
    return text;
  }

  /**
   * Remove markdown formatting
   */
  private removeMarkdown(text: string): string {
    // Remove bold/italic markers
    text = text.replace(/\*\*(.+?)\*\*/g, '$1');
    text = text.replace(/\*(.+?)\*/g, '$1');
    
    // Convert lists to plain text
    text = text.replace(/^- (.+)$/gm, '• $1');
    text = text.replace(/^\d+\. (.+)$/gm, '$1');
    
    return text;
  }

  /**
   * Clean excessive whitespace
   */
  private cleanWhitespace(text: string): string {
    // Remove multiple spaces
    text = text.replace(/  +/g, ' ');
    
    // Remove multiple line breaks
    text = text.replace(/\n{3,}/g, '\n\n');
    
    // Remove trailing spaces
    text = text.split('\n').map(line => line.trim()).join('\n');
    
    return text;
  }

  /**
   * Fix punctuation issues
   */
  private fixPunctuation(text: string): string {
    // Add space after punctuation if missing
    text = text.replace(/([.!?؟])([A-Za-zء-ي])/g, '$1 $2');
    
    // Remove space before punctuation
    text = text.replace(/\s+([.!?،؟])/g, '$1');
    
    return text;
  }

  /**
   * Format product availability message
   */
  formatProductAvailability(
    productName: string,
    branches: Array<{ branch_name: string; branch_location: string; stock_quantity: number; price: number; contact: string }>,
    language: 'ar' | 'en' = 'ar'
  ): string {
    if (branches.length === 0) {
      return language === 'ar'
        ? `ما حصلت ${productName} حالياً في الفروع، بس ممكن أتحقق لك إذا حاب؟`
        : `${productName} is currently not available in our branches. Would you like me to check with our suppliers?`;
    }

    if (branches.length === 1) {
      const branch = branches[0];
      if (language === 'ar') {
        return `إي صح، ${productName} متوفر في فرع ${branch.branch_name}\n` +
               `📍 ${branch.branch_location}\n` +
               `💰 السعر: ${branch.price} ريال\n` +
               `📦 الكمية: ${branch.stock_quantity}\n` +
               `📞 للحجز: ${branch.contact}`;
      } else {
        return `Yes, ${productName} is available at ${branch.branch_name} branch\n` +
               `📍 ${branch.branch_location}\n` +
               `💰 Price: ${branch.price} OMR\n` +
               `📦 Stock: ${branch.stock_quantity}\n` +
               `📞 Contact: ${branch.contact}`;
      }
    }

    // Multiple branches
    const prices = branches.map(b => b.price);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const branchNames = branches.map(b => b.branch_name).join(language === 'ar' ? ' و' : ' and ');

    if (language === 'ar') {
      let message = `${productName} متوفر في ${branchNames}\n\n`;
      
      if (minPrice === maxPrice) {
        message += `💰 السعر: ${minPrice} ريال\n\n`;
      } else {
        message += `💰 السعر: بين ${minPrice} إلى ${maxPrice} ريال حسب المواصفات\n\n`;
      }

      branches.forEach(branch => {
        message += `🏪 ${branch.branch_name}: ${branch.stock_quantity} متوفر\n`;
      });

      return message.trim();
    } else {
      let message = `${productName} is available at ${branchNames}\n\n`;
      
      if (minPrice === maxPrice) {
        message += `💰 Price: ${minPrice} OMR\n\n`;
      } else {
        message += `💰 Price: ${minPrice} - ${maxPrice} OMR depending on specs\n\n`;
      }

      branches.forEach(branch => {
        message += `🏪 ${branch.branch_name}: ${branch.stock_quantity} in stock\n`;
      });

      return message.trim();
    }
  }

  /**
   * Reset greeting state for a thread (e.g., after 24 hours)
   */
  resetGreetingState(threadId: string): void {
    this.hasGreetedInSession.delete(threadId);
  }

  /**
   * Clear all greeting states
   */
  clearAllGreetingStates(): void {
    this.hasGreetedInSession.clear();
  }
}

// Export singleton instance
const conversationFormatter = new ConversationFormatter();
export default conversationFormatter;
