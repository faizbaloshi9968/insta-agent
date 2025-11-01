/**
 * Chat Server Integration Example
 * 
 * This file demonstrates how to integrate the Response Quality Enhancer
 * with the MOBPC Chat Server.
 * 
 * HOW TO USE:
 * 1. Copy the integration code from this file to your chat-server.ts
 * 2. Make sure the imports and response processing are correctly applied
 */

import express from 'express';
import http from 'http';
import WebSocket from 'ws';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
// NOTE: This is just a reference implementation file, not meant to be run directly.
// In your actual implementation, install the OpenAI SDK with: npm install openai
// import { OpenAI } from 'openai';

// Mock OpenAI class for reference implementation
class OpenAI {
  chat = {
    completions: {
      create: async (options: any) => ({
        choices: [{ message: { content: 'This is a mock response' } }]
      })
    }
  };
  constructor(options: any) {}
}

// Import the Response Quality Enhancer
import responseQualityEnhancer from './responseQualityEnhancer';

// Load environment variables
dotenv.config();

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Configure API client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Serve static files
app.use(express.static('public'));
app.use(express.json());

// Chat endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { message, userId } = req.body;
    
    // Process the incoming user message
    responseQualityEnhancer.processUserMessage(userId, message);
    
    console.log(`📨 Received chat message: ${message}`);
    
    // Determine which config to use based on language
    const isArabic = /[\u0600-\u06FF]/.test(message);
    const configFile = isArabic ? 'mobpc_config_ar.json' : 'mobpc_config_en.json';
    console.log(`Using ${isArabic ? 'AR' : 'EN'} config with mistral API`);
    
    // Load the appropriate config
    const configPath = path.join(__dirname, 'config', configFile);
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    
    // Get base prompt from config or persona file
    let basePrompt = config.prompt;
    if (config.persona_file) {
      const personaPath = path.join(__dirname, config.persona_file);
      if (fs.existsSync(personaPath)) {
        basePrompt = fs.readFileSync(personaPath, 'utf8');
      }
    }
    
    // Enhance prompt with quality guidelines
    const enhancedPrompt = responseQualityEnhancer.enhancePrompt(userId, basePrompt);
    
    // Get optimal parameters
    const aiParams = responseQualityEnhancer.getOptimalParameters();
    
    // Construct messages for the API
    const messages = [
      { role: 'system', content: enhancedPrompt },
      { role: 'user', content: message }
    ];
    
    // API call
    console.log(`API URL: ${config.api_url}`);
    console.log(`Model: ${config.model.name}`);
    
    const completion = await openai.chat.completions.create({
      model: config.model.name,
      messages: messages,
      temperature: aiParams.temperature,
      max_tokens: aiParams.max_tokens,
      top_p: aiParams.top_p,
      frequency_penalty: aiParams.frequency_penalty,
      presence_penalty: aiParams.presence_penalty
    });
    
    console.log('API response received successfully');
    
    // Extract AI response
    const aiResponse = completion.choices[0].message.content;
    
    // Enhance the response (fix any issues)
    const { enhancedResponse, wasEnhanced, issues, qualityScore } = responseQualityEnhancer.enhanceResponse(
      userId,
      message,
      aiResponse
    );
    
    // Log quality information
    if (wasEnhanced) {
      console.log(`🔍 Response enhanced (Quality Score: ${qualityScore}/100)`);
      if (issues && issues.length > 0) {
        console.log(`📝 Fixed issues: ${issues.map(i => i.phrase).join(', ')}`);
      }
    }
    
    // Send the enhanced response
    console.log(`🤖 AI Response: ${enhancedResponse}`);
    res.json({ response: enhancedResponse });
  } catch (error) {
    console.error('Error processing chat:', error);
    res.status(500).json({ error: 'Error processing chat request' });
  }
});

// Start the server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`🚀 MOBPC Chat server running at http://localhost:${PORT}`);
  console.log(`🇴🇲 Ahmed from MOBPC is ready to help!`);
  console.log(`📱 Chat Interface: http://localhost:${PORT}`);
  console.log(`🎓 Training Interface: http://localhost:${PORT}/training`);
  
  // Setup weekly quality reports
  scheduleQualityReports();
});

/**
 * Schedule weekly quality reports
 */
function scheduleQualityReports() {
  // Generate report every Sunday at midnight
  setInterval(() => {
    const now = new Date();
    if (now.getDay() === 0 && now.getHours() === 0 && now.getMinutes() === 0) {
      console.log('Generating weekly quality report...');
      responseQualityEnhancer.generateQualityReport();
      responseQualityEnhancer.exportBlacklist('csv');
    }
  }, 60 * 1000); // Check every minute
}

// WebSocket handlers for real-time chat (if needed)
wss.on('connection', (ws) => {
  ws.on('message', async (message) => {
    // Similar processing as the HTTP endpoint
    // ...
  });
});
