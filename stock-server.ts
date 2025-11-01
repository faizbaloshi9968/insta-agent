/**
 * Stock Management Server
 * 
 * Serves the stock dashboard and handles file uploads
 */

import express from 'express';
import path from 'path';
import multer from 'multer';
import { SmartStockManager } from './util/smartStockManager';

// Initialize express
const app = express();
const port = process.env.PORT || 3000;

// Initialize stock manager
const stockManager = new SmartStockManager();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function(req, file, cb) {
    cb(null, path.join(__dirname, 'data', 'uploads'));
  },
  filename: function(req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  fileFilter: function(req, file, cb) {
    // Accept only CSV and Excel files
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

// Serve static files
app.use(express.static(__dirname));

// API endpoints
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'stock-dashboard.html'));
});

app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  
  try {
    const filePath = req.file.path;
    stockManager.loadStock(filePath);
    
    return res.json({
      success: true,
      message: 'File processed successfully',
      stats: stockManager.getStats()
    });
  } catch (error) {
    return res.status(500).json({
      error: 'Failed to process file',
      message: error.message
    });
  }
});

app.get('/api/stock', (req, res) => {
  const query = req.query.q as string || '';
  let items = [];
  
  if (query) {
    items = stockManager.searchStock(query);
  } else {
    // Return all items, limited to 1000 for performance
    const allItems = stockManager.searchStock('');
    items = allItems.slice(0, 1000);
  }
  
  return res.json({
    items,
    stats: stockManager.getStats()
  });
});

app.get('/api/stock/:id', (req, res) => {
  const id = req.params.id;
  const item = stockManager.checkStock(id);
  
  if (!item) {
    return res.status(404).json({ error: 'Item not found' });
  }
  
  return res.json(item);
});

// Start server
app.listen(port, () => {
  console.log(`Stock Management Server running at http://localhost:${port}`);
});
