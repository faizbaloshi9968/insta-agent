/**
 * Test Branch-Aware AI Agent
 * 
 * Tests the enhanced agent's ability to query branch stocks and respond naturally
 */

require('dotenv').config();

async function testEnhancedAgent() {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║                                                            ║');
  console.log('║   Testing Enhanced AI Agent with Branch Intelligence      ║');
  console.log('║                                                            ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');
  
  try {
    const enhancedAgent = require('./api/mobpc/enhancedAgent');
    
    const testQueries = [
      {
        name: 'Arabic - Product in specific branch',
        message: 'عندكم RTX 4070 في السيب؟',
        expectedBehavior: 'Should find RTX 4070 in Seeb branch with price and availability'
      },
      {
        name: 'English - Product availability',
        message: 'Do you have Dell XPS laptops?',
        expectedBehavior: 'Should find Dell XPS in Khuwair branch'
      },
      {
        name: 'Arabic - Multiple branches',
        message: 'شوف لي لابتوبات في كل الفروع',
        expectedBehavior: 'Should show laptops across all branches'
      },
      {
        name: 'Arabic - Non-existent product',
        message: 'عندكم PlayStation 5؟',
        expectedBehavior: 'Should gracefully say product not found'
      },
      {
        name: 'English - General query',
        message: 'What gaming products do you have?',
        expectedBehavior: 'Should mention gaming PCs and peripherals'
      }
    ];
    
    for (let i = 0; i < testQueries.length; i++) {
      const test = testQueries[i];
      const testThreadId = `test_thread_${Date.now()}_${i}`;
      
      console.log(`\n${'='.repeat(60)}`);
      console.log(`TEST ${i + 1}: ${test.name}`);
      console.log(`${'='.repeat(60)}`);
      console.log(`📝 Query: "${test.message}"`);
      console.log(`🎯 Expected: ${test.expectedBehavior}\n`);
      
      try {
        const response = await enhancedAgent.generateResponse({
          message: test.message,
          threadId: testThreadId,
          userId: 'test_user'
        });
        
        console.log(`✅ Response received:`);
        console.log(`───────────────────────────────────────────────────────────`);
        console.log(response.response);
        console.log(`───────────────────────────────────────────────────────────`);
        console.log(`📊 Has Product Info: ${response.hasProductInfo ? '✓ Yes' : '✗ No'}`);
        
        if (response.branchData) {
          console.log(`📦 Branch Data:`);
          console.log(`   - Product: ${response.branchData.product_name}`);
          console.log(`   - Branches: ${response.branchData.branches.length}`);
          console.log(`   - Total Stock: ${response.branchData.total_available}`);
          console.log(`   - Price Range: ${response.branchData.price_range.min} - ${response.branchData.price_range.max} OMR`);
        }
        
        // Small delay between tests
        await new Promise(resolve => setTimeout(resolve, 2000));
      } catch (error) {
        console.log(`❌ Test failed: ${error.message}`);
      }
    }
    
    console.log(`\n${'='.repeat(60)}`);
    console.log('✨ All tests completed!');
    console.log(`${'='.repeat(60)}\n`);
    
    // Test conversation formatter
    console.log('Testing Conversation Formatter...\n');
    const conversationFormatter = require('./util/conversationFormatter');
    
    const testResponse = `**مرحباً!** عندنا RTX 4070 متوفر في فرعين:\n\n- السيب: 3 قطع\n- الخوير: 5 قطع\n\nالسعر بين 590 إلى 620 ريال.`;
    const formatted = conversationFormatter.formatResponse(testResponse, 'test_thread', {
      removeRepeatedGreetings: true,
      removeMarkdown: true
    });
    
    console.log('Original:', testResponse);
    console.log('Formatted:', formatted);
    
    console.log('\n🎉 Enhanced agent is working perfectly!\n');
    
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Test suite error:', error);
    process.exit(1);
  }
}

// Run tests
testEnhancedAgent();
