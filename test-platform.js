/**
 * Platform Integration Test
 * 
 * Tests all major features of the refactored MOBPC platform
 */

require('dotenv').config();

async function testSupabaseConnection() {
  console.log('\n🔍 Testing Supabase Connection...');
  try {
    const { default: supabase } = require('./util/supabaseClient');
    const { data, error } = await supabase.from('conversation_memory').select('count').limit(1);
    
    if (error && error.code !== 'PGRST116') {
      console.log('❌ Supabase connection failed:', error.message);
      return false;
    }
    
    console.log('✅ Supabase connected successfully');
    return true;
  } catch (error) {
    console.log('❌ Supabase connection error:', error.message);
    return false;
  }
}

async function testConversationMemory() {
  console.log('\n🔍 Testing Conversation Memory...');
  try {
    const { default: conversationMemory } = require('./util/supabaseConversationMemory');
    
    const testThreadId = `test_thread_${Date.now()}`;
    
    // Add a message pair
    await conversationMemory.addMessagePair(
      testThreadId,
      'Hello, do you have laptops?',
      'إي صح، عندنا لابتوبات ديل زينة 👍'
    );
    
    // Retrieve messages
    const messages = await conversationMemory.getRecentMessages(testThreadId);
    
    if (messages.length >= 2) {
      console.log('✅ Conversation memory working');
      console.log(`   - Stored ${messages.length} messages`);
      return true;
    }
    
    console.log('❌ Conversation memory failed');
    return false;
  } catch (error) {
    console.log('❌ Conversation memory error:', error.message);
    return false;
  }
}

async function testMessageLogging() {
  console.log('\n🔍 Testing Message Logging...');
  try {
    const { default: messageLogger } = require('./util/messageLogger');
    
    const testThreadId = `test_thread_${Date.now()}`;
    
    // Log incoming message
    await messageLogger.logIncoming(
      testThreadId,
      `msg_${Date.now()}`,
      'Test message',
      'test_user'
    );
    
    // Log outgoing message
    await messageLogger.logOutgoing(
      testThreadId,
      'Test response'
    );
    
    // Get logs
    const logs = await messageLogger.getThreadLogs(testThreadId);
    
    if (logs.length >= 2) {
      console.log('✅ Message logging working');
      console.log(`   - Logged ${logs.length} messages`);
      return true;
    }
    
    console.log('❌ Message logging failed');
    return false;
  } catch (error) {
    console.log('❌ Message logging error:', error.message);
    return false;
  }
}

async function testHumanTakeover() {
  console.log('\n🔍 Testing Human Takeover Detection...');
  try {
    const { default: conversationMemory } = require('./util/supabaseConversationMemory');
    
    // Test English trigger
    const englishTrigger = conversationMemory.detectHumanRequest('I want to talk to a person');
    
    // Test Arabic trigger
    const arabicTrigger = conversationMemory.detectHumanRequest('أبي أتكلم مع شخص');
    
    // Test non-trigger
    const noTrigger = conversationMemory.detectHumanRequest('What laptops do you have?');
    
    if (englishTrigger && arabicTrigger && !noTrigger) {
      console.log('✅ Human takeover detection working');
      console.log('   - English trigger: detected');
      console.log('   - Arabic trigger: detected');
      console.log('   - Non-trigger: not detected');
      return true;
    }
    
    console.log('❌ Human takeover detection failed');
    return false;
  } catch (error) {
    console.log('❌ Human takeover error:', error.message);
    return false;
  }
}

async function testMessageDeduplication() {
  console.log('\n🔍 Testing Message Deduplication...');
  try {
    const { default: messageLogger } = require('./util/messageLogger');
    
    const testMessageId = `dup_test_${Date.now()}`;
    const testThreadId = `test_thread_${Date.now()}`;
    
    // Log a message
    await messageLogger.logIncoming(
      testThreadId,
      testMessageId,
      'Duplicate test',
      'test_user'
    );
    
    // Check if it's marked as processed
    const isProcessed = await messageLogger.isMessageProcessed(testMessageId);
    
    // Check for a non-existent message
    const notProcessed = await messageLogger.isMessageProcessed('non_existent_msg');
    
    if (isProcessed && !notProcessed) {
      console.log('✅ Message deduplication working');
      console.log('   - Processed message detected');
      console.log('   - New message not detected');
      return true;
    }
    
    console.log('❌ Message deduplication failed');
    return false;
  } catch (error) {
    console.log('❌ Message deduplication error:', error.message);
    return false;
  }
}

async function testEnvironmentVariables() {
  console.log('\n🔍 Testing Environment Variables...');
  
  const required = [
    'SUPABASE_URL',
    'SUPABASE_ANON_KEY',
    'MISTRAL_API_KEY',
    'IG_USERNAME',
    'IG_PASSWORD'
  ];
  
  const missing = [];
  const present = [];
  
  required.forEach(key => {
    if (process.env[key]) {
      present.push(key);
    } else {
      missing.push(key);
    }
  });
  
  console.log(`✅ Present: ${present.length}/${required.length}`);
  present.forEach(key => console.log(`   ✓ ${key}`));
  
  if (missing.length > 0) {
    console.log(`⚠️ Missing: ${missing.length}`);
    missing.forEach(key => console.log(`   ✗ ${key}`));
    return false;
  }
  
  return true;
}

async function runTests() {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║                                                            ║');
  console.log('║   MOBPC Platform Integration Tests                         ║');
  console.log('║                                                            ║');
  console.log('╚════════════════════════════════════════════════════════════╝');
  
  const results = {
    environment: await testEnvironmentVariables(),
    supabase: await testSupabaseConnection(),
    conversationMemory: await testConversationMemory(),
    messageLogging: await testMessageLogging(),
    humanTakeover: await testHumanTakeover(),
    messageDeduplication: await testMessageDeduplication()
  };
  
  console.log('\n' + '═'.repeat(60));
  console.log('TEST RESULTS');
  console.log('═'.repeat(60));
  
  const total = Object.keys(results).length;
  const passed = Object.values(results).filter(r => r).length;
  
  Object.entries(results).forEach(([test, result]) => {
    const status = result ? '✅ PASS' : '❌ FAIL';
    const name = test.replace(/([A-Z])/g, ' $1').toUpperCase();
    console.log(`${status} - ${name}`);
  });
  
  console.log('═'.repeat(60));
  console.log(`\nTotal: ${passed}/${total} tests passed`);
  
  if (passed === total) {
    console.log('\n🎉 All tests passed! Platform is ready for deployment.');
  } else {
    console.log('\n⚠️ Some tests failed. Please check the configuration.');
  }
  
  process.exit(passed === total ? 0 : 1);
}

// Run tests
runTests().catch(error => {
  console.error('\n❌ Test suite error:', error);
  process.exit(1);
});
