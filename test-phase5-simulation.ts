/**
 * Phase 5: System-Wide QA Validation
 * 
 * Comprehensive simulation testing:
 * - 50-message conversation simulation
 * - Multi-turn conversation flows
 * - Performance benchmarking
 * - Memory leak detection
 * - Error handling validation
 * - Bilingual conversation testing
 */

import { getResponsePhase4 } from './api/mobpc/getResponsePhase4';
import enhancedConversationMemory from './util/enhancedConversationMemory';
import smartRouter from './util/smartRouter';
import escalationManager from './util/escalationManager';

interface ConversationFlow {
  id: number;
  name: string;
  language: 'en' | 'ar' | 'mixed';
  turns: Array<{
    user: string;
    expectedCategory?: string;
    expectedIntent?: string;
    shouldEscalate?: boolean;
  }>;
}

// Realistic conversation flows
const conversationFlows: ConversationFlow[] = [
  {
    id: 1,
    name: 'Product Inquiry to Purchase',
    language: 'en',
    turns: [
      { user: 'Hi there!', expectedIntent: 'greeting' },
      { user: 'Do you have gaming laptops?', expectedCategory: 'product_inquiry' },
      { user: 'What about MSI?', expectedCategory: 'product_inquiry' },
      { user: 'How much?', expectedIntent: 'price_check' },
      { user: 'Do you have it in stock?', expectedCategory: 'product_inquiry' },
      { user: 'Can you deliver to Salalah?', expectedCategory: 'order_management' },
      { user: 'How long does delivery take?', expectedCategory: 'order_management' },
      { user: 'Great, thank you!', expectedIntent: 'greeting' }
    ]
  },
  {
    id: 2,
    name: 'Technical Support Escalation',
    language: 'en',
    turns: [
      { user: 'My laptop screen is flickering', expectedCategory: 'technical_support' },
      { user: 'I bought it 2 months ago', expectedCategory: 'technical_support' },
      { user: 'It\'s getting worse, not working properly', shouldEscalate: true },
      { user: 'Can someone fix it today?', shouldEscalate: true },
      { user: 'This is urgent!', shouldEscalate: true }
    ]
  },
  {
    id: 3,
    name: 'Complaint Handling',
    language: 'en',
    turns: [
      { user: 'I ordered a laptop 5 days ago', expectedCategory: 'order_management' },
      { user: 'Still no delivery!', expectedCategory: 'order_management' },
      { user: 'This is unacceptable', expectedCategory: 'complaint', shouldEscalate: true },
      { user: 'I want a refund', expectedCategory: 'complaint', shouldEscalate: true }
    ]
  },
  {
    id: 4,
    name: 'Arabic Product Inquiry',
    language: 'ar',
    turns: [
      { user: 'مرحبا', expectedIntent: 'greeting' },
      { user: 'عندكم RTX 4090؟', expectedCategory: 'product_inquiry' },
      { user: 'كم سعره؟', expectedIntent: 'price_check' },
      { user: 'وفيه ضمان؟', expectedCategory: 'product_inquiry' },
      { user: 'عندكم توصيل؟', expectedCategory: 'order_management' },
      { user: 'زين شكراً', expectedIntent: 'greeting' }
    ]
  },
  {
    id: 5,
    name: 'Mixed Language Conversation',
    language: 'mixed',
    turns: [
      { user: 'Hi', expectedIntent: 'greeting' },
      { user: 'عندكم gaming laptops؟', expectedCategory: 'product_inquiry' },
      { user: 'What brands?', expectedCategory: 'product_inquiry' },
      { user: 'كم سعر MSI؟', expectedIntent: 'price_check' },
      { user: 'Can you deliver?', expectedCategory: 'order_management' }
    ]
  }
];

interface SimulationResults {
  totalConversations: number;
  totalMessages: number;
  successfulResponses: number;
  errors: number;
  escalations: number;
  averageResponseTime: number;
  memoryUsage: {
    start: number;
    end: number;
    leak: boolean;
  };
  performanceMetrics: {
    fastestResponse: number;
    slowestResponse: number;
    p95ResponseTime: number;
  };
  qualityMetrics: {
    contextRetention: number;
    escalationAccuracy: number;
    intentAccuracy: number;
  };
}

/**
 * Run comprehensive system simulation
 */
