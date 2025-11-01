/**
 * Stock Handler for MOBPC Chatbot
 * 
 * Handles inventory requests and provides real-time stock information
 * to customers through the Instagram chatbot.
 * 
 * This version uses the shared stock manager from the unified server.
 */

// Import shared stock manager from unified server
// We use a dynamic import to avoid circular dependencies
let sharedStockManager: any;
try {
  // This will work when running in unified mode
  const unifiedServer = require('../../unified-server-fixed');
  sharedStockManager = unifiedServer.sharedStockManager;
} catch (error) {
  // Fallback to standalone mode
  const stockIntegration = require('../../util/stockIntegration').default;
  sharedStockManager = stockIntegration;
}

interface StockQueryResult {
  isProductQuery: boolean;
  response: string | null;
  products?: any[];
}

/**
 * Process a user message for stock-related queries
 */
export function processStockQuery(message: string, language: 'en' | 'ar' = 'en'): StockQueryResult {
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
    const stats = sharedStockManager.getStats();
    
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
 */
export function handleProductInquiry(message: string, language: 'en' | 'ar' = 'en'): {
  found: boolean;
  response?: string;
  products?: any[];
} {
  const query = extractProductQuery(message);
  if (!query) {
    return { found: false };
  }
  
  // Search for products matching the query
  const products = sharedStockManager.searchStock(query);
  
  if (products.length === 0) {
    // No products found
    if (language === 'ar') {
      return {
        found: true,
        response: `للأسف، لم نجد أي منتجات تطابق "${query}". هل يمكنك تحديد البحث أكثر؟`,
        products: []
      };
    } else {
      return {
        found: true,
        response: `I couldn't find any products matching "${query}". Could you be more specific?`,
        products: []
      };
    }
  } else if (products.length === 1) {
    // Single product match
    const product = products[0];
    const formattedProduct = sharedStockManager.formatStockResponse(product, language);
    
    if (language === 'ar') {
      return {
        found: true,
        response: `وجدت هذا المنتج:\n\n${formattedProduct}`,
        products: products
      };
    } else {
      return {
        found: true,
        response: `I found this product for you:\n\n${formattedProduct}`,
        products: products
      };
    }
  } else {
    // Multiple product matches
    if (language === 'ar') {
      const response = `وجدت ${products.length} منتجات تطابق "${query}":\n\n` +
        products.map((p, i) => `${i + 1}. ${p.name} - ${p.price} ريال${p.stock > 0 ? ' (متوفر)' : ' (غير متوفر)'}`).join('\n');
      
      return {
        found: true,
        response,
        products
      };
    } else {
      const response = `I found ${products.length} products matching "${query}":\n\n` +
        products.map((p, i) => `${i + 1}. ${p.name} - ${p.price} OMR${p.stock > 0 ? ' (In Stock)' : ' (Out of Stock)'}`).join('\n');
      
      return {
        found: true,
        response,
        products
      };
    }
  }
}

/**
 * Extract a product query from a message
 */
function extractProductQuery(message: string): string | null {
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
 */
function isGeneralStockQuery(message: string): boolean {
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

export default {
  processStockQuery,
  handleProductInquiry
};
