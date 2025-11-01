/**
 * Arabic Support Fix Validation
 * 
 * Tests the bilingual tokenizer and Arabic KB matching
 */

import bilingualTokenizer from './util/bilingualTokenizer';
import knowledgeBaseLoader from './util/knowledgeBaseLoader';
import intelligentResponseGenerator from './util/intelligentResponseGenerator';

interface ArabicTest {
  id: number;
  query: string;
  expectedMatch: boolean;
  expectedTopic: string;
  description: string;
}

const arabicTests: ArabicTest[] = [
  {
    id: 1,
    query: 'تقدرون تجمعون لي كمبيوتر؟',
    expectedMatch: true,
    expectedTopic: 'custom PC',
    description: 'Custom PC build inquiry in Arabic'
  },
  {
    id: 2,
    query: 'ما هي ساعات العمل؟',
    expectedMatch: true,
    expectedTopic: 'store hours',
    description: 'Store hours inquiry in Arabic'
  },
  {
    id: 3,
    query: 'عندكم توصيل؟',
    expectedMatch: true,
    expectedTopic: 'delivery',
    description: 'Delivery inquiry in Arabic'
  },
  {
    id: 4,
    query: 'كيف أتواصل معكم؟',
    expectedMatch: true,
    expectedTopic: 'contact',
    description: 'Contact information in Arabic'
  },
  {
    id: 5,
    query: 'ما هو الضمان؟',
    expectedMatch: true,
    expectedTopic: 'warranty',
    description: 'Warranty inquiry in Arabic'
  },
  {
    id: 6,
    query: 'أين فرع الخوير؟',
    expectedMatch: true,
    expectedTopic: 'branch location',
    description: 'Branch location in Arabic'
  },
  {
    id: 7,
    query: 'كيف أدفع؟',
    expectedMatch: true,
    expectedTopic: 'payment',
    description: 'Payment methods in Arabic'
  }
];

/**
 * Test bilingual tokenizer
 */
async function testTokenizer(): Promise<void> {
  console.log('\n🧪 === TESTING BILINGUAL TOKENIZER ===\n');

  const testCases = [
    {
      text: 'عندكم توصيل؟',
      language: 'Arabic',
      expectedTokens: ['عندكم', 'توصيل']
    },
    {
      text: 'What is your warranty policy?',
      language: 'English',
      expectedTokens: ['what', 'warranty', 'policy']
    },
    {
      text: 'تقدرون تجمعون لي كمبيوتر gaming؟',
      language: 'Mixed',
      expectedTokens: ['تقدرون', 'تجمعون', 'كمبيوتر', 'gaming']
    }
  ];

  let passed = 0;
  let failed = 0;

  for (const testCase of testCases) {
    const tokens = bilingualTokenizer.tokenize(testCase.text);
    
    console.log(`📝 ${testCase.language}: "${testCase.text}"`);
    console.log(`   Tokens (${tokens.length}): ${tokens.slice(0, 15).join(', ')}`);
    
    // Check if expected tokens are present
    const hasExpectedTokens = testCase.expectedTokens.some(expected => 
      tokens.some(token => token.includes(expected) || expected.includes(token))
    );

    if (hasExpectedTokens) {
      console.log('   ✅ PASS - Expected tokens found\n');
      passed++;
    } else {
      console.log('   ❌ FAIL - Expected tokens missing\n');
      failed++;
    }
  }

  console.log(`📊 Tokenizer Test Summary: ${passed}/${testCases.length} passed\n`);
}

/**
 * Test Arabic KB matching
 */
