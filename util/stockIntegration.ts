/**
 * Stock Integration for Instagram Chatbot
 * 
 * This module integrates the smart stock management system with the Instagram chatbot,
 * allowing the chatbot to check stock, search for products, and provide real-time 
 * inventory information to customers.
 */

import { SmartStockManager } from './smartStockManager';

// Default stock file location
const DEFAULT_STOCK_PATH = './data/stock.csv';

class StockIntegration {
  private stockManager: SmartStockManager;
  private lastRefresh: Date;
  
  constructor(stockPath: string = DEFAULT_STOCK_PATH) {
    this.stockManager = new SmartStockManager(stockPath);
    this.lastRefresh = new Date();
    this.initialize();
  }
  
  /**
   * Initialize the stock integration
   */
  private initialize(): void {
    // Load initial stock data
    this.stockManager.loadStock();
    
    // Set up auto-refresh every hour
    setInterval(() => {
      this.stockManager.loadStock();
      this.lastRefresh = new Date();
      console.log('Stock data auto-refreshed at', this.lastRefresh.toISOString());
    }, 60 * 60 * 1000); // 1 hour
    
    console.log('Stock integration initialized');
  }
  
  /**
   * Check if a product is in stock
   */
  public isInStock(productId: string): boolean {
    const item = this.stockManager.checkStock(productId);
    return item !== null && item.stock > 0;
  }
  
  /**
   * Get a product by ID
   */
  public getProduct(productId: string): any {
    return this.stockManager.checkStock(productId);
  }
  
  /**
   * Search for products
   */
  public searchProducts(query: string, limit: number = 5): any[] {
    const results = this.stockManager.searchStock(query);
    return results.slice(0, limit);
  }
  
  /**
   * Get formatted product information for the chatbot
   */
  public getFormattedProduct(productId: string, language: 'en' | 'ar' = 'en'): string | null {
    const item = this.stockManager.checkStock(productId);
    if (!item) return null;
    
    return this.stockManager.formatStockResponse(item, language);
  }
  
  /**
   * Handle product inquiries from the chatbot
   * 
   * This method parses a message to detect product inquiries and returns appropriate responses
   */
  public handleProductInquiry(message: string, language: 'en' | 'ar' = 'en'): {
    found: boolean;
    response?: string;
    products?: any[];
  } {
    const query = this.extractProductQuery(message);
    if (!query) {
      return { found: false };
    }
    
    // Search for products matching the query
    const products = this.searchProducts(query);
    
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
      const formattedProduct = this.stockManager.formatStockResponse(product, language);
      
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
  private extractProductQuery(message: string): string | null {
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
   * Get stock statistics
   */
  public getStats(): any {
    return this.stockManager.getStats();
  }
}

// Export singleton instance
const stockIntegration = new StockIntegration();
export default stockIntegration;
