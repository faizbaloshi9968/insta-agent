/**
 * Question Control Demo
 * 
 * This example demonstrates how the question controller helps create more
 * natural conversations by ensuring the chatbot only asks one question at a time
 * and only when necessary.
 */

import questionController from '../util/questionController';
import configManager from '../util/agentConfigManager';
import conversationMemory from '../util/conversationMemory';

// Example responses with too many questions
const examples = [
  {
    name: "Too Many Questions (Arabic)",
    original: "أسئلة ممكن تساعدك: 1. تبي **Build كامل** ولا الكرت بس؟ 2. ميزانيتك للإضافة (مدربورد + ميموري)؟ 3. تفضل **إنتل** ولا **AMD**؟ 4. تبي شي **جاهز للتوصيل** ولا تبني مع القطع؟",
    userInfo: {}
  },
  {
    name: "Too Many Questions (English)",
    original: "I need to know a few things to help you: 1) What games do you play mostly? 2) What's your budget for the gaming PC? 3) Do you prefer Intel or AMD? 4) Do you need peripherals like keyboard and monitor too?",
    userInfo: {}
  },
  {
    name: "Redundant Budget Question",
    original: "What kind of build are you looking for? What's your budget for the gaming PC?",
    userInfo: { budget: 500 } // We already know the budget
  },
  {
    name: "Multiple Technical Questions",
    original: "What processor do you prefer? Intel or AMD? And what GPU are you looking for? Do you need a lot of storage?",
    userInfo: { brand: "amd" } // We already know they prefer AMD
  }
];

/**
 * Run the question control demonstration
 */
function runQuestionControlDemo(): void {
  console.log("QUESTION CONTROL DEMONSTRATION");
  console.log("=============================");
  
  // Show the current configuration
  const questionConfig = configManager.getSection('message_rules').questions;
  console.log("Current Configuration:");
  console.log(`- Max questions per message: ${questionConfig.max_per_message}`);
  console.log(`- Only ask when needed: ${questionConfig.only_when_needed}`);
  console.log(`- Priority order: ${questionConfig.priority_order.join(', ')}`);
  console.log("\n");
  
  // Process each example
  examples.forEach((example, index) => {
    console.log(`EXAMPLE ${index + 1}: ${example.name}`);
    console.log(`Original Message:`);
    console.log(`"${example.original}"`);
    
    // Count questions in the original
    const questionCount = questionController.countQuestions(example.original);
    console.log(`\nQuestion Count: ${questionCount}`);
    
    // Optimize the response
    const optimized = questionController.createNaturalResponse(example.original, example.userInfo);
    console.log(`\nOptimized Message:`);
    console.log(`"${optimized}"`);
    
    // Show what we know about the user
    console.log(`\nKnown User Info:`);
    console.log(JSON.stringify(example.userInfo, null, 2));
    
    console.log("\n-------------------------------------------\n");
  });
  
  // Show a complete conversation example
  console.log("COMPLETE CONVERSATION EXAMPLE");
  console.log("============================");
  
  const userId = `demo_user_${Date.now()}`;
  const conversation = [
    {
      user: "Hi, I'm looking for a gaming PC",
      bot: "Hey there! Welcome to MOBPC. What kind of games do you usually play? This will help me recommend the right PC for you."
    },
    {
      user: "I play a lot of Fortnite and Call of Duty, and my budget is around 500 OMR",
      bot: "Got it! For Fortnite and Call of Duty, we can build a great PC within your 500 OMR budget. Do you prefer AMD or Intel processors?"
    },
    {
      user: "I prefer AMD",
      bot: "Excellent choice! AMD offers great value. Do you need a monitor and peripherals too or just the PC?"
    },
    {
      user: "Just the PC for now",
      bot: "Perfect! Based on your preferences, I'd recommend an AMD Ryzen 5 system with an RTX 3060 or RX 6600 XT, 16GB RAM, and 1TB SSD. This setup will run Fortnite and COD smoothly at high settings and fits within your 500 OMR budget. When would you like to visit our store to check it out?"
    }
  ];
  
  // Use traditional for loop instead of entries() for better compatibility
  for (let index = 0; index < conversation.length; index++) {
    const exchange = conversation[index];
    console.log(`\nUser: ${exchange.user}`);
    
    // Extract knowledge from previous messages
    const knownInfo: Record<string, any> = {};
    
    if (index > 0) {
      // For demo purposes, we'll extract info manually
      if (exchange.user.toLowerCase().includes('budget')) {
        const match = exchange.user.match(/(\d+)\s*omr/i);
        if (match) knownInfo.budget = parseInt(match[1], 10);
      }
      if (exchange.user.toLowerCase().includes('amd')) {
        knownInfo.brand = 'amd';
      }
      if (index === 0) {
        knownInfo.product = 'gaming pc';
      }
    }
    
    // Original bot message
    console.log(`\nOriginal Bot Response: ${exchange.bot}`);
    
    // Optimized bot message
    const optimized = questionController.createNaturalResponse(exchange.bot, knownInfo);
    console.log(`Optimized Bot Response: ${optimized}`);
    console.log(`Known Info: ${JSON.stringify(knownInfo)}`);
  }
  
  console.log("\nQuestion Control Demo Completed!");
}

// For demonstration/testing purposes
// runQuestionControlDemo();

export { runQuestionControlDemo };