async function testArabicKBMatching(): Promise<void> {
  console.log('\n🔍 === TESTING ARABIC KB MATCHING ===\n');

  // Initialize KB
  console.log('📚 Loading knowledge base...');
  await knowledgeBaseLoader.loadAll();
  console.log('✅ Knowledge base loaded\n');

  let passed = 0;
  let failed = 0;
  const results: any[] = [];

  for (const test of arabicTests) {
    console.log(`\n📝 Test ${test.id}: ${test.description}`);
    console.log(`   Query: "${test.query}"`);

    try {
      const response = await intelligentResponseGenerator.generateResponse(test.query);

      const isKBMatch = response.source === 'knowledge_base';
      const hasConfidence = response.confidence > 0;

      console.log(`   Source: ${response.source}`);
      console.log(`   Confidence: ${(response.confidence * 100).toFixed(1)}%`);

      if (response.traceback.matchedKBItem) {
        console.log(`   Matched: "${response.traceback.matchedKBItem.question}"`);
      }

      if (test.expectedMatch && isKBMatch && hasConfidence) {
        console.log('   ✅ PASS - KB match found with confidence');
        passed++;
        results.push({
          id: test.id,
          status: 'PASS',
          query: test.query,
          confidence: response.confidence,
          matched: response.traceback.matchedKBItem?.question
        });
      } else if (!test.expectedMatch && !isKBMatch) {
        console.log('   ✅ PASS - No match as expected');
        passed++;
        results.push({
          id: test.id,
          status: 'PASS',
          query: test.query
        });
      } else {
        console.log('   ❌ FAIL - Expected KB match but got none or vice versa');
        failed++;
        results.push({
          id: test.id,
          status: 'FAIL',
          query: test.query,
          expected: test.expectedMatch,
          got: isKBMatch
        });
      }

    } catch (error) {
      console.log('   ❌ FAIL - Error during search');
      console.error(error);
      failed++;
      results.push({
        id: test.id,
        status: 'FAIL',
        query: test.query,
        error: String(error)
      });
    }
  }

  console.log('\n\n📊 ============================================');
  console.log('   ARABIC SUPPORT FIX - TEST SUMMARY');
  console.log('============================================');
  console.log(`   Total Tests: ${arabicTests.length}`);
  console.log(`   ✅ Passed: ${passed}`);
  console.log(`   ❌ Failed: ${failed}`);
  console.log(`   Success Rate: ${((passed / arabicTests.length) * 100).toFixed(1)}%`);
  console.log('============================================\n');

  // Save results
  const fs = require('fs');
  fs.writeFileSync(
    './test-results-arabic-fix.json',
    JSON.stringify({ 
      results, 
      summary: { 
        total: arabicTests.length,
        passed, 
        failed, 
        successRate: (passed / arabicTests.length) * 100 
      } 
    }, null, 2)
  );
  console.log('💾 Results saved to: test-results-arabic-fix.json\n');

  // Target check
  const successRate = (passed / arabicTests.length) * 100;
  if (successRate >= 85) {
    console.log('🎉 ARABIC SUPPORT FIX: ✅ SUCCESS');
    console.log(`   Arabic KB matching working at ${successRate.toFixed(1)}%!\n`);
  } else {
    console.log('⚠️  ARABIC SUPPORT FIX: ❌ NEEDS MORE WORK');
    console.log(`   Target: ≥85%, Achieved: ${successRate.toFixed(1)}%\n`);
  }
}

/**
 * Compare tokenization: Before vs After
 */
async function compareTokenization(): Promise<void> {
  console.log('\n🔬 === TOKENIZATION COMPARISON ===\n');

  const natural = require('natural');
  const oldTokenizer = new natural.WordTokenizer();

  const arabicSamples = [
    'عندكم توصيل؟',
    'ما هي ساعات العمل؟',
    'تقدرون تجمعون كمبيوتر؟'
  ];

  for (const sample of arabicSamples) {
    console.log(`Text: "${sample}"`);
    
    const oldTokens = oldTokenizer.tokenize(sample) || [];
    console.log(`   ❌ Old (WordTokenizer): ${oldTokens.length} tokens`);
    console.log(`      ${oldTokens.join(', ')}`);
    
    const newTokens = bilingualTokenizer.tokenize(sample);
    console.log(`   ✅ New (BilingualTokenizer): ${newTokens.length} tokens`);
    console.log(`      ${newTokens.slice(0, 10).join(', ')}`);
    
    console.log();
  }
}

/**
 * Main test runner
 */
async function main() {
  console.log('\n🚀 ============================================');
  console.log('   ARABIC SUPPORT FIX - VALIDATION');
  console.log('   Testing bilingual tokenization & KB matching');
  console.log('============================================\n');

  try {
    // Test 1: Tokenizer
    await testTokenizer();

    // Test 2: Tokenization comparison
    await compareTokenization();

    // Test 3: Arabic KB matching
    await testArabicKBMatching();

    console.log('\n🏁 All Arabic support tests complete!\n');

  } catch (error) {
    console.error('\n❌ Test execution failed:', error);
    process.exit(1);
  }
}

// Run tests
if (require.main === module) {
  main();
}

export { testTokenizer, testArabicKBMatching, compareTokenization };
