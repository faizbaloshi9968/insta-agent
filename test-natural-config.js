/**
 * Test natural conversation with updated config
 */

const fetch = require('node-fetch');

async function testNaturalConversation() {
  console.log('Testing natural conversation settings...\n');
  
  // Test 1: English casual greeting
  console.log('Test 1: English casual greeting');
  let response = await sendMessage("Hey what's up?", "en", "test-user-1");
  console.log('Response:', response);
  console.log('---\n');
  
  // Test 2: Arabic casual greeting
  console.log('Test 2: Arabic casual greeting');
  response = await sendMessage("شخبارك", "ar", "test-user-2");
  console.log('Response:', response);
  console.log('---\n');
  
  // Test 3: English follow-up (should be natural, not templated)
  console.log('Test 3: English follow-up question');
  response = await sendMessage("Tell me about yourself", "en", "test-user-1");
  console.log('Response:', response);
  console.log('---\n');
  
  // Test 4: Arabic follow-up
  console.log('Test 4: Arabic follow-up question');
  response = await sendMessage("انت من وين؟", "ar", "test-user-2");
  console.log('Response:', response);
  console.log('---\n');
}

async function sendMessage(message, language, userId) {
  try {
    const response = await fetch('http://localhost:5000/api/chat/query', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message,
        language,
        userId
      })
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status}`);
    }
    
    const data = await response.json();
    return data.response;
    
  } catch (error) {
    return `Error: ${error.message}`;
  }
}

// Run tests
testNaturalConversation();
