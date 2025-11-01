/**
 * MOBPC All-In-One Platform
 * 
 * This script starts the complete MOBPC platform with all components:
 * - Admin Dashboard
 * - Chat Interface with Mistral AI
 * - Inventory Management System
 * - Instagram Integration
 * 
 * Simplified with a single command - no more multiple terminals or complex setup.
 */

const express = require('express');
const path = require('path');
const multer = require('multer');
const fs = require('fs');
const { exec } = require('child_process');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

// Banner display
console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   MOBPC COMPLETE PLATFORM                                  ║
║                                                            ║
║   Starting all systems...                                  ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
`);

// Check for Hugging Face API key
if (!process.env.HUGGINGFACE_API_KEY) {
  console.error('\n❌ ERROR: HUGGINGFACE_API_KEY not found in .env file');
  console.error('The AI chatbot requires a Hugging Face API key to function with GPT-OSS-20B.');
  console.error('Please add your Hugging Face API key to the .env file.');
  console.error('Example: HUGGINGFACE_API_KEY=your_api_key_here\n');
  process.exit(1);
}

// Import core modules
const { SmartStockManager } = require('./util/smartStockManager');
const ItemManager = require('./util/itemManager');
const getResponse = require('./api/mobpc/getResponse').default;
// OLD file-based branches router removed - now using Supabase routes below
// const branchesRouter = require('./api/branches');

// Global event emitter
const EventEmitter = require('events');
const globalEvents = new EventEmitter();

// Initialize express
const app = express();
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet({
  contentSecurityPolicy: false, // Disable for development
  crossOriginEmbedderPolicy: false
}));

// CORS for React app
app.use(cors());

// Rate limiting to prevent abuse
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply rate limiting to API routes only
app.use('/api/', limiter);

// Body parser middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configure multer for file uploads
const uploadDir = path.join(__dirname, 'data', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Ensure other directories exist
const dirs = [
  path.join(__dirname, 'data', 'memory'),
  path.join(__dirname, 'data', 'logs'),
  path.join(__dirname, 'data', 'knowledge')
];

dirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const storage = multer.diskStorage({
  destination: function(req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function(req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({
  storage: storage,
  fileFilter: function(req, file, cb) {
    const allowedMimeTypes = [
      'text/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
      'application/vnd.ms-excel.sheet.macroEnabled.12', // .xlsm
      'application/octet-stream' // Sometimes Excel files are sent as this
    ];
    
    const allowedExtensions = ['.csv', '.xls', '.xlsx', '.xlsm'];
    const fileExtension = path.extname(file.originalname).toLowerCase();
    
    if (allowedMimeTypes.includes(file.mimetype) || allowedExtensions.includes(fileExtension)) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV and Excel files (.csv, .xlsx, .xls) are allowed'));
    }
  }
});

// Initialize shared stock manager
const sharedStockManager = new SmartStockManager();
const itemManager = new ItemManager(sharedStockManager);

// Import stockHandler module
let stockHandler;
try {
  const stockHandlerModule = require('./api/mobpc/stockHandler');
  stockHandler = stockHandlerModule.default || stockHandlerModule;
  
  // Set the stock manager for the handler
  if (stockHandler.setStockManager) {
    stockHandler.setStockManager(sharedStockManager);
  }
} catch (error) {
  console.error('⚠️ Error loading stockHandler:', error);
  stockHandler = {
    processStockQuery: () => ({ isProductQuery: false, response: null })
  };
}



// API Routes
const apiRouter = express.Router();

// REFACTOR 2024: Agent settings management endpoints
apiRouter.get('/agent/settings', (req, res) => {
  try {
    const settings = JSON.parse(fs.readFileSync(path.join(__dirname, 'config', 'agent_settings.json'), 'utf8'));
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: 'Failed to load settings' });
  }
});

apiRouter.post('/agent/settings', (req, res) => {
  try {
    const settings = req.body;
    fs.writeFileSync(path.join(__dirname, 'config', 'agent_settings.json'), JSON.stringify(settings, null, 2));
    console.log('✅ Agent settings updated via dashboard');
    res.json({ success: true, message: 'Settings saved successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save settings' });
  }
});

apiRouter.post('/agent/test', async (req, res) => {
  try {
    const { message, language = 'en' } = req.body;
    const testUserId = 'dashboard-test-' + Date.now();
    
    // Create test messages
    const messages = [
      {
        role: 'system',
        content: 'You are Haitham from MOBPC. Respond naturally based on current settings.'
      },
      {
        role: 'user',
        content: message
      }
    ];
    
    // Get response using current settings
    const response = await getResponse({ messages, userId: testUserId });
    res.json({ response });
  } catch (error) {
    console.error('Test message error:', error);
    res.status(500).json({ error: 'Failed to process test message' });
  }
});

// OLD MULTI-BRANCH ENDPOINTS REMOVED - NOW USING SUPABASE (see lines 440-647)
// These old routes were conflicting with new Supabase-based branch management

apiRouter.get('/stock/branch/:id', (req, res) => {
  const multiBranchStock = require('./util/multiBranchStock');
  const branch = multiBranchStock.branches[req.params.id];
  
  if (!branch) {
    return res.status(404).json({ error: 'Branch not found' });
  }
  
  res.json({
    branchId: req.params.id,
    branchName: branch.name,
    products: branch.products || [],
    totalStock: branch.products ? 
      branch.products.reduce((sum, p) => sum + (p.stock || 0), 0) : 0
  });
});

apiRouter.post('/stock/branch/:id/upload', upload.single('file'), (req, res) => {
  const multiBranchStock = require('./util/multiBranchStock');
  
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  
  const result = multiBranchStock.uploadBranchStock(req.params.id, req.file.path);
  
  // Clean up temp file
  fs.unlinkSync(req.file.path);
  
  if (result.success) {
    res.json(result);
  } else {
    res.status(400).json(result);
  }
});

// Knowledge base endpoints
apiRouter.post('/knowledge/update', (req, res) => {
  try {
    const { knowledge_base } = req.body;
    
    // Load current settings
    const settingsPath = path.join(__dirname, 'config', 'agent_settings.json');
    const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
    
    // Update knowledge base field
    settings.knowledge_base = knowledge_base;
    
    // Save updated settings
    fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));
    
    console.log('✅ Knowledge base updated');
    res.json({ success: true });
  } catch (error) {
    console.error('Error updating knowledge base:', error);
    res.status(500).json({ error: 'Failed to update knowledge base' });
  }
});

// Agent Settings API
apiRouter.get('/settings', (req, res) => {
  try {
    const settingsPath = path.join(__dirname, 'agentSettings.json');
    const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: 'Failed to load agent settings' });
  }
});

apiRouter.post('/settings', (req, res) => {
  try {
    const settingsPath = path.join(__dirname, 'agentSettings.json');
    fs.writeFileSync(settingsPath, JSON.stringify(req.body, null, 2));
    res.json({ success: true, message: 'Settings updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update agent settings' });
  }
});

// Inventory API
apiRouter.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  
  try {
    const filePath = req.file.path;
    
    // Load the stock data from the uploaded file
    sharedStockManager.loadStock(filePath);
    
    // Emit an event that stock data has been updated
    globalEvents.emit('inventoryUpdated', {
      file: req.file.originalname,
      timestamp: new Date().toISOString()
    });
    
    return res.json({
      success: true,
      message: 'File processed successfully',
      stats: sharedStockManager.getStats()
    });
  } catch (error) {
    return res.status(500).json({
      error: 'Failed to process file',
      message: error.message
    });
  }
});

// Get all stock items
apiRouter.get('/stock', (req, res) => {
  const query = req.query.q || '';
  let items = [];
  
  if (query) {
    items = sharedStockManager.searchStock(query);
  } else {
    // Return all items, limited to 1000 for performance
    const allItems = sharedStockManager.searchStock('');
    items = allItems.slice(0, 1000);
  }
  
  return res.json({
    items,
    stats: sharedStockManager.getStats()
  });
});

// Get a specific stock item
apiRouter.get('/stock/:id', (req, res) => {
  const id = req.params.id;
  const item = sharedStockManager.checkStock(id);
  
  if (!item) {
    return res.status(404).json({ error: 'Item not found' });
  }
  
  return res.json(item);
});

// Secure endpoint for generating AI responses
apiRouter.post('/generate-response', async (req, res) => {
  try {
    const generateResponse = require('./api/secure/generateResponse');
    const handler = generateResponse.default || generateResponse.generateResponse;
    await handler(req, res);
  } catch (error) {
    console.error('Error in /api/generate-response:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Get conversation history
apiRouter.get('/conversation/:threadId', async (req, res) => {
  try {
    const supabaseConversationMemory = require('./util/supabaseConversationMemory');
    const conversation = await supabaseConversationMemory.getConversation(req.params.threadId);
    
    if (!conversation) {
      return res.status(404).json({ success: false, error: 'Conversation not found' });
    }
    
    res.json({ success: true, conversation });
  } catch (error) {
    console.error('Error fetching conversation:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch conversation' });
  }
});

// Get message logs
apiRouter.get('/logs', async (req, res) => {
  try {
    const messageLogger = require('./util/messageLogger');
    const limit = parseInt(req.query.limit) || 100;
    const logs = await messageLogger.getRecentLogs(limit);
    res.json({ success: true, logs });
  } catch (error) {
    console.error('Error fetching logs:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch logs' });
  }
});

// Get thread-specific logs
apiRouter.get('/logs/:threadId', async (req, res) => {
  try {
    const messageLogger = require('./util/messageLogger');
    const limit = parseInt(req.query.limit) || 50;
    const logs = await messageLogger.getThreadLogs(req.params.threadId, limit);
    res.json({ success: true, logs });
  } catch (error) {
    console.error('Error fetching thread logs:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch thread logs' });
  }
});

// Mark conversation for human takeover
apiRouter.post('/conversation/:threadId/needs-human', async (req, res) => {
  try {
    const supabaseConversationMemory = require('./util/supabaseConversationMemory');
    await supabaseConversationMemory.markNeedsHuman(req.params.threadId);
    res.json({ success: true, message: 'Conversation marked for human assistance' });
  } catch (error) {
    console.error('Error marking conversation:', error);
    res.status(500).json({ success: false, error: 'Failed to mark conversation' });
  }
});

// ============================================================================
// BRANCH MANAGEMENT API ENDPOINTS
// ============================================================================

// Get all branches
apiRouter.get('/branches/list', async (req, res) => {
  console.log('✅ /api/branches/list endpoint hit!');
  try {
    const branchManager = require('./util/branchManager');
    console.log('Branch Manager loaded:', typeof branchManager);
    const branches = await branchManager.getAllBranches();
    console.log(`Found ${branches.length} branches`);
    res.json({ success: true, branches });
  } catch (error) {
    console.error('Error fetching branches:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ success: false, error: 'Failed to fetch branches: ' + error.message });
  }
});

// Get specific branch
apiRouter.get('/branches/:branchId', async (req, res) => {
  try {
    const branchManager = require('./util/branchManager');
    const branch = await branchManager.getBranch(req.params.branchId);
    
    if (!branch) {
      return res.status(404).json({ success: false, error: 'Branch not found' });
    }
    
    res.json({ success: true, branch });
  } catch (error) {
    console.error('Error fetching branch:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch branch' });
  }
});

// Create new branch
apiRouter.post('/branches/create', async (req, res) => {
  try {
    const branchManager = require('./util/branchManager');
    const { name, location, description, manager_name, contact_number } = req.body;
    
    if (!name || !location) {
      return res.status(400).json({ success: false, error: 'Name and location are required' });
    }
    
    const branch = await branchManager.createBranch({
      name,
      location,
      description,
      manager_name,
      contact_number
    });
    
    if (!branch) {
      return res.status(500).json({ success: false, error: 'Failed to create branch' });
    }
    
    res.json({ success: true, branch, message: 'Branch created successfully' });
  } catch (error) {
    console.error('Error creating branch:', error);
    res.status(500).json({ success: false, error: 'Failed to create branch' });
  }
});

// Update branch
apiRouter.put('/branches/:branchId', async (req, res) => {
  try {
    const branchManager = require('./util/branchManager');
    const updates = req.body;
    
    const success = await branchManager.updateBranch(req.params.branchId, updates);
    
    if (!success) {
      return res.status(500).json({ success: false, error: 'Failed to update branch' });
    }
    
    res.json({ success: true, message: 'Branch updated successfully' });
  } catch (error) {
    console.error('Error updating branch:', error);
    res.status(500).json({ success: false, error: 'Failed to update branch' });
  }
});

// Delete branch
apiRouter.delete('/branches/:branchId', async (req, res) => {
  try {
    const branchManager = require('./util/branchManager');
    const success = await branchManager.deleteBranch(req.params.branchId);
    
    if (!success) {
      return res.status(500).json({ success: false, error: 'Failed to delete branch' });
    }
    
    res.json({ success: true, message: 'Branch deleted successfully' });
  } catch (error) {
    console.error('Error deleting branch:', error);
    res.status(500).json({ success: false, error: 'Failed to delete branch' });
  }
});

// Search products across branches
apiRouter.get('/branches/search-product', async (req, res) => {
  try {
    const branchManager = require('./util/branchManager');
    const { query, branch } = req.query;
    
    if (!query) {
      return res.status(400).json({ success: false, error: 'Search query is required' });
    }
    
    const availability = await branchManager.searchProduct(query, branch);
    
    if (!availability) {
      return res.json({ success: true, found: false, message: 'Product not found in any branch' });
    }
    
    res.json({ success: true, found: true, availability });
  } catch (error) {
    console.error('Error searching product:', error);
    res.status(500).json({ success: false, error: 'Failed to search product' });
  }
});

// Get branch stock
apiRouter.get('/branches/:branchId/stock', async (req, res) => {
  try {
    const branchManager = require('./util/branchManager');
    const limit = parseInt(req.query.limit) || 100;
    const stock = await branchManager.getBranchStock(req.params.branchId, limit);
    res.json({ success: true, stock });
  } catch (error) {
    console.error('Error fetching branch stock:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch branch stock' });
  }
});

// Add/Update stock item for branch
apiRouter.post('/branches/:branchId/stock', async (req, res) => {
  try {
    const branchManager = require('./util/branchManager');
    const stockData = req.body;
    
    const success = await branchManager.upsertBranchStock(req.params.branchId, stockData);
    
    if (!success) {
      return res.status(500).json({ success: false, error: 'Failed to add stock item' });
    }
    
    res.json({ success: true, message: 'Stock item added successfully' });
  } catch (error) {
    console.error('Error adding stock item:', error);
    res.status(500).json({ success: false, error: 'Failed to add stock item' });
  }
});

// Bulk upload stock for branch (CSV/Excel)
apiRouter.post('/branches/:branchId/bulk-upload', upload.single('file'), async (req, res) => {
  try {
    const branchManager = require('./util/branchManager');
    const XLSX = require('xlsx');
    
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No file uploaded' });
    }
    
    console.log('📁 Reading file:', req.file.originalname);
    
    // Read file
    const workbook = XLSX.readFile(req.file.path);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);
    
    console.log(`📊 Parsed ${data.length} rows from Excel`);
    if (data.length > 0) {
      console.log('🔍 First row columns:', Object.keys(data[0]));
      console.log('📝 First row sample:', data[0]);
    }
    
    // Helper function to find column value (case-insensitive, multiple names)
    const findColumn = (row, ...names) => {
      for (const name of names) {
        // Try exact match
        if (row[name] !== undefined) return row[name];
        
        // Try case-insensitive match
        const lowerName = name.toLowerCase();
        for (const key of Object.keys(row)) {
          if (key.toLowerCase() === lowerName) {
            return row[key];
          }
        }
      }
      return undefined;
    };
    
    // Parse products with flexible column detection
    const products = data.map((row, index) => {
      const product = {
        product_name: findColumn(row, 'Product Name', 'product_name', 'name', 'اسم المنتج', 'المنتج'),
        category: findColumn(row, 'Category', 'category', 'الفئة', 'التصنيف'),
        stock_quantity: parseInt(findColumn(row, 'Stock', 'stock_quantity', 'quantity', 'Quantity', 'الكمية', 'المخزون')) || 0,
        price: parseFloat(findColumn(row, 'Price', 'price', 'السعر')) || 0,
        sku: findColumn(row, 'SKU', 'sku', 'Code', 'code', 'الكود'),
        description: findColumn(row, 'Description', 'description', 'الوصف')
      };
      
      console.log(`Row ${index + 1}:`, product);
      return product;
    }).filter(p => {
      const isValid = p.product_name && p.product_name.trim().length > 0 && p.price > 0;
      if (!isValid) {
        console.log(`⚠️ Skipped invalid row: ${p.product_name || 'unnamed'} (price: ${p.price})`);
      }
      return isValid;
    });
    
    console.log(`✅ Valid products to upload: ${products.length}`);
    
    if (products.length === 0) {
      // Clean up file
      const fs = require('fs');
      fs.unlinkSync(req.file.path);
      
      return res.json({
        success: false,
        error: 'No valid products found in file. Make sure your file has columns: Product Name (or name), Price (required), Stock (required)',
        hint: 'Column names are case-insensitive. Supported: Product Name/name, Price/price, Stock/quantity, Category, SKU, Description',
        stats: { success: 0, failed: 0, totalRows: data.length }
      });
    }
    
    // Bulk upload
    const result = await branchManager.bulkUploadStock(req.params.branchId, products);
    
    // Clean up uploaded file
    const fs = require('fs');
    fs.unlinkSync(req.file.path);
    
    console.log(`📦 Upload result: ${result.success} success, ${result.failed} failed`);
    
    res.json({ 
      success: true, 
      message: `Upload complete: ${result.success} items added, ${result.failed} failed`,
      stats: result
    });
  } catch (error) {
    console.error('❌ Error bulk uploading stock:', error);
    res.status(500).json({ success: false, error: 'Failed to upload stock data: ' + error.message });
  }
});

// Delete stock item
apiRouter.delete('/branches/stock/:stockId', async (req, res) => {
  try {
    const branchManager = require('./util/branchManager');
    const success = await branchManager.deleteStockItem(req.params.stockId);
    
    if (!success) {
      return res.status(500).json({ success: false, error: 'Failed to delete stock item' });
    }
    
    res.json({ success: true, message: 'Stock item deleted successfully' });
  } catch (error) {
    console.error('Error deleting stock item:', error);
    res.status(500).json({ success: false, error: 'Failed to delete stock item' });
  }
});

// Update a stock item
apiRouter.put('/stock/:id', (req, res) => {
  const id = req.params.id;
  const updates = req.body;
  
  if (!updates) {
    return res.status(400).json({ error: 'No update data provided' });
  }
  
  const success = itemManager.updateItem(id, updates);
  
  if (!success) {
    return res.status(404).json({ error: 'Failed to update item' });
  }
  
  return res.json({
    success: true,
    message: 'Item updated successfully',
    item: sharedStockManager.checkStock(id)
  });
});

// Delete a stock item
apiRouter.delete('/stock/:id', (req, res) => {
  const id = req.params.id;
  const success = itemManager.deleteItem(id);
  
  if (!success) {
    return res.status(404).json({ error: 'Failed to delete item' });
  }
  
  return res.json({
    success: true,
    message: 'Item deleted successfully',
    stats: sharedStockManager.getStats()
  });
});

// Add a new stock item
apiRouter.post('/stock', (req, res) => {
  const item = req.body;
  
  if (!item || !item.id || !item.name) {
    return res.status(400).json({ error: 'Invalid item data provided' });
  }
  
  const success = itemManager.addItem(item);
  
  if (!success) {
    return res.status(500).json({ error: 'Failed to add item' });
  }
  
  return res.json({
    success: true,
    message: 'Item added successfully',
    item: sharedStockManager.checkStock(item.id),
    stats: sharedStockManager.getStats()
  });
});

// Chat API with Harmony integration
apiRouter.post('/chat/query', async (req, res) => {
  const { message, language = 'en', history = [], userId = 'default-user' } = req.body;
  
  console.log(`📨 Received chat message from ${userId}: "${message}" (${language})`);
  
  if (!message) {
    return res.status(400).json({ error: 'No message provided' });
  }
  
  try {
    // First check if it's a product query
    console.log('🔍 Checking if it\'s a product query...');
    const stockResult = stockHandler.processStockQuery(message, language);
    console.log('📊 Stock query result:', stockResult);

    // If it's a product query, return the result from stock handler
    if (stockResult.isProductQuery) {
      console.log('✅ Returning stock-related response');
      
      // REFACTOR 2024: Removed userMemory reference - handled in getResponse.js
      
      return res.json({
        response: stockResult.response,
        isProductQuery: true,
        products: stockResult.products || []
      });
    }

    // If it's not a product query, use Harmony
    console.log('🤖 Using Harmony for general conversation...');
    
    // Load knowledge base for context
    const knowledge = loadKnowledgeBase();
    let knowledgeContext = '';
    
    if (knowledge.items && knowledge.items.length > 0) {
      // Find relevant knowledge items based on message content
      const relevantItems = knowledge.items.filter(item => {
        const searchText = message.toLowerCase();
        return item.title.toLowerCase().includes(searchText) ||
               item.content.toLowerCase().includes(searchText) ||
               item.tags.some(tag => searchText.includes(tag.toLowerCase()));
      });
      
      if (relevantItems.length > 0) {
        knowledgeContext = '\n\nRelevant company information:\n' + 
          relevantItems.map(item => `- ${item.title}: ${item.content}`).join('\n');
      } else {
        // Include general company info
        knowledgeContext = '\n\nCompany information:\n' + 
          knowledge.items.slice(0, 3).map(item => `- ${item.title}: ${item.content}`).join('\n');
      }
    }
    
    // Get current inventory summary for context
    const stats = sharedStockManager.getStats();
    const inventoryContext = `\n\nCurrent inventory: ${stats.totalProducts} products available, ${stats.totalItems} total items in stock.`;
    
    // Create enhanced system prompt
    const systemPrompt = language === 'ar'
      ? `أنت هيثم، موظف خدمة عملاء في شركة MOBPC المتخصصة في أجهزة الكمبيوتر والألعاب في عُمان. تعرف كل شيء عن منتجات الشركة وتقدم المساعدة للعملاء.

