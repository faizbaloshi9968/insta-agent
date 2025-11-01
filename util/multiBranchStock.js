/**
 * Multi-Branch Stock Management System
 * REFACTOR 2024: Complete multi-branch inventory support
 */

const fs = require('fs');
const path = require('path');
const csv = require('csv-parse/sync');

class MultiBranchStockManager {
  constructor() {
    this.branches = this.loadBranchesConfig();
    this.lastUpdated = new Date();
    this.stockPath = path.join(__dirname, '../data/stock/');
    
    // Load initial stock for all branches
    this.loadAllBranchStock();
  }

  /**
   * Load branches configuration
   */
  loadBranchesConfig() {
    const defaultBranches = {
      "muscat_main": {
        id: "muscat_main",
        name: "Muscat Main Store",
        nameAr: "فرع مسقط الرئيسي",
        location: "Al Khuwair, Near City Centre",
        phone: "+968 2444 5555",
        whatsapp: "+968 9444 5555",
        email: "muscat@mobpc.om",
        workingHours: {
          sunday_thursday: "9:00 AM - 10:00 PM",
          friday: "2:00 PM - 10:00 PM",
          saturday: "9:00 AM - 10:00 PM"
        },
        services: ["sales", "repairs", "custom_builds", "gaming_setup"],
        products: []
      },
      "salalah_branch": {
        id: "salalah_branch",
        name: "Salalah Branch",
        nameAr: "فرع صلالة",
        location: "Salalah City Center, Ground Floor",
        phone: "+968 2333 4444",
        whatsapp: "+968 9333 4444",
        email: "salalah@mobpc.om",
        workingHours: {
          sunday_thursday: "9:00 AM - 9:00 PM",
          friday: "2:00 PM - 9:00 PM",
          saturday: "9:00 AM - 9:00 PM"
        },
        services: ["sales", "basic_repairs"],
        products: []
      },
      "sohar_branch": {
        id: "sohar_branch",
        name: "Sohar Branch",
        nameAr: "فرع صحار",
        location: "Sohar Mall, First Floor",
        phone: "+968 2666 7777",
        whatsapp: "+968 9666 7777",
        email: "sohar@mobpc.om",
        workingHours: {
          sunday_thursday: "10:00 AM - 9:00 PM",
          friday: "2:00 PM - 9:00 PM",
          saturday: "10:00 AM - 9:00 PM"
        },
        services: ["sales"],
        products: []
      }
    };

    // Try to load from branches.json if exists
    const branchesPath = path.join(__dirname, '../data/knowledge/branches.json');
    if (fs.existsSync(branchesPath)) {
      try {
        const savedBranches = JSON.parse(fs.readFileSync(branchesPath, 'utf8'));
        // Merge with defaults
        return { ...defaultBranches, ...savedBranches };
      } catch (error) {
        console.error('Error loading branches config:', error);
      }
    }
    
    // Save default branches
    this.saveBranchesConfig(defaultBranches);
    return defaultBranches;
  }

  /**
   * Save branches configuration
   */
  saveBranchesConfig(branches) {
    const branchesPath = path.join(__dirname, '../data/knowledge/branches.json');
    const dir = path.dirname(branchesPath);
    
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    fs.writeFileSync(branchesPath, JSON.stringify(branches, null, 2));
  }

  /**
   * Load stock for all branches
   */
  loadAllBranchStock() {
    // Load main stock file if exists
    const mainStockPath = path.join(this.stockPath, 'mobpc_stock.csv');
    if (fs.existsSync(mainStockPath)) {
      const products = this.loadCSVFile(mainStockPath);
      if (products && products.length > 0) {
        // Distribute to branches for demo
        this.distributeStockToBranches(products);
      }
    }
    
    // Load branch-specific files if they exist
    Object.keys(this.branches).forEach(branchId => {
      const branchFile = path.join(this.stockPath, `${branchId}_stock.csv`);
      if (fs.existsSync(branchFile)) {
        const products = this.loadCSVFile(branchFile);
        if (products) {
          this.branches[branchId].products = products;
          console.log(`Loaded ${products.length} products for ${branchId}`);
        }
      }
    });
  }

