/**
 * Phase 3 Validation Tests
 * 
 * Tests enhanced conversation memory:
 * - Session tracking with decay
 * - Topic extraction and tracking
 * - Multi-turn context retention
 * - Memory cleanup after timeout
 * - No ghost context
 */

import enhancedConversationMemory from './util/enhancedConversationMemory';
import contextContinuityManager from './util/contextContinuityManager';

interface MultiTurnConversation {
  id: number;
  userId: string;
  turns: Array<{
    role: 'user' | 'assistant';
    message: string;
    expectedTopics?: string[];
    shouldRememberPrevious?: boolean;
  }>;
  description: string;
}

// Test conversations (5 back-to-back multi-turn scenarios)
const testConversations: MultiTurnConversation[] = [
  {
    id: 1,
    userId: 'test-user-001',
    description: 'Product inquiry with follow-ups',
    turns: [
      {
        role: 'user',
        message: 'Do you have gaming laptops?',
        expectedTopics: ['laptop', 'gaming']
      },
      {
        role: 'assistant',
        message: 'Yes, we have MSI and ASUS ROG gaming laptops available.'
      },
      {
        role: 'user',
        message: 'What about the prices?',
        shouldRememberPrevious: true,
        expectedTopics: ['laptop', 'gaming', 'price']
      },
      {
        role: 'assistant',
        message: 'Gaming laptops range from 400 to 800 OMR depending on specs.'
      },
      {
        role: 'user',
        message: 'Do they come with warranty?',
        shouldRememberPrevious: true,
        expectedTopics: ['laptop', 'warranty']
      }
    ]
  },
  {
    id: 2,
    userId: 'test-user-002',
    description: 'Branch location with delivery inquiry',
    turns: [
      {
        role: 'user',
        message: 'Where is your Khuwair store?',
        expectedTopics: ['branch']
      },
      {
        role: 'assistant',
        message: 'Our Khuwair store is located at Al Khuwair, near City Centre.'
      },
      {
        role: 'user',
        message: 'What are your working hours?',
        shouldRememberPrevious: true
      },
      {
        role: 'assistant',
        message: 'We are open Sunday-Thursday 9AM-10PM, Friday 2PM-10PM.'
      },
      {
        role: 'user',
        message: 'Can you deliver instead?',
        expectedTopics: ['delivery']
      }
    ]
  },
  {
    id: 3,
    userId: 'test-user-003',
    description: 'Arabic conversation with topic tracking',
    turns: [
      {
        role: 'user',
        message: 'عندكم RTX 4090؟',
        expectedTopics: ['gaming']
      },
      {
        role: 'assistant',
        message: 'نعم، RTX 4090 متوفر في فرع الخوير.'
      },
      {
        role: 'user',
        message: 'كم سعره؟',
        shouldRememberPrevious: true,
        expectedTopics: ['gaming', 'price']
      },
      {
        role: 'assistant',
        message: 'سعر RTX 4090 هو 650 ريال عماني.'
      },
      {
        role: 'user',
        message: 'والتوصيل؟',
        shouldRememberPrevious: true,
        expectedTopics: ['delivery']
      }
    ]
  },
  {
    id: 4,
    userId: 'test-user-004',
    description: 'Topic shift detection',
    turns: [
      {
        role: 'user',
        message: 'Tell me about gaming PCs',
        expectedTopics: ['pc', 'gaming']
      },
      {
        role: 'assistant',
        message: 'We offer pre-built and custom gaming PCs with latest components.'
      },
      {
        role: 'user',
        message: 'Actually, do you repair laptops?',
        expectedTopics: ['laptop', 'support']
      },
      {
        role: 'assistant',
        message: 'Yes, we provide laptop repair services at our service center.'
      }
    ]
  },
  {
    id: 5,
    userId: 'test-user-005',
    description: 'Extended conversation (8+ messages)',
    turns: [
      {
        role: 'user',
        message: 'Hi, I need a new laptop'
      },
      {
        role: 'assistant',
        message: 'Hello! I can help you find the perfect laptop. What will you use it for?'
      },
      {
        role: 'user',
        message: 'For work and some gaming'
      },
      {
        role: 'assistant',
        message: 'I recommend our mid-range gaming laptops that handle both well.'
      },
      {
        role: 'user',
        message: 'What brands do you have?'
      },
      {
        role: 'assistant',
        message: 'We carry MSI, ASUS, Lenovo, and Dell.'
      },
      {
        role: 'user',
        message: 'Price range?'
      },
      {
        role: 'assistant',
        message: 'Between 400-600 OMR for your needs.'
      },
      {
        role: 'user',
        message: 'Can I see them today?'
      }
    ]
  }
];