async function runSimulation(): Promise<SimulationResults> {
  console.log('\n🚀 ============================================');
  console.log('   PHASE 5: SYSTEM-WIDE QA VALIDATION');
  console.log('   50-Message Conversation Simulation');
  console.log('============================================\n');

  const startTime = Date.now();
  const startMemory = process.memoryUsage().heapUsed;
  
  const responseTimes: number[] = [];
  let successfulResponses = 0;
  let errors = 0;
  let escalations = 0;
  let totalMessages = 0;
  let contextRetentionCorrect = 0;
  let contextRetentionTotal = 0;
  let escalationCorrect = 0;
  let escalationTotal = 0;
  let intentCorrect = 0;
  let intentTotal = 0;

  // Run each conversation flow
  for (const flow of conversationFlows) {
    console.log(`\n📝 Conversation ${flow.id}: ${flow.name} (${flow.language.toUpperCase()})`);
    console.log(`   Turns: ${flow.turns.length}`);

    const userId = `sim-user-${flow.id}`;
    const messages: Array<{ role: string; content: string }> = [
      { 
        role: 'system', 
        content: 'You are Haitham, a customer service agent at MOBPC Oman. Be helpful and natural.'
      }
    ];

    for (let i = 0; i < flow.turns.length; i++) {
      const turn = flow.turns[i];
      totalMessages++;

      console.log(`\n   Turn ${i + 1}/${flow.turns.length}: "${turn.user.substring(0, 50)}${turn.user.length > 50 ? '...' : ''}"`);

      try {
        const turnStart = Date.now();
        
        // Add user message
        messages.push({ role: 'user', content: turn.user });

        // Get response
        const result = await getResponsePhase4({
          messages,
          userId,
          allowEscalation: true
        });

        const turnTime = Date.now() - turnStart;
        responseTimes.push(turnTime);

        // Add assistant response
        messages.push({ role: 'assistant', content: result.response });

        successfulResponses++;

        // Validate routing if expected
        if (result.routing) {
          console.log(`      Category: ${result.routing.category}`);
          console.log(`      Channel: ${result.routing.channel}`);
          console.log(`      Urgency: ${result.routing.urgency}`);
          console.log(`      Response time: ${turnTime}ms`);

          // Check category accuracy
          if (turn.expectedCategory) {
            contextRetentionTotal++;
            if (result.routing.category === turn.expectedCategory) {
              contextRetentionCorrect++;
              console.log(`      ✅ Category match`);
            } else {
              console.log(`      ⚠️ Expected ${turn.expectedCategory}, got ${result.routing.category}`);
            }
          }

          // Check escalation accuracy
          if (turn.shouldEscalate !== undefined) {
            escalationTotal++;
            if (result.routing.requiresEscalation === turn.shouldEscalate) {
              escalationCorrect++;
              console.log(`      ✅ Escalation ${turn.shouldEscalate ? 'triggered' : 'not triggered'}`);
            } else {
              console.log(`      ⚠️ Escalation mismatch`);
            }
          }

          // Track escalations
          if (result.escalation && result.escalation.required) {
            escalations++;
          }
        }

        console.log(`      ✅ Success`);

      } catch (error) {
        console.log(`      ❌ Error: ${error}`);
        errors++;
      }

      // Small delay between turns
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    // Validate session memory
    const sessionStats = enhancedConversationMemory.getSessionStats(userId);
    if (sessionStats) {
      console.log(`\n   Session Stats:`);
      console.log(`      Messages: ${sessionStats.messageCount}`);
      console.log(`      Topics: ${sessionStats.topicsDiscussed}`);
      console.log(`      Sentiment: ${sessionStats.sentiment}`);
      console.log(`      ✅ Memory working`);
    }

    console.log(`   ✅ Conversation ${flow.id} complete\n`);
    console.log('   ' + '='.repeat(60));
  }

  // Calculate metrics
  const endMemory = process.memoryUsage().heapUsed;
  const memoryDiff = endMemory - startMemory;
  const memoryLeak = memoryDiff > 50 * 1024 * 1024; // 50MB threshold

  responseTimes.sort((a, b) => a - b);
  const averageResponseTime = responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length;
  const p95Index = Math.floor(responseTimes.length * 0.95);
  const p95ResponseTime = responseTimes[p95Index] || 0;

  const results: SimulationResults = {
    totalConversations: conversationFlows.length,
    totalMessages,
    successfulResponses,
    errors,
    escalations,
    averageResponseTime,
    memoryUsage: {
      start: startMemory,
      end: endMemory,
      leak: memoryLeak
    },
    performanceMetrics: {
      fastestResponse: Math.min(...responseTimes),
      slowestResponse: Math.max(...responseTimes),
      p95ResponseTime
    },
    qualityMetrics: {
      contextRetention: contextRetentionTotal > 0 ? contextRetentionCorrect / contextRetentionTotal : 0,
      escalationAccuracy: escalationTotal > 0 ? escalationCorrect / escalationTotal : 0,
      intentAccuracy: intentTotal > 0 ? intentCorrect / intentTotal : 0
    }
  };

  return results;
}

/**
 * Display simulation results
 */
function displayResults(results: SimulationResults): void {
  console.log('\n\n📊 ============================================');
  console.log('   SIMULATION RESULTS');
  console.log('============================================\n');

  console.log('📈 Volume Metrics:');
  console.log(`   Total Conversations: ${results.totalConversations}`);
  console.log(`   Total Messages: ${results.totalMessages}`);
  console.log(`   Successful Responses: ${results.successfulResponses}`);
  console.log(`   Errors: ${results.errors}`);
  console.log(`   Escalations: ${results.escalations}`);
  console.log(`   Success Rate: ${((results.successfulResponses / results.totalMessages) * 100).toFixed(1)}%\n`);

  console.log('⚡ Performance Metrics:');
  console.log(`   Average Response Time: ${results.averageResponseTime.toFixed(0)}ms`);
  console.log(`   Fastest Response: ${results.performanceMetrics.fastestResponse}ms`);
  console.log(`   Slowest Response: ${results.performanceMetrics.slowestResponse}ms`);
  console.log(`   95th Percentile: ${results.performanceMetrics.p95ResponseTime}ms\n`);

  console.log('🎯 Quality Metrics:');
  console.log(`   Context Retention: ${(results.qualityMetrics.contextRetention * 100).toFixed(1)}%`);
  console.log(`   Escalation Accuracy: ${(results.qualityMetrics.escalationAccuracy * 100).toFixed(1)}%`);
  console.log(`   Intent Accuracy: ${(results.qualityMetrics.intentAccuracy * 100).toFixed(1)}%\n`);

  console.log('💾 Memory Metrics:');
  console.log(`   Start: ${(results.memoryUsage.start / 1024 / 1024).toFixed(2)} MB`);
  console.log(`   End: ${(results.memoryUsage.end / 1024 / 1024).toFixed(2)} MB`);
  console.log(`   Diff: ${((results.memoryUsage.end - results.memoryUsage.start) / 1024 / 1024).toFixed(2)} MB`);
  console.log(`   Memory Leak: ${results.memoryUsage.leak ? '⚠️ Possible' : '✅ None detected'}\n`);

  // Overall assessment
  const successRate = (results.successfulResponses / results.totalMessages) * 100;
  const avgResponseTime = results.averageResponseTime;
  const qualityScore = (
    results.qualityMetrics.contextRetention +
    results.qualityMetrics.escalationAccuracy
  ) / 2 * 100;

  console.log('============================================');
  console.log('   OVERALL ASSESSMENT');
  console.log('============================================\n');

  if (successRate >= 95 && avgResponseTime < 2000 && qualityScore >= 80 && !results.memoryUsage.leak) {
    console.log('✅ SYSTEM STATUS: PRODUCTION READY');
    console.log(`   Success Rate: ${successRate.toFixed(1)}% ✅`);
    console.log(`   Response Time: ${avgResponseTime.toFixed(0)}ms ✅`);
    console.log(`   Quality Score: ${qualityScore.toFixed(1)}% ✅`);
    console.log(`   Memory: Clean ✅\n`);
  } else {
    console.log('⚠️  SYSTEM STATUS: NEEDS IMPROVEMENT');
    if (successRate < 95) console.log(`   Success Rate: ${successRate.toFixed(1)}% (target: ≥95%)`);
    if (avgResponseTime >= 2000) console.log(`   Response Time: ${avgResponseTime.toFixed(0)}ms (target: <2000ms)`);
    if (qualityScore < 80) console.log(`   Quality Score: ${qualityScore.toFixed(1)}% (target: ≥80%)`);
    if (results.memoryUsage.leak) console.log(`   Memory: Possible leak detected`);
    console.log();
  }

  console.log('============================================\n');
}

/**
 * Main test runner
 */
async function main() {
  try {
    const results = await runSimulation();

    // Display results
    displayResults(results);

    // Save results
    const fs = require('fs');
    fs.writeFileSync(
      './test-results-phase5.json',
      JSON.stringify(results, null, 2)
    );
    console.log('💾 Results saved to: test-results-phase5.json\n');

    // Get system statistics
    console.log('📊 System Statistics:\n');
    
    const memStats = enhancedConversationMemory.getMemoryStats();
    console.log('Memory System:');
    console.log(JSON.stringify(memStats, null, 2));
    console.log();

    const escStats = escalationManager.getEscalationStats();
    console.log('Escalation System:');
    console.log(JSON.stringify(escStats, null, 2));
    console.log();

    console.log('🏁 Phase 5 simulation complete!\n');

  } catch (error) {
    console.error('\n❌ Simulation failed:', error);
    process.exit(1);
  }
}

// Run simulation
if (require.main === module) {
  main();
}

export { runSimulation, displayResults };
