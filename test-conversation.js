// Test script for humanized responses with non-product queries
const fetch = require('node-fetch');

const userId = 'test-user-' + Math.floor(Math.random() * 1000);

// First message to establish history
async function sendFirstMessage() {
  console.log('Sending first message to build conversation history...');
  
  const response = await fetch('http://localhost:5000/api/chat/query', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: 'Hello, my name is Ahmed. How are you today?',
      language: 'en',
      userId: userId
    })
  });
  
  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }
  
  const data = await response.json();
  console.log('First response:');
  console.log('-----------------------------------');
  console.log(data.response);
  console.log('-----------------------------------');
  
  // Wait a moment before sending the second message
  return new Promise(resolve => setTimeout(() => resolve(), 2000));
}

// Second message to test the memory system and conversational flow
async function sendSecondMessage() {
  console.log('\nSending second message to test memory and conversational flow...');
  
  const response = await fetch('http://localhost:5000/api/chat/query', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: 'Tell me about yourself and the weather in Oman',
      language: 'en',
      userId: userId
    })
  });
  
  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }
  
  const data = await response.json();
  console.log('Second response:');
  console.log('-----------------------------------');
  console.log(data.response);
  console.log('-----------------------------------');
}

// Run the test
async function runTest() {
  try {
    await sendFirstMessage();
    await sendSecondMessage();
    console.log('\nTest completed successfully!');
  } catch (error) {
    console.error('Error testing humanized responses:', error);
  }
}

runTest();
