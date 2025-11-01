/**
 * Phase 4 Validation Tests
 * 
 * Tests smart routing and escalation:
 * - 7+ routing categories
 * - Escalation triggers
 * - Priority detection
 * - Channel assignment
 * - Handoff messages
 */

import smartRouter from './util/smartRouter';
import escalationManager from './util/escalationManager';

interface RoutingTest {
  id: number;
  query: string;
  context: any;
  expectedCategory: string;
  expectedChannel?: string;
  expectedUrgency?: string;
  expectEscalation?: boolean;
  description: string;
}

const routingTests: RoutingTest[] = [
  {
    id: 1,
    query: 'What are your store hours?',
    context: { kbConfidence: 2.5, confidence: 0.9 },
    expectedCategory: 'simple_faq',
    expectedChannel: 'ai_direct',
    expectedUrgency: 'low',
    expectEscalation: false,
    description: 'Simple FAQ with high KB confidence'
  },
  {
    id: 2,
    query: 'Do you have RTX 4090 in stock?',
    context: { confidence: 0.8 },
    expectedCategory: 'product_inquiry',
    expectedChannel: 'ai_direct',
    expectedUrgency: 'low',
    expectEscalation: false,
    description: 'Product availability inquiry'
  },
  {
    id: 3,
    query: 'My laptop is not working at all!',
    context: { confidence: 0.7, tone: 'frustrated' },
    expectedCategory: 'technical_support',
    expectedChannel: 'human_priority',
    expectedUrgency: 'high',
    expectEscalation: true,
    description: 'Technical issue with frustration'
  },
  {
    id: 4,
    query: 'URGENT! I need this fixed NOW!',
    context: { confidence: 0.6 },
    expectedCategory: 'urgent_issue',
    expectedChannel: 'human_priority',
    expectedUrgency: 'critical',
    expectEscalation: true,
    description: 'Critical urgency with explicit keywords'
  },
  {
    id: 5,
    query: 'This is unacceptable! Worst service ever!',
    context: { confidence: 0.7, tone: 'angry' },
    expectedCategory: 'complaint',
    expectedChannel: 'human_priority',
    expectedUrgency: 'high',
    expectEscalation: true,
    description: 'Customer complaint with angry tone'
  },
  {
    id: 6,
    query: 'I need advice on building a gaming setup for my son. What would you recommend considering he plays competitive games and I have a budget around 2000 OMR?',
    context: { confidence: 0.6 },
    expectedCategory: 'sales_consultation',
    expectedChannel: 'human_queue',
    expectedUrgency: 'low',
    expectEscalation: true,
    description: 'Complex sales consultation'
  },
  {
    id: 7,
    query: 'Where is my order? I ordered 3 days ago.',
    context: { confidence: 0.7 },
    expectedCategory: 'order_management',
    expectedChannel: 'ai_assisted',
    expectedUrgency: 'medium',
    expectEscalation: false,
    description: 'Order tracking inquiry'
  },
  {
    id: 8,
    query: 'Hi there!',
    context: { intent: 'greeting', confidence: 0.9 },
    expectedCategory: 'general_chat',
    expectedChannel: 'ai_direct',
    expectedUrgency: 'low',
    expectEscalation: false,
    description: 'Simple greeting'
  },
  {
    id: 9,
    query: 'عاجل! الجهاز خربان',
    context: { confidence: 0.7 },
    expectedCategory: 'urgent_issue',
    expectedChannel: 'human_priority',
    expectedUrgency: 'critical',
    expectEscalation: true,
    description: 'Urgent technical issue in Arabic'
  },
  {
    id: 10,
    query: 'Can you help me fix the screen error?',
    context: { confidence: 0.6, conversationLength: 5 },
    expectedCategory: 'technical_support',
    expectedChannel: 'ai_assisted',
    expectedUrgency: 'medium',
    expectEscalation: false,
    description: 'Technical support with context'
  }
];