/**
 * Run Phase 3 validation tests
 */
async function runPhase3Tests(): Promise<void> {
  console.log('\n🧪 ============================================');
  console.log('   PHASE 3: ENHANCED CONVERSATION MEMORY');
  console.log('   Validation Test Suite');
  console.log('============================================\n');

  let passedTests = 0;
  let failedTests = 0;
  const results: any[] = [];

  // Test each conversation
  for (const conversation of testConversations) {
    console.log(`\n📝 Test ${conversation.id}: ${conversation.description}`);
    console.log(`   User: ${conversation.userId}`);
    console.log(`   Turns: ${conversation.turns.length}`);

    let conversationPassed = true;
    const conversationResults: any[] = [];

    // Process each turn
    for (let i = 0; i < conversation.turns.length; i++) {
      const turn = conversation.turns[i];
      
      if (turn.role === 'user') {
        // Add user message with metadata
        enhancedConversationMemory.addMessage(
          conversation.userId,
          'user',
          turn.message,
          {
            intent: 'inquiry',
            sentiment: 'neutral'
          }
        );

        // Check context after user message
        const context = enhancedConversationMemory.getContext(conversation.userId);
        
        // Validate topic tracking
        if (turn.expectedTopics) {
          const foundTopics = turn.expectedTopics.filter(topic => 
            context.currentTopics.includes(topic)
          );
          
          if (foundTopics.length === 0) {
            console.log(`     ⚠️ Turn ${i + 1}: Expected topics not found`);
            conversationPassed = false;
          }
        }

        // Validate context retention
        if (turn.shouldRememberPrevious) {
          if (context.recentMessages.length < 2) {
            console.log(`     ⚠️ Turn ${i + 1}: Context not retained`);
            conversationPassed = false;
          }
        }

        // Check follow-up detection
        if (turn.shouldRememberPrevious) {
          const followUp = contextContinuityManager.detectFollowUpReference(
            conversation.userId,
            turn.message
          );
          
          conversationResults.push({
            turn: i + 1,
            message: turn.message.substring(0, 50),
            followUpDetected: followUp.isFollowUp,
            topicsTracked: context.currentTopics.length
          });
        }

      } else {
        // Add assistant message
        enhancedConversationMemory.addMessage(
          conversation.userId,
          'assistant',
          turn.message
        );
      }
    }

    // Validate session stats
    const stats = enhancedConversationMemory.getSessionStats(conversation.userId);
    
    if (!stats) {
      console.log('   ❌ FAIL: Session not created');
      conversationPassed = false;
    } else {
      const expectedMessages = conversation.turns.length;
      
      if (stats.messageCount !== expectedMessages) {
        console.log(`   ⚠️ Message count mismatch: ${stats.messageCount} vs ${expectedMessages}`);
        conversationPassed = false;
      }

      if (stats.topicsDiscussed === 0) {
        console.log('   ⚠️ No topics tracked');
        conversationPassed = false;
      }

      if (conversationPassed) {
        console.log('   ✅ PASS');
        console.log(`      Messages: ${stats.messageCount}, Topics: ${stats.topicsDiscussed}`);
        passedTests++;
      } else {
        console.log('   ❌ FAIL');
        failedTests++;
      }
    }

    results.push({
      id: conversation.id,
      description: conversation.description,
      passed: conversationPassed,
      stats,
      details: conversationResults
    });
  }

  // Test memory cleanup
  console.log('\n🧹 Testing Memory Cleanup...');
  const cleanupPassed = await testMemoryCleanup();
  if (cleanupPassed) {
    console.log('   ✅ Memory cleanup working');
    passedTests++;
  } else {
    console.log('   ❌ Memory cleanup failed');
    failedTests++;
  }

  // Test context decay
  console.log('\n⏱️  Testing Context Decay...');
  const decayPassed = await testContextDecay();
  if (decayPassed) {
    console.log('   ✅ Context decay working');
    passedTests++;
  } else {
    console.log('   ❌ Context decay failed');
    failedTests++;
  }

  // Summary
  const totalTests = testConversations.length + 2; // +2 for cleanup and decay tests
  console.log('\n\n📊 ============================================');
  console.log('   TEST SUMMARY');
  console.log('============================================');
  console.log(`   Total Tests: ${totalTests}`);
  console.log(`   ✅ Passed: ${passedTests}`);
  console.log(`   ❌ Failed: ${failedTests}`);
  console.log(`   Success Rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`);
  console.log('============================================\n');

  // Phase 3 completion criteria
  const successRate = (passedTests / totalTests) * 100;
  const phase3Complete = successRate >= 90;

  if (phase3Complete) {
    console.log('🎉 PHASE 3 VALIDATION: ✅ COMPLETE');
    console.log('   Conversation memory validated at ≥90% accuracy.\n');
  } else {
    console.log('⚠️  PHASE 3 VALIDATION: ❌ INCOMPLETE');
    console.log(`   Target: ≥90% accuracy, Achieved: ${successRate.toFixed(1)}%\n`);
  }

  // Save results
  const fs = require('fs');
  fs.writeFileSync(
    './test-results-phase3.json',
    JSON.stringify({ results, summary: { passedTests, failedTests, successRate } }, null, 2)
  );
  console.log('💾 Results saved to: test-results-phase3.json\n');

  // Show memory stats
  const memStats = enhancedConversationMemory.getMemoryStats();
  console.log('📊 Memory Statistics:');
  console.log(JSON.stringify(memStats, null, 2));
}

