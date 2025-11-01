/**
 * Phase 1 Validation Tests
 * 
 * Tests semantic understanding, intent classification, and confidence evaluation
 * to ensure the bot no longer gives literal or repetitive responses.
 */

import enhancedNLPPipeline from './util/enhancedNLPPipeline';
import intentClassifier from './util/intentClassifier';
import semanticAnalyzer from './util/semanticAnalyzerSimple'; // Using proven algorithms
import confidenceEvaluator from './util/confidenceEvaluator';

interface TestCase {
  id: number;
  message: string;
  language: 'ar' | 'en';
  conversationHistory?: string[];
  expectedIntent: string;
  expectedTone?: string;
  shouldDetectImplicitMeaning?: boolean;
  description: string;
}

// Test cases covering indirect, ironic, and complex messages
const testCases: TestCase[] = [
  // Arabic indirect messages
  {
    id: 1,
    message: 'وفرع السيب؟',
    language: 'ar',
    conversationHistory: ['عندكم RTX 4090 في فرع الخوير؟'],
    expectedIntent: 'follow_up',
    shouldDetectImplicitMeaning: true,
    description: 'Short follow-up asking about same product in different branch'
  },
  {
    id: 2,
    message: 'ماذا عن صحار؟',
    language: 'ar',
    conversationHistory: ['كم سعر اللابتوب في الخوير؟'],
    expectedIntent: 'follow_up',
    shouldDetectImplicitMeaning: true,
    description: 'Implicit reference to previous product in new location'
  },
  {
    id: 3,
    message: 'مكتوب في إنستكم عندكم تنظيف',
    language: 'ar',
    expectedIntent: 'clarification',
    description: 'Contradicting or questioning information from social media'
  },
  {
    id: 4,
    message: 'صح صح، أكيد متوفر',
    language: 'ar',
    conversationHistory: ['للأسف هذا المنتج غير متوفر'],
    expectedIntent: 'sarcasm',
    expectedTone: 'sarcastic',
    description: 'Sarcastic response to unavailability'
  },
  {
    id: 5,
    message: 'يعني ما عندكم؟',
    language: 'ar',
    conversationHistory: ['نحن نبحث عن هذا المنتج'],
    expectedIntent: 'clarification',
    shouldDetectImplicitMeaning: true,
    description: 'Seeking clarification about availability'
  },

  // English indirect messages
  {
    id: 6,
    message: 'What about Barka branch?',
    language: 'en',
    conversationHistory: ['Do you have gaming mice in Khuwair?'],
    expectedIntent: 'follow_up',
    shouldDetectImplicitMeaning: true,
    description: 'Follow-up about different branch for same product'
  },
  {
    id: 7,
    message: 'And the price?',
    language: 'en',
    conversationHistory: ['Yes, we have it available'],
    expectedIntent: 'follow_up',
    shouldDetectImplicitMeaning: true,
    description: 'Short follow-up asking for price after availability'
  },
  {
    id: 8,
    message: 'Yeah right, very helpful',
    language: 'en',
    conversationHistory: ['Sorry, I cannot help with that'],
    expectedIntent: 'sarcasm',
    expectedTone: 'sarcastic',
    description: 'Sarcastic response to unhelpful answer'
  },
  {
    id: 9,
    message: 'But you said it was available',
    language: 'en',
    conversationHistory: ['This product is out of stock'],
    expectedIntent: 'contradiction',
    description: 'Contradiction with previous statement'
  },
  {
    id: 10,
    message: 'What do you mean by that?',
    language: 'en',
    conversationHistory: ['We can order it for you'],
    expectedIntent: 'clarification',
    description: 'Requesting explanation of previous response'
  },

  // Complex queries
  {
    id: 11,
    message: 'عندكم RTX 4090 في السيب؟',
    language: 'ar',
    expectedIntent: 'availability_check',
    shouldDetectImplicitMeaning: false,
    description: 'Direct product availability question'
  },
  {
    id: 12,
    message: 'كم سعره؟',
    language: 'ar',
    conversationHistory: ['نعم، متوفر عندنا RTX 4090'],
    expectedIntent: 'price_check',
    shouldDetectImplicitMeaning: true,
    description: 'Price follow-up with implicit reference'
  },
  {
    id: 13,
    message: 'طيب والتوصيل؟',
    language: 'ar',
    conversationHistory: ['السعر 500 ريال'],
    expectedIntent: 'follow_up',
    shouldDetectImplicitMeaning: true,
    description: 'Asking about delivery after discussing price'
  },

  // Frustration/complaint detection
  {
    id: 14,
    message: 'ليش دايم ما عندكم شي!!',
    language: 'ar',
    expectedIntent: 'complaint',
    expectedTone: 'frustrated',
    description: 'Frustrated complaint about stock'
  },
  {
    id: 15,
    message: 'This is the third time you say out of stock!',
    language: 'en',
    expectedIntent: 'complaint',
    expectedTone: 'frustrated',
    description: 'English frustration about repeated unavailability'
  }
];