  /**
   * Distribute stock across branches (for demo/initial setup)
   */
  distributeStockToBranches(products) {
    // Muscat gets full stock
    this.branches.muscat_main.products = products.map(p => ({...p}));
    
    // Salalah gets 70% of products with 50% stock levels
    this.branches.salalah_branch.products = products
      .slice(0, Math.floor(products.length * 0.7))
      .map(p => ({
        ...p,
        stock: Math.max(1, Math.floor(parseInt(p.stock || 0) * 0.5))
      }));
    
    // Sohar gets 50% of products with 30% stock levels
    this.branches.sohar_branch.products = products
      .slice(0, Math.floor(products.length * 0.5))
      .map(p => ({
        ...p,
        stock: Math.max(1, Math.floor(parseInt(p.stock || 0) * 0.3))
      }));
  }

  /**
   * Load CSV file
   */
  loadCSVFile(filePath) {
    try {
      const fileContent = fs.readFileSync(filePath, 'utf-8');
      const records = csv.parse(fileContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true
      });
      
      return records.map(record => this.normalizeProduct(record));
    } catch (error) {
      console.error(`Error loading CSV ${filePath}:`, error);
      return null;
    }
  }

  /**
   * Normalize product data
   */
  normalizeProduct(record) {
    // Map various column names to standard format
    const product = {
      id: record.SKU || record.ID || record.id || record.ProductID || '',
      name: record.Name || record.ProductName || record.name || '',
      nameAr: record.NameAr || record.ArabicName || record.name_ar || '',
      price: parseFloat(record.Price || record.price || 0),
      stock: parseInt(record.Stock || record.Quantity || record.stock || 0),
      category: record.Category || record.category || '',
      brand: record.Brand || record.brand || '',
      specs: record.Specs || record.specifications || '',
      warranty: record.Warranty || record.warranty || '1 year'
    };
    
    return product;
  }

  /**
   * Search for products across all branches
   */
  searchAllBranches(query, language = 'en') {
    const results = {
      found: false,
      totalStock: 0,
      branches: [],
      message: ''
    };
    
    const searchTerm = query.toLowerCase();
    
    // Search each branch
    Object.entries(this.branches).forEach(([branchId, branch]) => {
      const products = branch.products || [];
      const matches = products.filter(product => {
        const nameToSearch = language === 'ar' && product.nameAr ? 
          product.nameAr : product.name;
        
        return nameToSearch && (
          nameToSearch.toLowerCase().includes(searchTerm) ||
          (product.category && product.category.toLowerCase().includes(searchTerm)) ||
          (product.brand && product.brand.toLowerCase().includes(searchTerm)) ||
          (product.id && product.id.toLowerCase().includes(searchTerm))
        );
      });
      
      if (matches.length > 0) {
        results.found = true;
        const branchStock = matches.reduce((sum, p) => sum + (p.stock || 0), 0);
        results.totalStock += branchStock;
        
        results.branches.push({
          branchId,
          branchName: language === 'ar' ? branch.nameAr : branch.name,
          location: branch.location,
          products: matches,
          totalStock: branchStock
        });
      }
    });
    
    // Generate response message
    if (results.found) {
      if (language === 'ar') {
        results.message = this.generateArabicStockMessage(results);
      } else {
        results.message = this.generateEnglishStockMessage(results);
      }
    } else {
      if (language === 'ar') {
        results.message = `عذراً، لم أجد "${query}" في أي من فروعنا. هل تريد البحث عن منتج آخر؟`;
      } else {
        results.message = `Sorry, I couldn't find "${query}" in any of our branches. Would you like to search for something else?`;
      }
    }
    
    return results;
  }

  /**
   * Search specific branch
   */
  searchBranch(branchId, query, language = 'en') {
    const branch = this.branches[branchId];
    if (!branch) {
      return {
        found: false,
        message: language === 'ar' ? 
          'عذراً، لم أجد هذا الفرع' : 
          'Sorry, branch not found'
      };
    }
    
    const searchTerm = query.toLowerCase();
    const products = branch.products || [];
    
    const matches = products.filter(product => {
      const nameToSearch = language === 'ar' && product.nameAr ? 
        product.nameAr : product.name;
      
      return nameToSearch && (
        nameToSearch.toLowerCase().includes(searchTerm) ||
        (product.category && product.category.toLowerCase().includes(searchTerm)) ||
        (product.brand && product.brand.toLowerCase().includes(searchTerm))
      );
    });
    
    if (matches.length > 0) {
      const branchName = language === 'ar' ? branch.nameAr : branch.name;
      return {
        found: true,
        branch: branchName,
        products: matches,
        message: language === 'ar' ?
          `نعم، لدينا ${matches.length} منتج في ${branchName}` :
          `Yes, we have ${matches.length} product(s) at ${branchName}`
      };
    }
    
    return {
      found: false,
      message: language === 'ar' ?
        `عذراً، "${query}" غير متوفر في ${branch.nameAr}` :
        `Sorry, "${query}" is not available at ${branch.name}`
    };
  }

  /**
   * Generate English stock message
   */
  generateEnglishStockMessage(results) {
    const product = results.branches[0].products[0];
    
    if (results.branches.length === 1) {
      const branch = results.branches[0];
      return `Yes! ${product.name} is available at our ${branch.branchName} (${branch.totalStock} units in stock). Price: ${product.price} OMR.`;
    } else {
      let message = `Great news! ${product.name} is available at multiple branches:\n\n`;
      results.branches.forEach(branch => {
        const branchProduct = branch.products[0];
        message += `📍 ${branch.branchName}: ${branchProduct.stock} units\n`;
      });
      message += `\nTotal available: ${results.totalStock} units across all branches.`;
      message += `\nPrice: ${product.price} OMR`;
      return message;
    }
  }

  /**
   * Generate Arabic stock message
   */
  generateArabicStockMessage(results) {
    const product = results.branches[0].products[0];
    const productName = product.nameAr || product.name;
    
    if (results.branches.length === 1) {
      const branch = results.branches[0];
      return `نعم! ${productName} متوفر في ${branch.branchName} (${branch.totalStock} قطعة في المخزون). السعر: ${product.price} ريال عماني.`;
    } else {
      let message = `خبر سار! ${productName} متوفر في عدة فروع:\n\n`;
      results.branches.forEach(branch => {
        const branchProduct = branch.products[0];
        message += `📍 ${branch.branchName}: ${branchProduct.stock} قطعة\n`;
      });
      message += `\nالإجمالي المتوفر: ${results.totalStock} قطعة في جميع الفروع.`;
      message += `\nالسعر: ${product.price} ريال عماني`;
      return message;
    }
  }

  /**
   * Get branch information
   */
  getBranchInfo(branchId, language = 'en') {
    const branch = this.branches[branchId];
    if (!branch) return null;
    
    return {
      name: language === 'ar' ? branch.nameAr : branch.name,
      location: branch.location,
      phone: branch.phone,
      whatsapp: branch.whatsapp,
      workingHours: branch.workingHours,
      services: branch.services,
      productCount: branch.products ? branch.products.length : 0,
      totalStock: branch.products ? 
        branch.products.reduce((sum, p) => sum + (p.stock || 0), 0) : 0
    };
  }

  /**
   * Get all branches summary
   */
  getAllBranchesSummary(language = 'en') {
    return Object.entries(this.branches).map(([id, branch]) => ({
      id,
      name: language === 'ar' ? branch.nameAr : branch.name,
      location: branch.location,
      phone: branch.phone,
      productCount: branch.products ? branch.products.length : 0,
      totalStock: branch.products ? 
        branch.products.reduce((sum, p) => sum + (p.stock || 0), 0) : 0
    }));
  }

  /**
   * Add or update branch
   */
  addOrUpdateBranch(branchId, branchData) {
    this.branches[branchId] = {
      ...this.branches[branchId],
      ...branchData,
      id: branchId,
      products: this.branches[branchId]?.products || []
    };
    
    this.saveBranchesConfig(this.branches);
    return true;
  }

  /**
   * Upload stock for specific branch
   */
  uploadBranchStock(branchId, filePath) {
    if (!this.branches[branchId]) {
      return { success: false, message: 'Branch not found' };
    }
    
    const products = this.loadCSVFile(filePath);
    if (products && products.length > 0) {
      this.branches[branchId].products = products;
      
      // Save the CSV to branch-specific file
      const branchStockPath = path.join(this.stockPath, `${branchId}_stock.csv`);
      fs.copyFileSync(filePath, branchStockPath);
      
      return { 
        success: true, 
        message: `Loaded ${products.length} products for ${this.branches[branchId].name}` 
      };
    }
    
    return { success: false, message: 'Failed to load stock file' };
  }
}

// Export singleton instance
module.exports = new MultiBranchStockManager();