/**
 * Run Phase 4 routing tests
 */
async function runPhase4Tests(): Promise<void> {
  console.log('\n🧪 ============================================');
  console.log('   PHASE 4: SMART ROUTING & ESCALATION');
  console.log('   Validation Test Suite');
  console.log('============================================\n');

  let passedTests = 0;
  let failedTests = 0;
  const results: any[] = [];

  for (const test of routingTests) {
    console.log(`\n📝 Test ${test.id}: ${test.description}`);
    console.log(`   Query: "${test.query}"`);

    try {
      const decision = await smartRouter.route(test.query, test.context);

      console.log(`   Category: ${decision.category}`);
      console.log(`   Channel: ${decision.channel}`);
      console.log(`   Urgency: ${decision.urgency}`);
      console.log(`   Escalation: ${decision.requiresEscalation ? 'Yes' : 'No'}`);
      console.log(`   Confidence: ${(decision.confidence * 100).toFixed(1)}%`);

      // Validate category
      const categoryMatch = decision.category === test.expectedCategory;
      
      // Validate channel (if specified)
      const channelMatch = !test.expectedChannel || 
                           decision.channel === test.expectedChannel;

      // Validate urgency (if specified)
      const urgencyMatch = !test.expectedUrgency || 
                           decision.urgency === test.expectedUrgency;

      // Validate escalation (if specified)
      const escalationMatch = test.expectEscalation === undefined || 
                              decision.requiresEscalation === test.expectEscalation;

      const passed = categoryMatch && channelMatch && urgencyMatch && escalationMatch;

      if (passed) {
        console.log('   ✅ PASS');
        passedTests++;
        results.push({
          id: test.id,
          status: 'PASS',
          query: test.query,
          decision
        });
      } else {
        console.log('   ❌ FAIL');
        if (!categoryMatch) console.log(`      Expected category: ${test.expectedCategory}, Got: ${decision.category}`);
        if (!channelMatch) console.log(`      Expected channel: ${test.expectedChannel}, Got: ${decision.channel}`);
        if (!urgencyMatch) console.log(`      Expected urgency: ${test.expectedUrgency}, Got: ${decision.urgency}`);
        if (!escalationMatch) console.log(`      Expected escalation: ${test.expectEscalation}, Got: ${decision.requiresEscalation}`);
        
        failedTests++;
        results.push({
          id: test.id,
          status: 'FAIL',
          query: test.query,
          expected: {
            category: test.expectedCategory,
            channel: test.expectedChannel,
            urgency: test.expectedUrgency,
            escalation: test.expectEscalation
          },
          got: decision
        });
      }

    } catch (error) {
      console.log('   ❌ FAIL - Error during routing');
      console.error(error);
      failedTests++;
      results.push({
        id: test.id,
        status: 'FAIL',
        query: test.query,
        error: String(error)
      });
    }
  }

  // Test escalation handoff messages
  console.log('\n\n📞 Testing Escalation Handoff Messages...\n');
  const testEscalations = await testEscalationHandoff();

  // Summary
  const totalTests = routingTests.length;
  console.log('\n\n📊 ============================================');
  console.log('   TEST SUMMARY');
  console.log('============================================');
  console.log(`   Total Tests: ${totalTests}`);
  console.log(`   ✅ Passed: ${passedTests}`);
  console.log(`   ❌ Failed: ${failedTests}`);
  console.log(`   Success Rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`);
  console.log('============================================\n');

  // Phase 4 completion criteria
  const successRate = (passedTests / totalTests) * 100;
  const phase4Complete = successRate >= 80;

  if (phase4Complete) {
    console.log('🎉 PHASE 4 VALIDATION: ✅ COMPLETE');
    console.log(`   Smart routing validated at ${successRate.toFixed(1)}% accuracy.\n`);
  } else {
    console.log('⚠️  PHASE 4 VALIDATION: ❌ INCOMPLETE');
    console.log(`   Target: ≥80% accuracy, Achieved: ${successRate.toFixed(1)}%\n`);
  }

  // Save results
  const fs = require('fs');
  fs.writeFileSync(
    './test-results-phase4.json',
    JSON.stringify({ 
      routingTests: results,
      escalationTests: testEscalations,
      summary: { passedTests, failedTests, successRate } 
    }, null, 2)
  );
  console.log('💾 Results saved to: test-results-phase4.json\n');

  // Show routing statistics
  const allDecisions = results
    .filter(r => r.decision)
    .map(r => r.decision);
  
  if (allDecisions.length > 0) {
    const stats = smartRouter.getRoutingStats(allDecisions);
    console.log('📊 Routing Statistics:');
    console.log(`   By Category: ${JSON.stringify(stats.byCategory, null, 2)}`);
    console.log(`   By Channel: ${JSON.stringify(stats.byChannel, null, 2)}`);
    console.log(`   By Urgency: ${JSON.stringify(stats.byUrgency, null, 2)}`);
    console.log(`   Escalation Rate: ${(stats.escalationRate * 100).toFixed(1)}%`);
    console.log(`   Avg Handling Time: ${stats.averageHandlingTime.toFixed(1)}s\n`);
  }
}

