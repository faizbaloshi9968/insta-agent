/**
 * Test script for GPT-OSS-20B connection
 */

require('dotenv').config();
const { generateWithHarmony, MODEL_ID } = require('./api/mobpc/harmonyClient');

async function testConnection() {
  console.log('Testing GPT-OSS-20B connection...');
  console.log('Model:', MODEL_ID);
  console.log('API Key present:', !!process.env.HUGGINGFACE_API_KEY);
  
  const testMessages = [
    {
      role: 'system',
      content: 'You are a helpful assistant. Respond briefly.'
    },
    {
      role: 'user',
      content: 'Hello, just testing the connection. Say hello back.'
    }
  ];
  
  try {
    console.log('\nSending test message...');
    const response = await generateWithHarmony({
      messages: testMessages,
      params: {
        temperature: 0.7,
        max_tokens: 50
      }
    });
    
    console.log('\n✅ Connection successful!');
    console.log('Response:', response);
    
  } catch (error) {
    console.error('\n❌ Connection failed!');
    console.error('Error:', error.message);
  }
}

testConnection();
