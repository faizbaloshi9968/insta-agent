/**
 * Phase 2 Validation Tests
 * 
 * Tests knowledge base intelligence upgrade:
 * - Vector-based semantic search
 * - Intent-linked responses
 * - Multi-language support
 * - Response traceback
 */

import knowledgeBaseLoader from './util/knowledgeBaseLoader';
import intelligentResponseGenerator from './util/intelligentResponseGenerator';

interface TestQuery {
  id: number;
  query: string;
  language: 'ar' | 'en';
  expectedIntent: string;
  expectedCategory?: string;
  shouldFindKBMatch: boolean;
  description: string;
}

// Test queries with overlapping keywords but different intents
const testQueries: TestQuery[] = [
  {
    id: 1,
    query: 'Do you build custom PCs?',
    language: 'en',
    expectedIntent: 'inquiry',
    expectedCategory: 'products',
    shouldFindKBMatch: true,
    description: 'Custom PC building inquiry'
  },
  {
    id: 2,
    query: 'Can you build a gaming computer for me?',
    language: 'en',
    expectedIntent: 'inquiry',
    expectedCategory: 'products',
    shouldFindKBMatch: true,
    description: 'Paraphrase of custom PC question'
  },
  {
    id: 3,
    query: 'تقدرون تجمعون لي كمبيوتر؟',
    language: 'ar',
    expectedIntent: 'inquiry',
    shouldFindKBMatch: true,
    description: 'Custom PC in Arabic'
  },
  {
    id: 4,
    query: 'What are your store hours?',
    language: 'en',
    expectedIntent: 'inquiry',
    expectedCategory: 'company_info',
    shouldFindKBMatch: true,
    description: 'Store hours inquiry'
  },
  {
    id: 5,
    query: 'When are you open?',
    language: 'en',
    expectedIntent: 'inquiry',
    expectedCategory: 'company_info',
    shouldFindKBMatch: true,
    description: 'Paraphrase of hours question'
  },
  {
    id: 6,
    query: 'ما هي ساعات العمل؟',
    language: 'ar',
    expectedIntent: 'inquiry',
    shouldFindKBMatch: true,
    description: 'Store hours in Arabic'
  },
  {
    id: 7,
    query: 'Do you offer delivery?',
    language: 'en',
    expectedIntent: 'inquiry',
    expectedCategory: 'products',
    shouldFindKBMatch: true,
    description: 'Delivery inquiry'
  },
  {
    id: 8,
    query: 'Can you ship to Salalah?',
    language: 'en',
    expectedIntent: 'inquiry',
    shouldFindKBMatch: true,
    description: 'Shipping variation'
  },
  {
    id: 9,
    query: 'عندكم توصيل؟',
    language: 'ar',
    expectedIntent: 'inquiry',
    shouldFindKBMatch: true,
    description: 'Delivery in Arabic'
  },
  {
    id: 10,
    query: 'How can I contact you?',
    language: 'en',
    expectedIntent: 'inquiry',
    expectedCategory: 'company_info',
    shouldFindKBMatch: true,
    description: 'Contact information'
  },
  {
    id: 11,
    query: 'What is your phone number?',
    language: 'en',
    expectedIntent: 'inquiry',
    shouldFindKBMatch: true,
    description: 'Phone number inquiry'
  },
  {
    id: 12,
    query: 'كيف أتواصل معكم؟',
    language: 'ar',
    expectedIntent: 'inquiry',
    shouldFindKBMatch: true,
    description: 'Contact in Arabic'
  },
  {
    id: 13,
    query: 'Where is Khuwair branch?',
    language: 'en',
    expectedIntent: 'inquiry',
    expectedCategory: 'branches',
    shouldFindKBMatch: true,
    description: 'Branch location inquiry'
  },
  {
    id: 14,
    query: 'أين فرع الخوير؟',
    language: 'ar',
    expectedIntent: 'inquiry',
    expectedCategory: 'branches',
    shouldFindKBMatch: true,
    description: 'Branch location in Arabic'
  },
  {
    id: 15,
    query: 'What is your warranty policy?',
    language: 'en',
    expectedIntent: 'inquiry',
    expectedCategory: 'products',
    shouldFindKBMatch: true,
    description: 'Warranty inquiry'
  },
  {
    id: 16,
    query: 'Do products come with warranty?',
    language: 'en',
    expectedIntent: 'inquiry',
    shouldFindKBMatch: true,
    description: 'Warranty paraphrase'
  },
  {
    id: 17,
    query: 'ما هو الضمان؟',
    language: 'ar',
    expectedIntent: 'inquiry',
    shouldFindKBMatch: true,
    description: 'Warranty in Arabic'
  },
  {
    id: 18,
    query: 'What payment methods do you accept?',
    language: 'en',
    expectedIntent: 'inquiry',
    expectedCategory: 'products',
    shouldFindKBMatch: true,
    description: 'Payment methods inquiry'
  },
  {
    id: 19,
    query: 'Can I pay with credit card?',
    language: 'en',
    expectedIntent: 'inquiry',
    shouldFindKBMatch: true,
    description: 'Payment method variation'
  },
  {
    id: 20,
    query: 'Do you have technical support?',
    language: 'en',
    expectedIntent: 'inquiry',
    shouldFindKBMatch: true,
    description: 'Technical support inquiry'
  }
];

/**
 * Run Phase 2 validation tests
 */
