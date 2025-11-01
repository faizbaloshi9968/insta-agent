import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { getResponse } from './api/mobpc/getResponse';
import CustomerMemory from './util/customerMemory';
import StockManager from './util/stockManager';
import * as fs from 'fs';
import responseQualityEnhancer from './responseQualityEnhancer';

// Load environment variables
dotenv.config();

// Load configurations
const arConfig = JSON.parse(fs.readFileSync(path.join(__dirname, 'config/mobpc_config_ar.json'), 'utf8'));
const arPersona = fs.readFileSync(path.join(__dirname, 'config/mobpc_persona_ar.txt'), 'utf8');
const arKnowledge = JSON.parse(fs.readFileSync(path.join(__dirname, 'config/mobpc_knowledge_ar.json'), 'utf8'));

// Initialize managers
const customerMemory = new CustomerMemory();
const stockManager = new StockManager();

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.static('.'));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Serve the chat UI
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'chat-ui.html'));
});

// We don't need this function anymore as it's moved to getResponse.ts

// Chat endpoint
app.post('/chat', async (req, res) => {
  try {
    const { messages, customerId } = req.body;
    
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Invalid messages format' });
    }

    const lastMessage = messages[messages.length - 1]?.content || '';
    console.log('📨 Received chat message:', lastMessage);
    
    // Process the user message with Response Quality Enhancement System
    if (customerId) {
      responseQualityEnhancer.processUserMessage(customerId, lastMessage);
    }
    
    // Check if it's a stock inquiry
    const stockKeywords = ['stock', 'available', 'موجود', 'متوفر', 'price', 'سعر', 'rtx', 'gpu', 'laptop'];
    const isStockInquiry = stockKeywords.some(keyword => lastMessage.toLowerCase().includes(keyword));
    
    if (isStockInquiry) {
      const results = stockManager.searchStock(lastMessage);
      if (results.length > 0) {
        // Add stock info to the messages - language detection happens in stockManager
        const stockInfo = results.slice(0, 3).map(item => stockManager.formatStockResponse(item)).join('\n\n');
        messages.push({
          role: 'system',
          content: `Current stock information:\n${stockInfo}`
        });
      }
    }
    
    // Get customer context if available
    let customerContext = '';
    if (customerId) {
      customerContext = customerMemory.getCustomerContext(customerId);
      if (customerId && lastMessage) {
        customerMemory.updateCustomer(customerId, { lastContact: new Date().toISOString() });
      }
    }
    
    // Set system message to Arabic persona since we'll use Arabic by default
    // Use Array.from instead of spread for better compatibility
    const enhancedMessages = Array.from(messages);
    enhancedMessages[0] = {
      role: 'system',
      content: arPersona + (customerContext ? `\n🧑 معلومات العميل:\n${customerContext}` : '')
    };
    
    // Get AI response using our new function with quality enhancement
    const response = await getResponse({ 
      messages: enhancedMessages,
      userId: customerId || 'anonymous-user'
    });
    
    console.log('🤖 AI Response:', response);
    
    res.json({ response });
    
  } catch (error) {
    console.error('❌ Chat error:', error);
    res.status(500).json({ 
      error: 'Failed to get AI response',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Training endpoint
app.post('/api/training', (req, res) => {
  const { type, data } = req.body;
  console.log(`📝 Training data received: ${type}`);
  // Here you can save training data to database or file
  res.json({ success: true });
});

// Serve training interface
app.get('/training', (req, res) => {
  res.sendFile(path.join(__dirname, 'training-interface.html'));
});

// Stock API endpoint
app.get('/api/stock/:query', (req, res) => {
  const { query } = req.params;
  const results = stockManager.searchStock(query);
  res.json(results);
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 MOBPC Chat server running at http://localhost:${PORT}`);
  console.log(`🇴🇲 Ahmed from MOBPC is ready to help!`);
  console.log(`📱 Chat Interface: http://localhost:${PORT}`);
  console.log(`🎓 Training Interface: http://localhost:${PORT}/training`);

  
  // Setup weekly quality reports
  console.log('📊 Setting up weekly quality reporting');
  setInterval(() => {
    const now = new Date();
    if (now.getDay() === 0 && now.getHours() === 0) {
      console.log('📊 Generating weekly quality report...');
      responseQualityEnhancer.generateQualityReport();
    }
  }, 60 * 60 * 1000); // Check every hour
});

export default app;
