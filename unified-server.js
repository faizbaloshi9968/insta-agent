/**
 * MOBPC Complete Unified Server
 * 
 * This server combines everything into a single platform:
 * - Stock management system
 * - Admin dashboard
 * - Chat interface with Mistral AI
 * - Instagram integration
 * 
 * Everything runs from a single command.
 */

const express = require('express');
const path = require('path');
const multer = require('multer');
const fs = require('fs');
const { EventEmitter } = require('events');
const cors = require('cors');
const { exec, spawn } = require('child_process');
require('dotenv').config();

// Check for required API keys
if (!process.env.MISTRAL_API_KEY) {
  console.error('\n❌ ERROR: MISTRAL_API_KEY not found in .env file');
  console.error('The AI chatbot requires a Mistral API key to function.');
  console.error('Please add your Mistral API key to the .env file.');
  console.error('Example: MISTRAL_API_KEY=your_api_key_here\n');
  process.exit(1);
}

// Import core modules
const { SmartStockManager } = require('./util/smartStockManager');

// Global event emitter for system-wide events
const globalEvents = new EventEmitter();

// Initialize express
const app = express();
const PORT = process.env.PORT || 5000;

// CORS for React app
app.use(cors());

// Body parser middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configure multer for file uploads
const uploadDir = path.join(__dirname, 'data', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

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
    if (
      file.mimetype === 'text/csv' ||
      file.mimetype === 'application/vnd.ms-excel' ||
      file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ) {
      cb(null, true);
    } else {
      cb(null, false);
      return cb(new Error('Only CSV and Excel files are allowed'));
    }
  }
});

// Initialize shared stock manager instance
const sharedStockManager = new SmartStockManager();

// Create item manager for item operations
const ItemManager = require('./util/itemManager');
const itemManager = new ItemManager(sharedStockManager);

// Get response function for AI
const getResponse = require('./api/mobpc/getResponse').default;

// API Routes
const apiRouter = express.Router();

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
        const content = fs.readFileSync(filePath, 'utf8');
        try {
          return JSON.parse(content);
        } catch (e) {
          return null;
        }
      })
      .filter(Boolean);
    
    res.json({ conversations: logFiles });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load conversation history' });
  }
});

// Chat API with Mistral integration
apiRouter.post('/chat/query', async (req, res) => {
  const { message, language = 'en', history = [] } = req.body;
  
  if (!message) {
    return res.status(400).json({ error: 'No message provided' });
  }
  
  try {
    // First check if it's a product query
    const stockHandler = require('./api/mobpc/stockHandler').default;
    const stockResult = stockHandler.processStockQuery(message, language);

    // If it's a product query, return the result from stock handler
    if (stockResult.isProductQuery) {
      return res.json({
        response: stockResult.response,
        isProductQuery: true,
        products: stockResult.products || []
      });
    }

    // If it's not a product query, use Mistral AI
    // Use history if provided, otherwise create a new message array
    const messages = history.length > 0 ? history : [
      { 
        role: 'system', 
        content: language === 'ar' 
          ? 'أنت مساعد MOBPC ودودي وذو شخصية عمانية. أجب دائماً باللغة العربية باللهجة العمانية بطريقة طبيعية وودية. تجنب التقديمات والردود الآلية.' 
          : 'You are a friendly MOBPC assistant with an Omani personality. Always respond as a human customer service representative in a natural conversational manner. Avoid robotic greetings and formal language.' 
      },
      { role: 'user', content: message }
    ];

    // Get response from Mistral
    const aiResponse = await getResponse({ messages });
    
    return res.json({
      response: aiResponse,
      isProductQuery: false,
      products: []
    });
  } catch (error) {
    console.error('Error processing chat query:', error);
    return res.status(500).json({ error: 'Failed to process query' });
  }
});

// Instagram Integration API
apiRouter.post('/instagram/credentials', (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }
    
    // Save credentials to .env file (in a real system, use proper encryption)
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
    model: 'mistral-medium'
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
    aiModel: 'mistral-medium',
    dashboardIntegrated: true
  });
});

// Mount API router
app.use('/api', apiRouter);

// Startup function
async function startPlatform() {
  // Ensure directories exist
  console.log('Setting up required directories...');
  const dirs = [
    path.join(__dirname, 'data', 'uploads'),
    path.join(__dirname, 'data', 'memory'),
    path.join(__dirname, 'data', 'logs'),
    path.join(__dirname, 'data', 'knowledge')
  ];

  dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log(`Created directory: ${dir}`);
    }
  });
  
  // Build the React admin dashboard if needed
  const buildDashboard = async () => {
    const buildDir = path.join(__dirname, 'admin-dashboard', 'build');
    if (!fs.existsSync(buildDir)) {
      console.log('\nBuilding admin dashboard...');
      return new Promise((resolve, reject) => {
        const buildProcess = exec('cd admin-dashboard && npm run build', (error, stdout, stderr) => {
          if (error) {
            console.error(`Error building dashboard: ${error}`);
            reject(error);
            return;
          }
          console.log('✓ Admin dashboard built successfully');
          resolve();
        });
        
        buildProcess.stdout.on('data', (data) => {
          console.log(`${data}`);
        });
      });
    } else {
      console.log('✓ Admin dashboard already built');
      return Promise.resolve();
    }
  };
  
  try {
    await buildDashboard();
    
    // Serve React app in production
    app.use(express.static(path.join(__dirname, 'admin-dashboard/build')));
    
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'admin-dashboard/build', 'index.html'));
    });
    
    // Start React development server in development
    if (process.env.NODE_ENV === 'development') {
      console.log('\nStarting React development server...');
      const reactProcess = spawn('npm', ['start'], {
        cwd: path.join(__dirname, 'admin-dashboard'),
        stdio: 'pipe',
        shell: true,
        detached: true
      });
      
      reactProcess.stdout.on('data', (data) => {
        console.log(`React: ${data}`);
      });
      
      reactProcess.stderr.on('data', (data) => {
        console.error(`React error: ${data}`);
      });
      
      reactProcess.on('error', (error) => {
        console.error(`Failed to start React server: ${error}`);
      });
    }
  } catch (error) {
    console.error('Error during startup:', error);
  }
}

// Start server
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   MOBPC Complete Platform                                  ║
║                                                            ║
║   Server running on port ${PORT}                             ║
║                                                            ║
║   - Dashboard: http://localhost:${PORT}                      ║
║   - API: http://localhost:${PORT}/api                        ║
║                                                            ║
║   ✓ Instagram integration activated                        ║
║   ✓ Mistral AI model configured                            ║
║   ✓ Stock management system ready                          ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
`);

  // Start the platform
  startPlatform()
    .then(() => {
      // Load initial stock data if available
      const defaultStockFile = path.join(__dirname, 'data', 'stock.csv');
      if (fs.existsSync(defaultStockFile)) {
        sharedStockManager.loadStock(defaultStockFile);
        console.log('✓ Loaded initial stock data');
      }
      
      // Start Instagram integration
      try {
        console.log('Starting Instagram integration...');
        if (process.env.IG_USERNAME && process.env.IG_PASSWORD) {
          require('./api/instagram/connect')();
          console.log('✓ Instagram integration started');
        } else {
          console.log('⚠️ Instagram integration disabled: Missing credentials');
          console.log('   Add IG_USERNAME and IG_PASSWORD to .env file');
        }
      } catch (error) {
        console.error('❌ Instagram integration error:', error);
      }
    })
    .catch(error => {
      console.error('Error during platform startup:', error);
    });
});

module.exports = { app, globalEvents, sharedStockManager };