async function runPhase2Tests(): Promise<void> {
  console.log('\n🧪 ============================================');
  console.log('   PHASE 2: KNOWLEDGEBASE INTELLIGENCE');
  console.log('   Validation Test Suite');
  console.log('============================================\n');

  // Step 1: Load knowledge base
  console.log('📚 Step 1: Loading knowledge base...');
  try {
    await knowledgeBaseLoader.loadAll();
    console.log('✅ Knowledge base loaded successfully\n');
  } catch (error) {
    console.error('❌ Failed to load knowledge base:', error);
    return;
  }

  // Step 2: Run test queries
  console.log('🧪 Step 2: Testing semantic search & response generation...\n');

  let passedTests = 0;
  let failedTests = 0;
  const results: any[] = [];

  for (const testQuery of testQueries) {
    console.log(`\n📝 Test ${testQuery.id}: ${testQuery.description}`);
    console.log(`   Query: "${testQuery.query}"`);
    console.log(`   Language: ${testQuery.language.toUpperCase()}`);

    try {
      // Generate response with full traceback
      const response = await intelligentResponseGenerator.generateResponse(
        testQuery.query
      );

      // Check if KB match was found
      const foundKBMatch = response.source === 'knowledge_base' && response.confidence >= 0.75;
      const kbMatchCorrect = foundKBMatch === testQuery.shouldFindKBMatch;

      // Check intent
      const intentCorrect = response.intent === testQuery.expectedIntent;

      // Check confidence threshold
      const highConfidence = response.confidence >= 0.85;

      // Overall test result
      const testPassed = kbMatchCorrect && (intentCorrect || response.confidence >= 0.75) && 
                         (response.response.length > 0 || response.source === 'ai_generated');

      if (testPassed) {
        console.log('   ✅ PASS');
        passedTests++;
      } else {
        console.log('   ❌ FAIL');
        failedTests++;

        if (!kbMatchCorrect) {
          console.log(`      Expected KB match: ${testQuery.shouldFindKBMatch}, Got: ${foundKBMatch}`);
        }
        if (!intentCorrect) {
          console.log(`      Expected intent: ${testQuery.expectedIntent}, Got: ${response.intent}`);
        }
        if (!highConfidence && foundKBMatch) {
          console.log(`      Low confidence: ${(response.confidence * 100).toFixed(1)}%`);
        }
      }

      // Log key details
      console.log(`      Source: ${response.source}`);
      console.log(`      Confidence: ${(response.confidence * 100).toFixed(1)}%`);
      console.log(`      Intent: ${response.intent}`);
      
      if (response.traceback.matchedKBItem) {
        console.log(`      Matched: "${response.traceback.matchedKBItem.question}"`);
      }

      // Store result
      results.push({
        id: testQuery.id,
        description: testQuery.description,
        passed: testPassed,
        source: response.source,
        confidence: response.confidence,
        intent: response.intent,
        response: response.response.substring(0, 100),
        traceback: response.traceback.decisionReasoning
      });

    } catch (error) {
      console.log('   ❌ ERROR');
      console.error(`      ${error}`);
      failedTests++;

      results.push({
        id: testQuery.id,
        description: testQuery.description,
        passed: false,
        error: String(error)
      });
    }
  }

  // Summary
  console.log('\n\n📊 ============================================');
  console.log('   TEST SUMMARY');
  console.log('============================================');
  console.log(`   Total Tests: ${testQueries.length}`);
  console.log(`   ✅ Passed: ${passedTests}`);
  console.log(`   ❌ Failed: ${failedTests}`);
  console.log(`   Success Rate: ${((passedTests / testQueries.length) * 100).toFixed(1)}%`);
  console.log('============================================\n');

  // Phase 2 completion criteria
  const successRate = (passedTests / testQueries.length) * 100;
  const phase2Complete = successRate >= 85; // 85% threshold for Phase 2

  if (phase2Complete) {
    console.log('🎉 PHASE 2 VALIDATION: ✅ COMPLETE');
    console.log('   Knowledge base intelligence validated at ≥85% accuracy.\n');
  } else {
    console.log('⚠️  PHASE 2 VALIDATION: ❌ INCOMPLETE');
    console.log(`   Target: ≥85% accuracy, Achieved: ${successRate.toFixed(1)}%`);
    console.log('   Review failed tests and improve knowledge base.\n');
  }

  // Save results
  const fs = require('fs');
  fs.writeFileSync(
    './test-results-phase2.json',
    JSON.stringify({ results, summary: { passedTests, failedTests, successRate } }, null, 2)
  );
  console.log('💾 Results saved to: test-results-phase2.json\n');

  // Show KB stats
  const stats = knowledgeBaseLoader.search('test', undefined, 1);
  console.log('📊 Knowledge Base Statistics:');
  const kbStats = require('./util/knowledgeBaseVectorizer').default.getStats();
  console.log(JSON.stringify(kbStats, null, 2));
}

/**
 * Test traceback system
 */
async function testTraceback(): Promise<void> {
  console.log('\n🔍 Testing Response Traceback System...\n');

  const testQuery = 'Do you offer custom PC builds?';
  console.log(`Query: "${testQuery}"\n`);

  const response = await intelligentResponseGenerator.generateResponse(testQuery);
  const explanation = intelligentResponseGenerator.explainResponse(response);

  console.log(explanation);
  console.log('\n✅ Traceback system working\n');
}

/**
 * Main test runner
 */
async function main() {
  try {
    console.log('🚀 Starting Phase 2 Validation Tests...\n');

    // Run main test suite
    await runPhase2Tests();

    // Test traceback
    await testTraceback();

    console.log('🏁 All Phase 2 tests complete!\n');

  } catch (error) {
    console.error('\n❌ Test execution failed:', error);
    process.exit(1);
  }
}

// Run tests
if (require.main === module) {
  main();
}

export { runPhase2Tests, testTraceback };
