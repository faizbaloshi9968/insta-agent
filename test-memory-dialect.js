/**
 * Test conversation memory and dialect matching
 */

const fetch = require('node-fetch');

async function sendMessage(message, userId) {
  try {
    const response = await fetch('http://localhost:5000/api/chat/query', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message,
        language: 'auto',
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

async function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function testCasualEnglish() {
  console.log('\n=== TEST 1: Casual English with Emojis ===\n');
  const userId = 'casual-english-user';
  
  // First message - very casual with emoji
  console.log('User: "hey whats up 😊"');
  let response = await sendMessage("hey whats up 😊", userId);
  console.log('Bot:', response);
  await wait(1000);
  
  // Second message - should match casual style
  console.log('\nUser: "u got any gaming pcs?"');
  response = await sendMessage("u got any gaming pcs?", userId);
  console.log('Bot:', response);
  await wait(1000);
  
  // Third message - test memory
  console.log('\nUser: "cool thx btw whats ur name?"');
  response = await sendMessage("cool thx btw whats ur name?", userId);
  console.log('Bot:', response);
}

async function testFormalArabic() {
  console.log('\n\n=== TEST 2: Formal Arabic ===\n');
  const userId = 'formal-arabic-user';
  
  // First message - formal Arabic
  console.log('User: "السلام عليكم، من فضلك هل يمكن أن تساعدني؟"');
  let response = await sendMessage("السلام عليكم، من فضلك هل يمكن أن تساعدني؟", userId);
  console.log('Bot:', response);
  await wait(1000);
  
  // Second message - should maintain formality
  console.log('\nUser: "أريد جهاز كمبيوتر للألعاب من فضلك"');
  response = await sendMessage("أريد جهاز كمبيوتر للألعاب من فضلك", userId);
  console.log('Bot:', response);
  await wait(1000);
  
  // Third message - test memory
  console.log('\nUser: "شكراً لك، ما هو الأفضل؟"');
  response = await sendMessage("شكراً لك، ما هو الأفضل؟", userId);
  console.log('Bot:', response);
}

async function testGulfDialect() {
  console.log('\n\n=== TEST 3: Gulf/Omani Dialect ===\n');
  const userId = 'gulf-dialect-user';
  
  // First message - Gulf dialect
  console.log('User: "شخبارك يا خوي، وايد زين؟"');
  let response = await sendMessage("شخبارك يا خوي، وايد زين؟", userId);
  console.log('Bot:', response);
  await wait(1000);
  
  // Second message - should match dialect
  console.log('\nUser: "شنو عندكم من الأجهزة؟"');
  response = await sendMessage("شنو عندكم من الأجهزة؟", userId);
  console.log('Bot:', response);
  await wait(1000);
  
  // Third message - test memory and dialect consistency
  console.log('\nUser: "زين والله، بس كم السعر؟"');
  response = await sendMessage("زين والله، بس كم السعر؟", userId);
  console.log('Bot:', response);
}

async function testConversationContinuity() {
  console.log('\n\n=== TEST 4: Conversation Continuity ===\n');
  const userId = 'continuity-test-user';
  
  // Build a conversation with context
  console.log('User: "Hi, I\'m looking for a gaming PC"');
  let response = await sendMessage("Hi, I'm looking for a gaming PC", userId);
  console.log('Bot:', response);
  await wait(1000);
  
  console.log('\nUser: "My budget is around 800 OMR"');
  response = await sendMessage("My budget is around 800 OMR", userId);
  console.log('Bot:', response);
  await wait(1000);
  
  console.log('\nUser: "Does it come with a warranty?"');
  response = await sendMessage("Does it come with a warranty?", userId);
  console.log('Bot:', response);
  await wait(1000);
  
  // Reference earlier context
  console.log('\nUser: "Actually, can we go higher than my budget?"');
  response = await sendMessage("Actually, can we go higher than my budget?", userId);
  console.log('Bot:', response);
}

// Run all tests
async function runTests() {
  console.log('Testing Conversation Memory & Dialect Matching...');
  console.log('================================================');
  
  await testCasualEnglish();
  await testFormalArabic();
  await testGulfDialect();
  await testConversationContinuity();
  
  console.log('\n\n✅ All tests completed!');
  console.log('The bot should have:');
  console.log('- Matched each user\'s communication style');
  console.log('- Remembered conversation context');
  console.log('- Adapted formality and dialect appropriately');
}

runTests();
