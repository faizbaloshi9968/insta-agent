/**
 * Instagram Connection Module
 * 
 * Handles connecting to Instagram and processing messages
 */

const fs = require('fs');
const path = require('path');
const { login, handleLatestMessage } = require('./index');
const getResponse = require('../mobpc/getResponse').default;
const stockHandler = require('../mobpc/stockHandler').default;

// Load configuration
const config = {
  waitTime: 5, // seconds between checks
};

// Helper functions
function sleep(seconds) {
  return new Promise(resolve => setTimeout(resolve, seconds * 1000));
}

// Detect language from text
function detectLanguage(text) {
  const arabicPattern = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  return arabicPattern.test(text) ? 'ar' : 'en';
}

// Load conversations history
function loadConversations(threadId) {
  try {
    const conversationFile = path.join(__dirname, '../../data/logs', `conversation-${threadId}.json`);
    if (fs.existsSync(conversationFile)) {
      return JSON.parse(fs.readFileSync(conversationFile, 'utf8')).messages || [];
    }
  } catch (error) {
    console.error(`Error loading conversation for thread ${threadId}:`, error);
  }
  
  return [];
}

// Save conversations history
function saveConversation(threadId, messages) {
  try {
    const conversationDir = path.join(__dirname, '../../data/logs');
    if (!fs.existsSync(conversationDir)) {
      fs.mkdirSync(conversationDir, { recursive: true });
    }
    
    const conversationFile = path.join(conversationDir, `conversation-${threadId}.json`);
    fs.writeFileSync(conversationFile, JSON.stringify({
      threadId,
      messages,
      lastUpdated: new Date().toISOString()
    }, null, 2));
  } catch (error) {
    console.error(`Error saving conversation for thread ${threadId}:`, error);
  }
}

// Process message with Mistral AI and stock data
async function processMessage(message, threadId) {
  try {
    // Detect language
    const language = detectLanguage(message);
    
    // Check for stock queries first
    const stockResult = stockHandler.processStockQuery(message, language);
    if (stockResult.isProductQuery && stockResult.response) {
      // It's a product query, return the stock response
      return stockResult.response;
    }
    
    // Not a stock query, use Mistral AI
    // Load conversation history for context
    const conversationHistory = loadConversations(threadId);
    
    // Create system prompt based on language
    const systemPrompt = language === 'ar' 
      ? 'أنت مساعد MOBPC ودودي وذو شخصية عمانية. أجب دائماً باللغة العربية باللهجة العمانية بطريقة ودية وغير رسمية. تجنب الردود الطويلة وكن موجزًا قدر الإمكان.' 
      : 'You are a friendly MOBPC assistant with an Omani personality. Always respond as a human customer service representative in a friendly, conversational Omani tone. Keep responses brief and human-like.';
    
    // Structure messages for Mistral API
    const messages = [
      { role: 'system', content: systemPrompt }
    ];
    
    // Add previous messages for context (up to 5 most recent)
    if (conversationHistory.length > 0) {
      const recentMessages = conversationHistory.slice(-5);
      messages.push(...recentMessages);
    }
    
    // Add current user message
    messages.push({ role: 'user', content: message });
    
    // Get response from Mistral
    const response = await getResponse({ messages });
    
    // Save to conversation history
    conversationHistory.push(
      { role: 'user', content: message },
      { role: 'assistant', content: response }
    );
    saveConversation(threadId, conversationHistory);
    
    return response;
  } catch (error) {
    console.error('Error processing message:', error);
    
    // Fallback messages
    return language === 'ar'
      ? 'عذراً، حدث خطأ فني. هل يمكنك إعادة صياغة سؤالك؟'
      : 'Sorry, I encountered a technical issue. Could you please rephrase your question?';
  }
}

// Enhanced getAndSend function
async function enhancedGetAndSend(params) {
  const { client, thread, allMessages, sendMessage } = params;
  
  let messagesCombined = allMessages.join(', ');
  console.log(`\nGenerating response for: ${messagesCombined}`);
  
  try {
    // Process the message
    const response = await processMessage(messagesCombined, thread);
    console.log(`\nSending response: ${response}`);
    
    // Send the response
    await sendMessage({
      client,
      thread,
      message: response
    });
    
    return true;
  } catch (error) {
    console.error('Error in enhanced getAndSend:', error);
    return false;
  }
}

// Main Instagram connection function
function connectToInstagram() {
  return new Promise(async (resolve, reject) => {
    try {
      console.log('Initializing Instagram connection...');
      
      // Create client
      const { clientHandle } = require('../../util');
      const client = clientHandle(() => login({ client }));
      
      // Check for existing login
      let isLogin;
      try {
        isLogin = fs.readFileSync(path.join(__dirname, '../../login.json'), 'utf-8');
      } catch {
        fs.writeFileSync(path.join(__dirname, '../../login.json'), '');
      }
      
      // Login if needed
      if (!isLogin) {
        await login({ client }).catch(() => {});
      } else {
        await client.state.deserialize(JSON.parse(isLogin));
      }
      
      console.log(`Watching for messages. (${config.waitTime} seconds)`);
      
      // Set up message collector
      let collectedThreads = [];
      
      // Set up message listener
      client.realtime.on('message', async (message) => {
        console.log('✓ Message event triggered!');
        const newThreads = await handleLatestMessage({
          client,
          message,
          collectedThreads
        });
        
        if (newThreads) {
          collectedThreads = newThreads;
        }
      });
      
      // Connect to Instagram
      await sleep(3);
      
      try {
        console.log('Connecting to Instagram...');
        await client.realtime.connect({});
        console.log('✓ Connected to Instagram realtime!');
      } catch (error) {
        console.error('✗ Failed to connect to Instagram:', error);
        reject(error);
        return;
      }
      
      // Override getAndSend
      const instagram = require('./index');
      instagram.getAndSend = async (params) => {
        return await enhancedGetAndSend({
          ...params,
          sendMessage: instagram.sendMessage
        });
      };
      
      // Message processing loop
      (async () => {
        while (true) {
          if (collectedThreads.length > 0) {
            const thread = collectedThreads[0];
            collectedThreads = collectedThreads.filter(item => item.id !== thread.id);
            
            await instagram.getAndSend({
              client,
              thread: thread.id,
              allMessages: thread.messages
            });
          }
          
          await sleep(config.waitTime);
        }
      })();
      
      resolve();
    } catch (error) {
      console.error('Error connecting to Instagram:', error);
      reject(error);
    }
  });
}

module.exports = connectToInstagram;