/**
 * Run all Phase 1 validation tests
 */
async function runPhase1Tests(): Promise<void> {
  console.log('\n🧪 ============================================');
  console.log('   PHASE 1: LITERAL INTERPRETATION FIX');
  console.log('   Validation Test Suite');
  console.log('============================================\n');

  let passedTests = 0;
  let failedTests = 0;
  const results: any[] = [];

  for (const testCase of testCases) {
    console.log(`\n📝 Test ${testCase.id}: ${testCase.description}`);
    console.log(`   Message: "${testCase.message}"`);
    console.log(`   Language: ${testCase.language.toUpperCase()}`);

    try {
      // Run NLP pipeline
      const analysis = await enhancedNLPPipeline.process({
        message: testCase.message,
        userId: `test-user-${testCase.id}`,
        conversationHistory: testCase.conversationHistory?.map(msg => ({
          role: 'user',
          content: msg
        })) || [],
        previousResponses: []
      });

      // Validate intent
      const intentMatch = analysis.intent.primary === testCase.expectedIntent;
      const intentConfidence = analysis.intent.confidence;

      // Validate semantic understanding
      const semanticMatch = testCase.shouldDetectImplicitMeaning !== undefined
        ? analysis.semantic.hasImplicitReference === testCase.shouldDetectImplicitMeaning
        : true;

      // Validate tone if specified
      const toneMatch = testCase.expectedTone
        ? analysis.intent.tone === testCase.expectedTone
        : true;

      // Overall pass/fail
      const testPassed = intentMatch && semanticMatch && toneMatch && intentConfidence >= 0.5;

      if (testPassed) {
        console.log('   ✅ PASS');
        passedTests++;
      } else {
        console.log('   ❌ FAIL');
        failedTests++;
        
        if (!intentMatch) {
          console.log(`      Expected intent: ${testCase.expectedIntent}, Got: ${analysis.intent.primary}`);
        }
        if (!semanticMatch) {
          console.log(`      Semantic detection mismatch`);
        }
        if (!toneMatch) {
          console.log(`      Expected tone: ${testCase.expectedTone}, Got: ${analysis.intent.tone}`);
        }
        if (intentConfidence < 0.5) {
          console.log(`      Low confidence: ${(intentConfidence * 100).toFixed(1)}%`);
        }
      }

      // Store result
      results.push({
        id: testCase.id,
        description: testCase.description,
        passed: testPassed,
        intent: analysis.intent.primary,
        confidence: intentConfidence,
        tone: analysis.intent.tone,
        hasImplicitReference: analysis.semantic.hasImplicitReference
      });

    } catch (error) {
      console.log('   ❌ ERROR');
      console.error(`      ${error}`);
      failedTests++;
      
      results.push({
        id: testCase.id,
        description: testCase.description,
        passed: false,
        error: String(error)
      });
    }
  }

  // Summary
  console.log('\n\n📊 ============================================');
  console.log('   TEST SUMMARY');
  console.log('============================================');
  console.log(`   Total Tests: ${testCases.length}`);
  console.log(`   ✅ Passed: ${passedTests}`);
  console.log(`   ❌ Failed: ${failedTests}`);
  console.log(`   Success Rate: ${((passedTests / testCases.length) * 100).toFixed(1)}%`);
  console.log('============================================\n');

  // Phase 1 completion criteria
  const successRate = (passedTests / testCases.length) * 100;
  const phase1Complete = successRate >= 90;

  if (phase1Complete) {
    console.log('🎉 PHASE 1 VALIDATION: ✅ COMPLETE');
    console.log('   All checkpoints for Phase 1 validated at ≥90% accuracy.\n');
  } else {
    console.log('⚠️  PHASE 1 VALIDATION: ❌ INCOMPLETE');
    console.log(`   Target: ≥90% accuracy, Achieved: ${successRate.toFixed(1)}%`);
    console.log('   Review failed tests and improve NLP pipeline.\n');
  }

  // Save results
  const fs = require('fs');
  fs.writeFileSync(
    './test-results-phase1.json',
    JSON.stringify({ results, summary: { passedTests, failedTests, successRate } }, null, 2)
  );
  console.log('💾 Results saved to: test-results-phase1.json\n');
}