/**
 * Test escalation handoff messages
 */
async function testEscalationHandoff(): Promise<any[]> {
  const results: any[] = [];

  const escalationScenarios = [
    {
      category: 'complaint',
      urgency: 'high',
      language: 'en',
      description: 'High priority complaint in English'
    },
    {
      category: 'technical_support',
      urgency: 'critical',
      language: 'ar',
      description: 'Critical technical issue in Arabic'
    },
    {
      category: 'sales_consultation',
      urgency: 'medium',
      language: 'en',
      description: 'Complex sales consultation'
    }
  ];

  for (const scenario of escalationScenarios) {
    console.log(`\n📝 Escalation Test: ${scenario.description}`);
    
    try {
      const routingDecision = {
        category: scenario.category as any,
        channel: 'human_priority' as any,
        confidence: 0.8,
        urgency: scenario.urgency as any,
        reasoning: `Test scenario: ${scenario.description}`,
        suggestedAction: 'Test action',
        requiresEscalation: true,
        estimatedHandlingTime: 30
      };

      const handoff = await escalationManager.createEscalation(
        `test-user-${Date.now()}`,
        routingDecision,
        scenario.description
      );

      console.log(`   Priority: ${handoff.priority}`);
      console.log(`   Customer Message Preview: "${handoff.toCustomer.substring(0, 80)}..."`);
      console.log(`   Agent Briefing Length: ${handoff.toAgent.length} chars`);
      console.log(`   Suggested Actions: ${handoff.suggestedActions.length} items`);
      console.log('   ✅ Handoff messages generated successfully');

      results.push({
        scenario: scenario.description,
        status: 'PASS',
        handoff
      });

    } catch (error) {
      console.log('   ❌ Failed to generate handoff messages');
      console.error(error);
      results.push({
        scenario: scenario.description,
        status: 'FAIL',
        error: String(error)
      });
    }
  }

  return results;
}

/**
 * Main test runner
 */
async function main() {
  try {
    console.log('\n🚀 Starting Phase 4 Validation Tests...\n');

    // Run routing tests
    await runPhase4Tests();

    // Get escalation stats
    console.log('\n📊 Escalation Statistics:');
    const stats = escalationManager.getEscalationStats();
    console.log(JSON.stringify(stats, null, 2));

    console.log('\n🏁 All Phase 4 tests complete!\n');

  } catch (error) {
    console.error('\n❌ Test execution failed:', error);
    process.exit(1);
  }
}

// Run tests
if (require.main === module) {
  main();
}

export { runPhase4Tests, testEscalationHandoff };
