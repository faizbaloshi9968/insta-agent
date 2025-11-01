/**
 * Test chat functionality with GPT-OSS-20B
 */

const fetch = require('node-fetch');

async function testChat() {
  console.log('Testing chat with GPT-OSS-20B...\n');
  
  const testMessage = {
    message: "Hello, how are you today?",
    language: "en",
    userId: "test-user"
  };
  
  try {
    const response = await fetch('http://localhost:5000/api/chat/query', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testMessage)
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status}`);
    }
    
    const data = await response.json();
    console.log('✅ Chat response received!');
    console.log('Response:', data.response);
    
  } catch (error) {
    console.error('❌ Chat test failed!');
    console.error('Error:', error.message);
  }
}

// Run the test
testChat();
