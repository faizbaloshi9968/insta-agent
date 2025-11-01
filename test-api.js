// Script to test the chat API with the new GPT-OSS-20B model
const fetch = require('node-fetch');

async function testChatAPI() {
  console.log('Testing chat API with GPT-OSS-20B model...');
  
  try {
    const response = await fetch('http://localhost:5000/api/chat/query', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: 'Hello, can you tell me about your gaming PCs?',
        language: 'en'
      })
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status}`);
    }
    
    const data = await response.json();
    console.log('API Response:');
    console.log('-----------------------------------');
    console.log(data.response);
    console.log('-----------------------------------');
    console.log('Success: API is working with GPT-OSS-20B!');
  } catch (error) {
    console.error('Error testing API:', error);
  }
}

// Run the test
testChatAPI();