/**
 * Test semantic similarity detection
 */
async function testSemanticSimilarity(): Promise<void> {
  console.log('\n🔬 Testing Semantic Similarity Detection...\n');

  const similarityTests = [
    {
      text1: 'عندكم لابتوب؟',
      text2: 'في عندكم كمبيوتر محمول؟',
      expectedSimilar: true,
      description: 'Arabic paraphrases (laptop)'
    },
    {
      text1: 'Do you have laptops?',
      text2: 'Are laptops available?',
      expectedSimilar: true,
      description: 'English paraphrases'
    },
    {
      text1: 'What is the price?',
      text2: 'Do you offer delivery?',
      expectedSimilar: false,
      description: 'Different topics'
    }
  ];

  for (const test of similarityTests) {
    try {
      const result = await semanticAnalyzer.compareSimilarity(test.text1, test.text2);
      const matches = test.expectedSimilar === (result.similarity >= 0.65);
      
      console.log(`${matches ? '✅' : '❌'} ${test.description}`);
      console.log(`   Similarity: ${(result.similarity * 100).toFixed(1)}%`);
      console.log(`   Paraphrase: ${result.isParaphrase}`);
    } catch (error) {
      console.log(`❌ ${test.description} - ERROR: ${error}`);
    }
  }
}

/**
 * Test confidence evaluation and fallback system
 */
async function testConfidenceFallback(): Promise<void> {
  console.log('\n🎯 Testing Confidence Evaluation & Fallback System...\n');

  const confidenceTests = [
    {
      intentConfidence: 0.9,
      semanticConfidence: 0.8,
      contextMatch: true,
      hasKB: true,
      shouldFallback: false,
      description: 'High confidence - should respond directly'
    },
    {
      intentConfidence: 0.3,
      semanticConfidence: 0.2,
      contextMatch: false,
      hasKB: false,
      shouldFallback: true,
      description: 'Low confidence - should fallback'
    },
    {
      intentConfidence: 0.5,
      semanticConfidence: 0.4,
      contextMatch: false,
      hasKB: false,
      shouldFallback: true,
      description: 'Medium confidence - should clarify'
    }
  ];

  for (const test of confidenceTests) {
    const result = confidenceEvaluator.evaluateConfidence(
      test.intentConfidence,
      test.semanticConfidence,
      test.contextMatch,
      test.hasKB
    );

    const matches = result.shouldFallback === test.shouldFallback;
    console.log(`${matches ? '✅' : '❌'} ${test.description}`);
    console.log(`   Overall Confidence: ${(result.overall * 100).toFixed(1)}%`);
    console.log(`   Suggested Action: ${result.suggestedAction}`);
  }
}

/**
 * Main test runner
 */
async function main() {
  try {
    console.log('🚀 Starting Phase 1 Validation Tests...\n');
    console.log('⏳ Initializing semantic analyzer (this may take a moment)...');
    
    // Initialize semantic analyzer
    await semanticAnalyzer.initialize();
    console.log('✅ Semantic analyzer ready!\n');

    // Run all test suites
    await testSemanticSimilarity();
    await testConfidenceFallback();
    await runPhase1Tests();

    console.log('🏁 All Phase 1 tests complete!\n');
    
  } catch (error) {
    console.error('\n❌ Test execution failed:', error);
    process.exit(1);
  }
}

// Run tests
if (require.main === module) {
  main();
}

export { runPhase1Tests, testSemanticSimilarity, testConfidenceFallback };
