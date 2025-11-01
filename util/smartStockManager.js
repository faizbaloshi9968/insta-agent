/**
 * Smart Stock Manager for MOBPC Platform
 * 
 * Automatically analyzes and processes inventory files,
 * detecting column meanings and providing a unified API
 * to work with stock data.
 */

const fs = require('fs');
const path = require('path');
const csv = require('csv-parse/sync');
const XLSX = require('xlsx');

class SmartStockManager {
  /**
   * Create a new SmartStockManager instance
   * 
   */
  constructor() {
    // REFACTOR 2024: Multi-branch support
    this.branches = {
      "muscat_main": {
        name: "Muscat Main Store",
        location: "Al Khuwair",
        phone: "+968 2444 5555",
        workingHours: {
          sunday_thursday: "9:00 AM - 10:00 PM",
          friday: "2:00 PM - 10:00 PM",
          saturday: "9:00 AM - 10:00 PM"
        },
        products: []
      },
      "salalah_branch": {
        name: "Salalah Branch",
        location: "Salalah City Center",
        phone: "+968 2333 4444",
        workingHours: {
          sunday_thursday: "9:00 AM - 9:00 PM",
          friday: "2:00 PM - 9:00 PM",
          saturday: "9:00 AM - 9:00 PM"
        },
        products: []
      },
      "sohar_branch": {
        name: "Sohar Branch",
        location: "Sohar Mall",
        phone: "+968 2666 7777",
        workingHours: {
          sunday_thursday: "10:00 AM - 9:00 PM",
          friday: "2:00 PM - 9:00 PM",
          saturday: "10:00 AM - 9:00 PM"
        },
        products: []
      }
    };
    this.lastUpdated = null;
    this.csvPath = path.join(__dirname, '../data/stock/');
    this.stockData = new Map();
    this.lastUpdate = new Date();
    this.columnMapping = null;
    this.stockPath = path.join(__dirname, '../data/stock/mobpc_stock.csv');
    
    // Load initial stock for all branches
    this.loadAllBranchStock();
  }

  /**
   * Load stock for all branches
   */
  loadAllBranchStock() {
    // Load main branch stock from existing CSV
    const mainStockPath = path.join(this.csvPath, 'mobpc_stock.csv');
    if (fs.existsSync(mainStockPath)) {
      const products = this.loadStockFromFile(mainStockPath);
      if (products) {
        // Distribute stock across branches for demo (can be customized)
        this.branches.muscat_main.products = products;
        
        // Give Salalah branch 50% of the same products with different stock levels
        this.branches.salalah_branch.products = products.map(p => ({
          ...p,
          stock: Math.floor(parseInt(p.stock || 0) * 0.5)
        }));
        
        // Give Sohar branch 30% of products
        this.branches.sohar_branch.products = products.slice(0, Math.floor(products.length * 0.7)).map(p => ({
          ...p,
          stock: Math.floor(parseInt(p.stock || 0) * 0.3)
        }));
      }
    }
    
    // Try to load branch-specific CSVs if they exist
    Object.keys(this.branches).forEach(branchId => {
      const branchCsvPath = path.join(this.csvPath, `${branchId}_stock.csv`);
      if (fs.existsSync(branchCsvPath)) {
        const products = this.loadStockFromFile(branchCsvPath);
        if (products) {
          this.branches[branchId].products = products;
        }
      }
    });
  }

  /**
   * Load stock from a specific branch CSV
   */
  loadBranchStock(branchId, filePath) {
    if (!this.branches[branchId]) {
      console.error(`Branch ${branchId} not found`);
      return false;
    }
    
    const products = this.loadStockFromFile(filePath);
    if (products) {
      this.branches[branchId].products = products;
      return true;
    }
    return false;
  }

  /**
   * Load stock from a file (CSV or Excel)
   * 
   * @param {string} filePath - Path to stock file
   */
  loadStockFromFile(filePath) {
    try {
      if (!fs.existsSync(filePath)) {
        console.error(`Stock file not found: ${filePath}`);
        return null;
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
   * @private
   */
  loadFromCSV() {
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
   * @private
   */
  loadFromExcel() {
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
   * @private
   */
  analyzeColumns(sampleRecord) {
    const mapping = {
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
   * @private
   */
  processRecords(records) {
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
        const item = {
          id: String(record[this.columnMapping.id] || ''),
          name: String(record[this.columnMapping.name] || ''),
          nameAr: this.columnMapping.nameAr ? String(record[this.columnMapping.nameAr] || '') : undefined,
          category: this.columnMapping.category ? String(record[this.columnMapping.category] || '') : undefined,
          brand: this.columnMapping.brand ? String(record[this.columnMapping.brand] || '') : undefined,
          price: this.parseNumber(record[this.columnMapping.price]),
          stock: this.parseNumber(record[this.columnMapping.stock]),
          location: this.columnMapping.location ? String(record[this.columnMapping.location] || '') : undefined,
          specs: this.columnMapping.specs ? String(record[this.columnMapping.specs] || '') : undefined,
          warranty: this.columnMapping.warranty ? String(record[this.columnMapping.warranty] || '') : undefined,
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
   * @private
   */
  parseNumber(value) {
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
   * 
   * @param {string} id - Item ID to check
   * @returns {Object|null} Stock item or null if not found
   */
  checkStock(id) {
    return this.stockData.get(id) || null;
  }

  /**
   * Search stock by query
   * 
   * @param {string} query - Search term
   * @returns {Array} Matching items
   */
  searchStock(query) {
    const results = [];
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
   * 
   * @param {string} category - Category to search for
   * @returns {Array} Matching items
   */
  getByCategory(category) {
    const results = [];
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
   * 
   * @returns {Array} In-stock items
   */
  getInStock() {
    const results = [];
    
    this.stockData.forEach(item => {
      if (item.stock > 0) {
        results.push(item);
      }
    });
    
    return results;
  }

  /**
   * Get items with low stock
   * 
   * @param {number} threshold - Low stock threshold (default: 5)
   * @returns {Array} Low-stock items
   */
  getLowStock(threshold = 5) {
    const results = [];
    
    this.stockData.forEach(item => {
      if (item.stock > 0 && item.stock <= threshold) {
        results.push(item);
      }
    });
    
    return results;
  }

  /**
   * Get items within a price range
   * 
   * @param {number} minPrice - Minimum price
   * @param {number} maxPrice - Maximum price
   * @returns {Array} Items in price range
   */
  getPriceRange(minPrice, maxPrice) {
    const results = [];
    
    this.stockData.forEach(item => {
      if (item.price >= minPrice && item.price <= maxPrice) {
        results.push(item);
      }
    });
    
    return results.sort((a, b) => a.price - b.price);
  }

  /**
   * Generate product recommendations
   * 
   * @param {string} category - Category to search in
   * @param {number} priceLimit - Optional price limit
   * @returns {Array} Recommended items
   */
  getRecommendations(category, priceLimit) {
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
   * 
   * @param {Object} item - Stock item to format
   * @param {string} language - Language code ('en' or 'ar')
   * @returns {string} Formatted item description
   */
  formatStockResponse(item, language = 'en') {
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
   * 
   * @returns {Object} Stock statistics
   */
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

// Export both the class and a singleton instance
const smartStockManager = new SmartStockManager();
module.exports = {
  SmartStockManager,
  default: smartStockManager
};
