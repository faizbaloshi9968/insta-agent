/**
 * Stock Handler for MOBPC Chatbot
 * 
 * Handles inventory requests and provides real-time stock information
 */

// Import shared stock manager
// REFACTOR 2024: Use multi-branch stock manager
const multiBranchStock = require('../../util/multiBranchStock');

/**
 * Process a user message for stock-related queries
 * 
 * @param {string} message - User message
 * @param {string} language - Language code ('en' or 'ar')
 * @returns {Object} Query result
 */
function processStockQuery(message, language = 'en') {
  // Check if this is a product inquiry
  const result = handleProductInquiry(message, language);
  
  if (result.found) {
    return {
      isProductQuery: true,
      response: result.response || '',
      products: result.products
    };
  }
  
  // Check for general inventory queries
  if (isGeneralStockQuery(message)) {
    const stats = stockManager.getStats();
    
    if (language === 'ar') {
      return {
        isProductQuery: true,
        response: `لدينا حاليًا ${stats.totalProducts} منتج مختلف في المخزون، منها ${stats.totalItems} قطعة متوفرة للبيع. هل تبحث عن منتج معين؟`
      };
    } else {
      return {
        isProductQuery: true,
        response: `We currently have ${stats.totalProducts} different products in our inventory, with a total of ${stats.totalItems} items available. Are you looking for something specific?`
      };
    }
  }
  
  // Not a stock-related query
  return {
    isProductQuery: false,
    response: null
  };
}

/**
 * Handle product inquiries from the chatbot
 * 
 * @param {string} message - User message
 * @param {string} language - Language code ('en' or 'ar')
 * @returns {Object} Inquiry result
 */
function handleProductInquiry(message, language = 'en') {
  const query = extractProductQuery(message);
  if (!query) {
    return { found: false };
  }
  
  // REFACTOR 2024: Check for branch-specific queries
  let branchId = null;
  const lowerMessage = message.toLowerCase();
  
  if (lowerMessage.includes('muscat') || lowerMessage.includes('مسقط')) {
    branchId = 'muscat_main';
  } else if (lowerMessage.includes('salalah') || lowerMessage.includes('صلالة')) {
    branchId = 'salalah_branch';
  } else if (lowerMessage.includes('sohar') || lowerMessage.includes('صحار')) {
    branchId = 'sohar_branch';
  }
  
  // Search for products
  let result;
  if (branchId) {
    // Search specific branch
    result = multiBranchStock.searchBranch(branchId, query, language);
  } else {
    // Search all branches
    result = multiBranchStock.searchAllBranches(query, language);
  }
  
  if (!result.found) {
    // No products found
    return {
      found: true,
      response: result.message,
      products: []
    };
  } else {
    // Products found
    return {
      found: true,
      response: result.message,
      products: result.products || result.branches?.flatMap(b => b.products) || []
    };
  }
}

/**
 * Extract a product query from a message
 * 
 * @param {string} message - User message
 * @returns {string|null} Extracted query or null
 */
function extractProductQuery(message) {
  // Simple regex-based extraction of product queries
  // Could be enhanced with more advanced NLP in production
  
  // Common patterns for asking about products
  const patterns = [
    // English patterns
    /do you (have|sell|stock) (a |an |the |some )?([a-zA-Z0-9 ]+)(\?|\.|\s|$)/i,
    /looking for (a |an |the |some )?([a-zA-Z0-9 ]+)(\?|\.|\s|$)/i,
    /where can i (find|get|buy) (a |an |the |some )?([a-zA-Z0-9 ]+)(\?|\.|\s|$)/i,
    /is ([a-zA-Z0-9 ]+) (available|in stock)(\?|\.|\s|$)/i,
    /check ([a-zA-Z0-9 ]+) (availability|stock|price)(\?|\.|\s|$)/i,
    
    // Arabic patterns (simplified)
    /هل (يوجد|عندك|عندكم|لديك|لديكم) ([a-zA-Z0-9 \u0600-\u06FF]+)(\?|\.|\s|$)/i,
    /أبحث عن ([a-zA-Z0-9 \u0600-\u06FF]+)(\?|\.|\s|$)/i,
    /وين (أحصل|أجد|ألقى) ([a-zA-Z0-9 \u0600-\u06FF]+)(\?|\.|\s|$)/i,
  ];
  
  // Try each pattern
  for (const pattern of patterns) {
    const match = message.match(pattern);
    if (match) {
      // Different patterns have the product name in different capture groups
      const productQuery = match[2] || match[1] || match[3];
      if (productQuery && productQuery.length > 2) {
        return productQuery.trim();
      }
    }
  }
  
  // Direct mention of product types
  const productTypes = ['PC', 'laptop', 'monitor', 'keyboard', 'mouse', 'GPU', 'CPU', 'RAM', 'SSD', 'HDD', 'RTX', 'GTX'];
  for (const type of productTypes) {
    if (message.toLowerCase().includes(type.toLowerCase())) {
      return type;
    }
  }
  
  return null;
}

/**
 * Check if the message is a general inventory inquiry
 * 
 * @param {string} message - User message
 * @returns {boolean} Whether it's a general inquiry
 */
function isGeneralStockQuery(message) {
  const lowerMsg = message.toLowerCase();
  
  const generalStockPatterns = [
    // English patterns
    /what (do you|products) (have|sell|offer)/i,
    /inventory|stock|availability/i,
    /what('s| is) (available|in stock)/i,
    
    // Arabic patterns
    /ما (هي|هو) (المنتجات|البضاعة|المخزون)/i,
    /شنو عندكم/i,
    /المتوفر|متوفر|البضاعة|المخزون/i
  ];
  
  return generalStockPatterns.some(pattern => pattern.test(lowerMsg));
}

/**
 * Set the stock manager (used by external modules)
 * 
 * @param {Object} manager - Stock manager instance
 */
function setStockManager(manager) {
  if (manager && typeof manager.searchStock === 'function') {
    stockManager = manager;
    return true;
  }
  return false;
}

module.exports = {
  processStockQuery,
  handleProductInquiry,
  setStockManager,
  default: {
    processStockQuery,
    handleProductInquiry,
    setStockManager
  }
};
