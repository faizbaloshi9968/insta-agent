/**
 * MOBPC Ultimate Management System Server
 * 
 * This server integrates all components of the system:
 * - Instagram chatbot integration
 * - Inventory management
 * - Agent settings management
 * - Conversation history
 * - Knowledge base management
 */

const express = require('express');
const path = require('path');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const { EventEmitter } = require('events');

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
apiRouter.post('/inventory/upload', upload.single('file'), (req, res) => {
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

apiRouter.get('/inventory', (req, res) => {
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

// Instagram Integration API
apiRouter.post('/instagram/credentials', (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }
    
    // Save credentials to .env file (in a real system, use proper encryption)
    const envPath = path.join(__dirname, '.env');
    const envContent = `INSTAGRAM_USERNAME=${username}\nINSTAGRAM_PASSWORD=${password}\n`;
    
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
    activeConversations: 3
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

// Mount API router
app.use('/api', apiRouter);

// Serve React app in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'admin-dashboard/build')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'admin-dashboard/build', 'index.html'));
  });
}

// Start server
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   MOBPC Ultimate Management System                         ║
║                                                            ║
║   Server running on port ${PORT}                             ║
║                                                            ║
║   - API: http://localhost:${PORT}/api                        ║
║   - Dashboard: http://localhost:${PORT}                      ║
║                                                            ║
║   Instagram chatbot, inventory management, and settings    ║
║   are now integrated into a single powerful system.        ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
`);

  // Load initial stock data if available
  const defaultStockFile = path.join(__dirname, 'data', 'stock.csv');
  if (fs.existsSync(defaultStockFile)) {
    sharedStockManager.loadStock(defaultStockFile);
    console.log('Loaded initial stock data from:', defaultStockFile);
  }
});

module.exports = { app, globalEvents, sharedStockManager };
