import * as fs from 'fs';
import * as path from 'path';
import * as csv from 'csv-parse/sync';

interface StockItem {
  sku: string;
  name: string;
  nameAr?: string;
  category: string;
  brand: string;
  price: number;
  stock: number;
  location: string;
  specs?: string;
  warranty?: string;
  lastUpdated: string;
}

class StockManager {
  private stockPath: string;
  private stockData: Map<string, StockItem>;
  private lastUpdate: Date;

  constructor() {
    this.stockPath = path.join(__dirname, '../data/stock.csv');
    this.stockData = new Map();
    this.lastUpdate = new Date();
    this.loadStock();
    
    // Watch for CSV changes
    if (fs.existsSync(this.stockPath)) {
      fs.watchFile(this.stockPath, () => {
        console.log('Stock CSV updated, reloading...');
        this.loadStock();
      });
    }
  }

  private loadStock() {
    try {
      if (fs.existsSync(this.stockPath)) {
        const fileContent = fs.readFileSync(this.stockPath, 'utf-8');
        const records = csv.parse(fileContent, {
          columns: true,
          skip_empty_lines: true
        });

        this.stockData.clear();
        records.forEach((record: any) => {
          const item: StockItem = {
            sku: record.SKU || record.sku || '',
            name: record.Name || record.name || '',
            nameAr: record.NameAr || record.name_ar || '',
            category: record.Category || record.category || '',
            brand: record.Brand || record.brand || '',
            price: parseFloat(record.Price || record.price || '0'),
            stock: parseInt(record.Stock || record.stock || '0'),
            location: record.Location || record.location || 'Main Store',
            specs: record.Specs || record.specs || '',
            warranty: record.Warranty || record.warranty || '1 Year',
            lastUpdated: new Date().toISOString()
          };
          
          this.stockData.set(item.sku, item);
        });
        
        this.lastUpdate = new Date();
        console.log(`Loaded ${this.stockData.size} stock items`);
      }
    } catch (error) {
      console.error('Error loading stock CSV:', error);
    }
  }

  checkStock(sku: string): StockItem | null {
    return this.stockData.get(sku) || null;
  }

  searchStock(query: string): StockItem[] {
    const results: StockItem[] = [];
    const searchTerm = query.toLowerCase();
    
    this.stockData.forEach(item => {
      if (
        item.name.toLowerCase().includes(searchTerm) ||
        item.nameAr?.toLowerCase().includes(searchTerm) ||
        item.sku.toLowerCase().includes(searchTerm) ||
        item.brand.toLowerCase().includes(searchTerm) ||
        item.category.toLowerCase().includes(searchTerm)
      ) {
        results.push(item);
      }
    });
    
    return results;
  }

  getByCategory(category: string): StockItem[] {
    const results: StockItem[] = [];
    this.stockData.forEach(item => {
      if (item.category.toLowerCase() === category.toLowerCase()) {
        results.push(item);
      }
    });
    return results;
  }

  getInStock(): StockItem[] {
    const results: StockItem[] = [];
    this.stockData.forEach(item => {
      if (item.stock > 0) {
        results.push(item);
      }
    });
    return results;
  }

  getLowStock(threshold: number = 5): StockItem[] {
    const results: StockItem[] = [];
    this.stockData.forEach(item => {
      if (item.stock > 0 && item.stock <= threshold) {
        results.push(item);
      }
    });
    return results;
  }

  getPriceRange(minPrice: number, maxPrice: number): StockItem[] {
    const results: StockItem[] = [];
    this.stockData.forEach(item => {
      if (item.price >= minPrice && item.price <= maxPrice) {
        results.push(item);
      }
    });
    return results.sort((a, b) => a.price - b.price);
  }

  getRecommendations(category: string, priceLimit?: number): StockItem[] {
    let items = this.getByCategory(category).filter(item => item.stock > 0);
    
    if (priceLimit) {
      items = items.filter(item => item.price <= priceLimit);
    }
    
    // Sort by stock (popular items) and price
    return items.sort((a, b) => {
      // Prioritize items with moderate stock (not too high, not too low)
      const stockScoreA = a.stock > 10 ? 10 : a.stock;
      const stockScoreB = b.stock > 10 ? 10 : b.stock;
      return stockScoreB - stockScoreA;
    }).slice(0, 5);
  }

  formatStockResponse(item: StockItem): string {
    // Arabic Unicode ranges for language detection
    const arabicPattern = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
    
    // Default to Arabic
    const lang: 'en' | 'ar' = 'ar';
    if (lang === 'ar' && item.nameAr) {
      return `${item.nameAr}
السعر: ${item.price} ريال
المخزون: ${item.stock > 0 ? `متوفر (${item.stock})` : 'غير متوفر'}
الموقع: ${item.location}
الضمان: ${item.warranty}`;
    }
    
    return `${item.name}
Price: ${item.price} OMR
Stock: ${item.stock > 0 ? `Available (${item.stock} units)` : 'Out of Stock'}
Location: ${item.location}
Warranty: ${item.warranty}
${item.specs ? `Specs: ${item.specs}` : ''}`;
  }

  generateCSVTemplate() {
    const template = `SKU,Name,NameAr,Category,Brand,Price,Stock,Location,Specs,Warranty
RTX5080-MSI,MSI RTX 5080 Gaming PC,كمبيوتر ألعاب MSI RTX 5080,Gaming PC,MSI,899,5,Muscat Main,Intel i5-14400F 16GB DDR5 1TB SSD,2 Years
RTX5070-PNY,PNY RTX 5070 12GB,بطاقة رسومات PNY RTX 5070,Graphics Card,PNY,599,8,Muscat Main,12GB GDDR7 PCIe 5.0,2 Years
MON-AOC27,AOC 27" Gaming Monitor,شاشة ألعاب AOC 27,Monitor,AOC,149,12,Muscat Main,144Hz IPS 1ms HDR10,1 Year`;
    
    fs.writeFileSync(path.join(__dirname, '../data/stock_template.csv'), template);
    return 'Template created at data/stock_template.csv';
  }

  getStats() {
    let totalItems = 0;
    let totalValue = 0;
    let outOfStock = 0;
    let lowStock = 0;
    
    this.stockData.forEach(item => {
      totalItems += item.stock;
      totalValue += item.stock * item.price;
      if (item.stock === 0) outOfStock++;
      if (item.stock > 0 && item.stock <= 5) lowStock++;
    });
    
    return {
      totalProducts: this.stockData.size,
      totalItems,
      totalValue: totalValue.toFixed(2),
      outOfStock,
      lowStock,
      lastUpdate: this.lastUpdate.toISOString()
    };
  }
}

export default StockManager;
