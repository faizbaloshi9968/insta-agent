import * as fs from 'fs';
import * as path from 'path';
import * as csv from 'csv-parse/sync';
import * as XLSX from 'xlsx';

interface StockItem {
  id: string;             // Could be SKU, ID, ProductID, etc.
  name: string;           // Product name in English
  nameAr?: string;        // Optional Arabic name
  category?: string;      // Product category
  brand?: string;         // Brand name
  price: number;          // Price (will be normalized to number)
  stock: number;          // Stock quantity (will be normalized to number)
  location?: string;      // Store location
  specs?: string;         // Product specifications
  warranty?: string;      // Warranty information
  lastUpdated: string;    // Timestamp of last update
  
  // Original data with all columns
  originalData: Record<string, any>;
}

interface ColumnMapping {
  id: string;            // Column name for product ID/SKU
  name: string;          // Column name for product name
  nameAr?: string;       // Column name for Arabic product name
  category?: string;     // Column name for category
  brand?: string;        // Column name for brand
  price: string;         // Column name for price
  stock: string;         // Column name for stock quantity
  location?: string;     // Column name for location
  specs?: string;        // Column name for specifications
  warranty?: string;     // Column name for warranty
  [key: string]: string | undefined; // Additional columns
}

export class SmartStockManager {
  private stockPath: string;
  private stockData: Map<string, StockItem>;
  private lastUpdate: Date;
  private columnMapping: ColumnMapping | null = null;

  constructor(stockPath?: string) {
    // Allow custom stock path, or default to data/stock.csv
    this.stockPath = stockPath || path.join(__dirname, '../data/stock.csv');
    this.stockData = new Map();
    this.lastUpdate = new Date();

    // Watch for file changes
    if (fs.existsSync(this.stockPath)) {
      fs.watchFile(this.stockPath, () => {
        console.log('Stock file updated, reloading...');
        this.loadStock();
      });
    }
  }

  /**
   * Load stock from a file (CSV or Excel)
   */
  public loadStock(filePath?: string): void {
    if (filePath) {
      this.stockPath = filePath;
    }
    
    try {
      if (!fs.existsSync(this.stockPath)) {
        console.error(`Stock file not found: ${this.stockPath}`);
        return;
      }

      // Determine file type based on extension
      const ext = path.extname(this.stockPath).toLowerCase();
      
      if (ext === '.csv') {
        this.loadFromCSV();
      } else if (ext === '.xlsx' || ext === '.xls') {
        this.loadFromExcel();
      } else {
        console.error(`Unsupported file type: ${ext}`);
      }

      this.lastUpdate = new Date();
      console.log(`Loaded ${this.stockData.size} stock items`);
      
    } catch (error) {
      console.error('Error loading stock file:', error);
    }
  }

  /**
   * Load data from a CSV file
   */
  private loadFromCSV(): void {
    try {
      const fileContent = fs.readFileSync(this.stockPath, 'utf-8');
      const records = csv.parse(fileContent, {
        columns: true,
        skip_empty_lines: true
      });

      if (records.length === 0) {
        console.warn('No records found in CSV file');
        return;
      }

      // Analyze and map columns
      this.analyzeColumns(records[0]);
      
      // Process records
      this.processRecords(records);
      
    } catch (error) {
      console.error('Error parsing CSV:', error);
    }
  }

  /**
   * Load data from an Excel file
   */
  private loadFromExcel(): void {
    try {
      const workbook = XLSX.readFile(this.stockPath);
      const sheetName = workbook.SheetNames[0]; // Use first sheet
      const worksheet = workbook.Sheets[sheetName];
      
      // Convert to JSON
      const records = XLSX.utils.sheet_to_json(worksheet);
      
      if (records.length === 0) {
        console.warn('No records found in Excel file');
        return;
      }

      // Analyze and map columns
      this.analyzeColumns(records[0]);
      
      // Process records
      this.processRecords(records);
      
    } catch (error) {
      console.error('Error parsing Excel:', error);
    }
  }

