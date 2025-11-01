/**
 * Test script for completely human agent
 * Tests both Arabic and English responses
 */

const fetch = require('node-fetch');

async function sendMessage(message, language, userId) {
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
  
  return new Promise(resolve => setTimeout(() => resolve(), 500));
}

async function testArabicConversation() {
  const userId = 'test-arabic-user-' + Math.floor(Math.random() * 1000);
  
  console.log('\n=== TESTING ARABIC CONVERSATION ===\n');
  
  // First message - greeting
  await sendMessage('مرحبا كيف حالك؟', 'ar', userId);
  
  // Second message - non-product question
  await sendMessage('ممكن تخبرني شوي عن المحل؟', 'ar', userId);
  
  // Third message - personal question
  await sendMessage('انت من وين في عمان؟', 'ar', userId);
}

async function testEnglishConversation() {
  const userId = 'test-english-user-' + Math.floor(Math.random() * 1000);
  
  console.log('\n=== TESTING ENGLISH CONVERSATION ===\n');
  
  // First message - greeting
  await sendMessage('Hey what\'s up?', 'en', userId);
  
  // Second message - non-product question
  await sendMessage('Tell me about yourself', 'en', userId);
  
  // Third message - personal question
  await sendMessage('How long have you been working at MOBPC?', 'en', userId);
}

// Run the tests
async function runTests() {
  try {
    await testArabicConversation();
    await testEnglishConversation();
    console.log('\n✅ Tests completed successfully!');
  } catch (error) {
    console.error('❌ Error running tests:', error);
  }
}

runTests();
