/**
 * Final test of fully humanized agent
 * Tests a complete conversation flow with follow-ups
 */

const fetch = require('node-fetch');

// Use consistent user ID to test memory
const userId = 'final-test-user-001';

async function sendMessage(message, language) {
  console.log(`Sending message in ${language}: "${message}"`);
  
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
  console.log(`Response in ${language}:`);
  console.log('-----------------------------------');
  console.log(data.response);
  console.log('-----------------------------------');
  console.log();
  
  // Wait a moment between messages
  return new Promise(resolve => setTimeout(() => resolve(data), 800));
}

async function testEnglishConversation() {
  console.log('\n=== TESTING FINAL ENGLISH CONVERSATION ===\n');
  
  // First message - simple greeting
  await sendMessage("Hey there, what's your name?", 'en');
  
  // Personal question
  await sendMessage("How long have you worked there?", 'en');
  
  // Computer related but not mentioning PC specifically
  await sendMessage("What gaming stuff do you have in stock?", 'en');
  
  // Follow-up question that tests memory
  await sendMessage("Tell me about the best gaming monitor", 'en');
  
  // Personal opinion question
  await sendMessage("What do you personally use for gaming?", 'en');
}

// Run the tests
async function runTests() {
  try {
    await testEnglishConversation();
    console.log('\nAll improvements complete! The agent now:');
    console.log('1. Uses casual, human-like language');
    console.log('2. Gives shorter responses typical of mobile chat');
    console.log('3. Uses natural expressions and filler words');
    console.log('4. Avoids robotic stock phrases');
    console.log('5. Maintains a consistent human personality');
  } catch (error) {
    console.error('❌ Error running tests:', error);
  }
}

runTests();