  /**
   * Analyze columns to determine what they represent
   */
  private analyzeColumns(sampleRecord: Record<string, any>): void {
    const mapping: ColumnMapping = {
      id: '',
      name: '',
      price: '',
      stock: '',
    };
    
    const columnNames = Object.keys(sampleRecord);
    
    // Iterate through all column names and try to determine what they represent
    columnNames.forEach(column => {
      const lowerCol = column.toLowerCase();
      
      // Product ID detection
      if (
        /^(sku|id|product[_\s]?id|item[_\s]?id|code|product[_\s]?code)$/i.test(lowerCol) &&
        !mapping.id
      ) {
        mapping.id = column;
      }
      
      // Product name detection
      else if (
        /^(name|product[_\s]?name|title|item[_\s]?name|description|item|product)$/i.test(lowerCol) &&
        !mapping.name
      ) {
        mapping.name = column;
      }
      
      // Arabic name detection
      else if (
        /^(arabic|name[_\s]?ar|arabic[_\s]?name|name[_\s]?arabic|title[_\s]?ar)$/i.test(lowerCol) &&
        !mapping.nameAr
      ) {
        mapping.nameAr = column;
      }
      
      // Price detection
      else if (
        /^(price|cost|amount|value|sale[_\s]?price|retail[_\s]?price)$/i.test(lowerCol) &&
        !mapping.price
      ) {
        mapping.price = column;
      }
      
      // Stock/quantity detection
      else if (
        /^(stock|quantity|qty|inventory|available|in[_\s]?stock|count|units)$/i.test(lowerCol) &&
        !mapping.stock
      ) {
        mapping.stock = column;
      }
      
      // Category detection
      else if (
        /^(category|cat|type|group|department)$/i.test(lowerCol) &&
        !mapping.category
      ) {
        mapping.category = column;
      }
      
      // Brand detection
      else if (
        /^(brand|manufacturer|maker|vendor|supplier)$/i.test(lowerCol) &&
        !mapping.brand
      ) {
        mapping.brand = column;
      }
      
      // Location detection
      else if (
        /^(location|store|warehouse|place|position|branch|outlet)$/i.test(lowerCol) &&
        !mapping.location
      ) {
        mapping.location = column;
      }
      
      // Specs detection
      else if (
        /^(spec|specs|specification|details|features|properties)$/i.test(lowerCol) &&
        !mapping.specs
      ) {
        mapping.specs = column;
      }
      
      // Warranty detection
      else if (
        /^(warranty|guarantee|coverage)$/i.test(lowerCol) &&
        !mapping.warranty
      ) {
        mapping.warranty = column;
      }
    });
    
    // If we couldn't identify some crucial columns, make educated guesses
    if (!mapping.id) {
      // Try to find a column that looks like an ID (alphanumeric with possible dashes)
      for (const column of columnNames) {
        const sample = String(sampleRecord[column]);
        if (/^[A-Za-z0-9-]+$/.test(sample) && sample.length < 20) {
          mapping.id = column;
          break;
        }
      }
      // If still not found, use the first column
      if (!mapping.id && columnNames.length > 0) {
        mapping.id = columnNames[0];
      }
    }
    
    // If no name column identified, try to find a string column
    if (!mapping.name) {
      for (const column of columnNames) {
        const sample = sampleRecord[column];
        if (typeof sample === 'string' && sample.length > 3 && 
            column !== mapping.id && column !== mapping.category) {
          mapping.name = column;
          break;
        }
      }
    }
    
    // If no price column identified, try to find a numeric column
    if (!mapping.price) {
      for (const column of columnNames) {
        const sample = sampleRecord[column];
        if (!isNaN(parseFloat(sample)) && 
            parseFloat(sample) > 0 && 
            column !== mapping.stock) {
          mapping.price = column;
          break;
        }
      }
    }
    
    // If no stock column identified but we have a price, guess the other numeric column
    if (!mapping.stock && mapping.price) {
      for (const column of columnNames) {
        const sample = sampleRecord[column];
        if (!isNaN(parseFloat(sample)) && 
            column !== mapping.price && 
            parseFloat(sample) >= 0) {
          mapping.stock = column;
          break;
        }
      }
    }
    
    // Save the column mapping
    this.columnMapping = mapping;
    console.log('Column mapping detected:', this.columnMapping);
  }

  /**
   * Process records with the detected column mapping
   */
  private processRecords(records: Record<string, any>[]): void {
    if (!this.columnMapping) {
      console.error('No column mapping available');
      return;
    }
    
    this.stockData.clear();
    
    records.forEach(record => {
      try {
        // Skip empty records
        if (Object.keys(record).length === 0) {
          return;
        }
        
        // Use the column mapping to extract data
        const item: StockItem = {
          id: String(record[this.columnMapping!.id] || ''),
          name: String(record[this.columnMapping!.name] || ''),
          nameAr: this.columnMapping!.nameAr ? String(record[this.columnMapping!.nameAr] || '') : undefined,
          category: this.columnMapping!.category ? String(record[this.columnMapping!.category] || '') : undefined,
          brand: this.columnMapping!.brand ? String(record[this.columnMapping!.brand] || '') : undefined,
          price: this.parseNumber(record[this.columnMapping!.price]),
          stock: this.parseNumber(record[this.columnMapping!.stock]),
          location: this.columnMapping!.location ? String(record[this.columnMapping!.location] || '') : undefined,
          specs: this.columnMapping!.specs ? String(record[this.columnMapping!.specs] || '') : undefined,
          warranty: this.columnMapping!.warranty ? String(record[this.columnMapping!.warranty] || '') : undefined,
          lastUpdated: new Date().toISOString(),
          originalData: { ...record }
        };
        
        // Only add item if it has an id, name, and either price or stock
        if (item.id && item.name && (item.price !== undefined || item.stock !== undefined)) {
          this.stockData.set(item.id, item);
        }
      } catch (error) {
        console.error('Error processing record:', error, record);
      }
    });
  }