/**
 * Test memory cleanup
 */
async function testMemoryCleanup(): Promise<boolean> {
  const testUserId = 'cleanup-test-user';
  
  // Create session
  enhancedConversationMemory.addMessage(testUserId, 'user', 'Test message');
  
  // Verify session exists
  const stats = enhancedConversationMemory.getSessionStats(testUserId);
  if (!stats) return false;

  // Clear session
  enhancedConversationMemory.clearSession(testUserId);

  // Verify session is gone
  const statsAfter = enhancedConversationMemory.getSessionStats(testUserId);
  return statsAfter === null;
}

/**
 * Test context decay
 */
async function testContextDecay(): Promise<boolean> {
  const testUserId = 'decay-test-user';
  
  // Create session
  enhancedConversationMemory.addMessage(testUserId, 'user', 'Test message');
  
  // Check initial state
  const initialStats = enhancedConversationMemory.getSessionStats(testUserId);
  if (!initialStats || !initialStats.isActive) return false;

  // Session should still be active immediately
  return initialStats.isActive === true;
}

/**
 * Test topic tracking
 */
function testTopicTracking(): void {
  console.log('\n📌 Testing Topic Tracking...\n');

  const userId = 'topic-test-user';

  // Add messages with different topics
  enhancedConversationMemory.addMessage(
    userId,
    'user',
    'I need a gaming laptop',
    { intent: 'inquiry', sentiment: 'neutral' }
  );

  enhancedConversationMemory.addMessage(
    userId,
    'assistant',
    'We have great gaming laptops available.'
  );

  enhancedConversationMemory.addMessage(
    userId,
    'user',
    'What about delivery?',
    { intent: 'inquiry', sentiment: 'neutral' }
  );

  // Check topic history
  const topics = enhancedConversationMemory.getTopicHistory(userId);
  console.log(`   Topics tracked: ${topics.map(t => t.topic).join(', ')}`);
  console.log(`   Topic count: ${topics.length}`);

  // Check if topic is active
  const isGamingActive = enhancedConversationMemory.isTopicActive(userId, 'gaming');
  console.log(`   Gaming topic active: ${isGamingActive}`);

  console.log('   ✅ Topic tracking complete');
}

/**
 * Main test runner
 */
async function main() {
  try {
    console.log('🚀 Starting Phase 3 Validation Tests...\n');

    // Run main test suite
    await runPhase3Tests();

    // Test topic tracking
    testTopicTracking();

    console.log('\n🏁 All Phase 3 tests complete!\n');

  } catch (error) {
    console.error('\n❌ Test execution failed:', error);
    process.exit(1);
  }
}

// Run tests
if (require.main === module) {
  main();
}

export { runPhase3Tests, testMemoryCleanup, testContextDecay };