${knowledgeContext}${inventoryContext}`
      : `You're Haitham, a customer service employee at MOBPC, a computer and gaming company in Oman. You know everything about the company's products and provide assistance to customers.

${knowledgeContext}${inventoryContext}`;
    
    // Create messages array with proper structure for Mistral
    const messages = [
      { 
        role: 'system', 
        content: systemPrompt
      }
    ];
    
    // Add conversation history if provided, but ensure proper order
    if (history.length > 0) {
      // Filter out system messages from history and ensure alternating user/assistant pattern
      const conversationHistory = history.filter(msg => msg.role !== 'system');
      
      // Add history messages, but ensure we don't end with assistant message
      for (let i = 0; i < conversationHistory.length; i++) {
        const msg = conversationHistory[i];
        // Only add if it maintains proper alternating pattern
        if (msg.role === 'user' || (msg.role === 'assistant' && i < conversationHistory.length - 1)) {
          messages.push(msg);
        }
      }
    }
    
    // Always end with the current user message
    messages.push({ role: 'user', content: message });

    // Get response from Mistral
    console.log('🚀 Sending request to Harmony via Hugging Face...');
    const aiResponse = await getResponse({ messages, userId });
    console.log('✅ Received Harmony response:', aiResponse.substring(0, 100) + '...');
    
    return res.json({
      response: aiResponse,
      isProductQuery: false,
      products: []
    });
  } catch (error) {
    console.error('❌ Error processing chat query:', error);
    return res.status(500).json({ 
      error: 'Failed to process query',
      message: error.message
    });
  }
});

// Knowledge Base API
const knowledgeFile = path.join(__dirname, 'data', 'knowledge', 'knowledge.json');

// Load knowledge base
function loadKnowledgeBase() {
  try {
    if (fs.existsSync(knowledgeFile)) {
      return JSON.parse(fs.readFileSync(knowledgeFile, 'utf8'));
    }
  } catch (error) {
    console.error('Error loading knowledge base:', error);
  }
  return { items: [] };
}

// Save knowledge base
function saveKnowledgeBase(data) {
  try {
    fs.writeFileSync(knowledgeFile, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    console.error('Error saving knowledge base:', error);
    return false;
  }
}

// Get all knowledge items
apiRouter.get('/knowledge', (req, res) => {
  try {
    const knowledge = loadKnowledgeBase();
    res.json(knowledge);
  } catch (error) {
    console.error('Error getting knowledge:', error);
    res.status(500).json({ error: 'Failed to load knowledge base' });
  }
});

// Add new knowledge item
apiRouter.post('/knowledge', (req, res) => {
  try {
    const { title, content, category, tags } = req.body;
    
    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required' });
    }
    
    const knowledge = loadKnowledgeBase();
    const newItem = {
      id: Date.now().toString(),
      title,
      content,
      category: category || 'General',
      tags: tags || [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    knowledge.items.push(newItem);
    
    if (saveKnowledgeBase(knowledge)) {
      res.json({ success: true, item: newItem });
    } else {
      res.status(500).json({ error: 'Failed to save knowledge item' });
    }
  } catch (error) {
    console.error('Error adding knowledge:', error);
    res.status(500).json({ error: 'Failed to add knowledge item' });
  }
});

// Update knowledge item
apiRouter.put('/knowledge/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { title, content, category, tags } = req.body;
    
    const knowledge = loadKnowledgeBase();
    const itemIndex = knowledge.items.findIndex(item => item.id === id);
    
    if (itemIndex === -1) {
      return res.status(404).json({ error: 'Knowledge item not found' });
    }
    
    knowledge.items[itemIndex] = {
      ...knowledge.items[itemIndex],
      title: title || knowledge.items[itemIndex].title,
      content: content || knowledge.items[itemIndex].content,
      category: category || knowledge.items[itemIndex].category,
      tags: tags || knowledge.items[itemIndex].tags,
      updatedAt: new Date().toISOString()
    };
    
    if (saveKnowledgeBase(knowledge)) {
      res.json({ success: true, item: knowledge.items[itemIndex] });
    } else {
      res.status(500).json({ error: 'Failed to update knowledge item' });
    }
  } catch (error) {
    console.error('Error updating knowledge:', error);
    res.status(500).json({ error: 'Failed to update knowledge item' });
  }
});

// Delete knowledge item
apiRouter.delete('/knowledge/:id', (req, res) => {
  try {
    const { id } = req.params;
    const knowledge = loadKnowledgeBase();
    const itemIndex = knowledge.items.findIndex(item => item.id === id);
    
    if (itemIndex === -1) {
      return res.status(404).json({ error: 'Knowledge item not found' });
    }
    
    knowledge.items.splice(itemIndex, 1);
    
    if (saveKnowledgeBase(knowledge)) {
      res.json({ success: true });
    } else {
      res.status(500).json({ error: 'Failed to delete knowledge item' });
    }
  } catch (error) {
    console.error('Error deleting knowledge:', error);
    res.status(500).json({ error: 'Failed to delete knowledge item' });
  }
});

// Conversation History API
apiRouter.get('/conversations', (req, res) => {
  try {
    const logsDir = path.join(__dirname, 'data', 'logs');
    
    if (!fs.existsSync(logsDir)) {
      return res.json({ conversations: [] });
    }
    
    const logFiles = fs.readdirSync(logsDir)
      .filter(file => file.endsWith('.json'))
      .map(file => {
        const filePath = path.join(logsDir, file);
        try {
          const content = JSON.parse(fs.readFileSync(filePath, 'utf8'));
          return {
            id: file.replace('.json', ''),
            ...content,
            lastMessage: content.messages ? content.messages[content.messages.length - 1] : null
          };
        } catch (error) {
          return null;
        }
      })
      .filter(conversation => conversation !== null)
      .sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
    
    res.json({ conversations: logFiles });
  } catch (error) {
    console.error('Error loading conversations:', error);
    res.status(500).json({ error: 'Failed to load conversations' });
  }
});

// Instagram Integration API
apiRouter.post('/instagram/credentials', (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }
    
    // Save credentials to .env file
    const envPath = path.join(__dirname, '.env');
    let envContent = '';
    
    // Read existing .env if it exists
    if (fs.existsSync(envPath)) {
      envContent = fs.readFileSync(envPath, 'utf8');
      
      // Replace existing credentials if they exist
      envContent = envContent.replace(/^IG_USERNAME=.*/m, `IG_USERNAME=${username}`);
      envContent = envContent.replace(/^IG_PASSWORD=.*/m, `IG_PASSWORD=${password}`);
      
      // Add credentials if they don't exist
      if (!envContent.includes('IG_USERNAME=')) {
        envContent += `\nIG_USERNAME=${username}`;
      }
      if (!envContent.includes('IG_PASSWORD=')) {
        envContent += `\nIG_PASSWORD=${password}`;
      }
    } else {
      envContent = `IG_USERNAME=${username}\nIG_PASSWORD=${password}\n`;
    }
    
    fs.writeFileSync(envPath, envContent);
    
    res.json({ success: true, message: 'Instagram credentials updated' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update Instagram credentials' });
  }
});

apiRouter.get('/instagram/status', (req, res) => {
  // In a real implementation, this would check the actual connection status
  res.json({
    connected: true,
    lastLogin: new Date().toISOString(),
    activeConversations: 3,
    model: 'openai/gpt-oss-20b'
  });
});

// Knowledge Base API
apiRouter.get('/knowledge', (req, res) => {
  try {
    const knowledgeDir = path.join(__dirname, 'data', 'knowledge');
    
    if (!fs.existsSync(knowledgeDir)) {
      fs.mkdirSync(knowledgeDir, { recursive: true });
    }
    
    const files = fs.readdirSync(knowledgeDir)
      .filter(file => file.endsWith('.json') || file.endsWith('.md'))
      .map(file => {
        const filePath = path.join(knowledgeDir, file);
        const stats = fs.statSync(filePath);
        return {
          name: file,
          size: stats.size,
          lastModified: stats.mtime
        };
      });
    
    res.json({ files });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load knowledge base files' });
  }
});

// Status endpoint
apiRouter.get('/status', (req, res) => {
  const stockStats = sharedStockManager.getStats();
  
  return res.json({
    status: 'ok',
    stockStats,
    serverUptime: process.uptime(),
    timestamp: new Date().toISOString(),
    aiModel: 'openai/gpt-oss-20b',
    dashboardIntegrated: true
  });
});

// OLD FILE-BASED BRANCH ROUTER DISABLED
// Now using Supabase-based branch management endpoints defined above (lines 440-647)
// apiRouter.use('/branches', branchesRouter);

console.log('🔧 Branch routes mounted directly on apiRouter');
console.log('📍 Available routes: /api/branches/list, /api/branches/:id, etc.');

// Mount API router
app.use('/api', apiRouter);

// Function to build React app if needed
async function buildReactApp() {
  const buildDir = path.join(__dirname, 'admin-dashboard', 'build');
  
  // Check if build directory exists or is empty
  if (!fs.existsSync(buildDir) || 
      fs.readdirSync(buildDir).length === 0) {
    console.log('\n📦 Building React admin dashboard...');
    console.log('This may take a minute or two. Please wait...');
    
    return new Promise((resolve, reject) => {
      const buildProcess = exec('cd admin-dashboard && npm run build', (error, stdout, stderr) => {
        if (error) {
          console.error(`\n❌ Error building dashboard: ${error}`);
          console.log('Continuing with server only...');
          resolve();
          return;
        }
        console.log('\n✅ Admin dashboard built successfully!');
        resolve();
      });
      
      buildProcess.stdout.on('data', (data) => {
        console.log(`${data.trim()}`);
      });
    });
  } else {
    console.log('✅ Admin dashboard already built');
    return Promise.resolve();
  }
}

// Start Instagram integration if credentials exist
function startInstagramIntegration() {
  if (process.env.IG_USERNAME && process.env.IG_PASSWORD) {
    console.log('\n🔄 Starting Instagram integration...');
    try {
      const connect = require('./api/instagram/connect');
      connect();
      console.log('✅ Instagram integration started');
    } catch (error) {
      console.error(`❌ Instagram integration error: ${error.message}`);
      console.log('⚠️ Instagram integration disabled - continuing with other services');
    }
  } else {
    console.log('\n⚠️ Instagram integration disabled: Missing credentials');
    console.log('   Add IG_USERNAME and IG_PASSWORD to .env file to enable');
  }
}

// Main startup function
async function startPlatform() {
  // Build React app if needed
  await buildReactApp();
  
  // Serve static files from current directory
  app.use(express.static(__dirname));

  // Main route - serve dashboard
  app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'dashboard.html'));
  });

  // Dashboard route
  app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'dashboard.html'));
  });
  
  // Start the server
  app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   MOBPC PLATFORM READY!                                    ║
║                                                            ║
║   🌐 Dashboard: http://localhost:${PORT}                     ║
║   🔌 API:       http://localhost:${PORT}/api                 ║
║                                                            ║
║   🤖 GPT-OSS-20B Model: Active                              ║
║   📦 Stock Management: Active                              ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
    `);
    
    // REFACTOR 2024: Load multi-branch stock data
    try {
      const multiBranchStock = require('./util/multiBranchStock');
      console.log('✅ Loaded multi-branch stock data');
    } catch (error) {
      console.log('⚠️ Stock system initialization:', error.message);
    }
    
    // Start Instagram integration
    startInstagramIntegration();
  });
}

// Start the platform
startPlatform().catch(error => {
  console.error('❌ Error during platform startup:', error);
});