  /**
   * Parse a value to number, handling different formats
   */
  private parseNumber(value: any): number {
    if (value === undefined || value === null) {
      return 0;
    }
    
    if (typeof value === 'number') {
      return value;
    }
    
    // Convert to string
    const str = String(value);
    
    // Remove currency symbols and non-numeric characters except decimal point
    const cleanStr = str.replace(/[^0-9.,-]/g, '')
      // Replace comma as decimal separator (e.g., European format)
      .replace(/,/g, '.');
    
    // Parse the cleaned string
    return parseFloat(cleanStr) || 0;
  }

  /**
   * Check stock by ID
   */
  public checkStock(id: string): StockItem | null {
    return this.stockData.get(id) || null;
  }

  /**
   * Search stock by query
   */
  public searchStock(query: string): StockItem[] {
    const results: StockItem[] = [];
    const searchTerm = query.toLowerCase();
    
    this.stockData.forEach(item => {
      // Check all standard fields
      if (
        item.id.toLowerCase().includes(searchTerm) ||
        item.name.toLowerCase().includes(searchTerm) ||
        (item.nameAr && item.nameAr.toLowerCase().includes(searchTerm)) ||
        (item.category && item.category.toLowerCase().includes(searchTerm)) ||
        (item.brand && item.brand.toLowerCase().includes(searchTerm)) ||
        (item.specs && item.specs.toLowerCase().includes(searchTerm))
      ) {
        results.push(item);
        return;
      }
      
      // Check original data fields
      for (const [key, value] of Object.entries(item.originalData)) {
        if (String(value).toLowerCase().includes(searchTerm)) {
          results.push(item);
          return; // Avoid duplicates
        }
      }
    });
    
    return results;
  }

  /**
   * Get items by category
   */
  public getByCategory(category: string): StockItem[] {
    const results: StockItem[] = [];
    const categoryLower = category.toLowerCase();
    
    this.stockData.forEach(item => {
      if (item.category && item.category.toLowerCase().includes(categoryLower)) {
        results.push(item);
      }
    });
    
    return results;
  }

  /**
   * Get items in stock
   */
  public getInStock(): StockItem[] {
    const results: StockItem[] = [];
    
    this.stockData.forEach(item => {
      if (item.stock > 0) {
        results.push(item);
      }
    });
    
    return results;
  }

  /**
   * Get items with low stock
   */
  public getLowStock(threshold: number = 5): StockItem[] {
    const results: StockItem[] = [];
    
    this.stockData.forEach(item => {
      if (item.stock > 0 && item.stock <= threshold) {
        results.push(item);
      }
    });
    
    return results;
  }

  /**
   * Get items within a price range
   */
  public getPriceRange(minPrice: number, maxPrice: number): StockItem[] {
    const results: StockItem[] = [];
    
    this.stockData.forEach(item => {
      if (item.price >= minPrice && item.price <= maxPrice) {
        results.push(item);
      }
    });
    
    return results.sort((a, b) => a.price - b.price);
  }

  /**
   * Generate product recommendations
   */
  public getRecommendations(category: string, priceLimit?: number): StockItem[] {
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

  /**
   * Format item for display
   */
  public formatStockResponse(item: StockItem, language: 'en' | 'ar' = 'en'): string {
    if (language === 'ar' && item.nameAr) {
      return `${item.nameAr}
السعر: ${item.price} ريال
المخزون: ${item.stock > 0 ? `متوفر (${item.stock})` : 'غير متوفر'}
${item.location ? `الموقع: ${item.location}` : ''}
${item.warranty ? `الضمان: ${item.warranty}` : ''}`;
    }
    
    return `${item.name}
Price: ${item.price} OMR
Stock: ${item.stock > 0 ? `Available (${item.stock} units)` : 'Out of Stock'}
${item.location ? `Location: ${item.location}` : ''}
${item.warranty ? `Warranty: ${item.warranty}` : ''}
${item.specs ? `Specs: ${item.specs}` : ''}`;
  }

  /**
   * Get statistics about the stock
   */
  public getStats(): {
    totalProducts: number;
    totalItems: number;
    totalValue: string;
    outOfStock: number;
    lowStock: number;
    lastUpdate: string;
  } {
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

// Export singleton instance and class
const smartStockManager = new SmartStockManager();
export default smartStockManager;
