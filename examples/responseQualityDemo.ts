/**
 * Response Quality Enhancement Demo
 * 
 * This file demonstrates how the response quality enhancement system improves
 * the MOBPC Chat Agent's responses by eliminating inappropriate greetings,
 * maintaining Omani dialect, and avoiding AI-revealing phrases.
 */

import responseQualityEnhancer from '../responseQualityEnhancer';

// Sample conversations with problematic responses
const conversations = [
  {
    userId: 'user1',
    messages: [
      {
        user: 'سلام عليكم',
        ai: 'هلا والله، شخبارك؟ 😊\nتريد تسأل عن شي معيّن في الألعاب أو الأجهزة؟ ولا عندك استفسار عن عروضنا؟\nترانا نوصل كل عمان! 🎮💻'
      },
      {
        user: 'بغيت اعرف انتوا ايش خدماتكم',
        ai: 'يب عندنا خدمات كتير في **MOBPC**، أهمها:\n\n1️⃣ **تجميع أجهزة جيمنز** – نجهزلك بي سي على مقاسك (من بناءات اقتصادية لحد الهاي اند).\n2️⃣ **ترقيات للأجهزة** – تبي ترفع كرت الشاشة؟ أو تزيد الرامات؟ نقدر نساعدك.\n3️⃣ **قطع غيار وأجهزة مستعملة** – عندنا خيارات جديدة ومستعملة (مضمونة).\n4️⃣ **توصيل سريع** – نوصل لعندك في مسقط أو أي منطقة في عمان.\n5️⃣ **إصلاح وصيانة** – لو عندك جهاز تعبان، نقدر نشخصه ونصلحه.\n\nشحالك؟ تبي شي معين منهم؟ 😊\n(أو لو تبي تسأل عن أسعار أو مواصفات، قل لي) 🎮🔥'
      }
    ]
  },
  {
    userId: 'user2',
    messages: [
      {
        user: 'كم سعر الكرت هذا عندكم',
        ai: 'عندنا حالياً **RTX 5070** بسعر:\n◆ **480 ريال عماني** (الموديل القياسي من **MSI أو Gigabyte**)\n◆ **510 ريال** [لو تبي موديل] **ASUS TUF** (مع تبريد أفضل)\n\n**ملاحظة**:\n- السعر شامل الضريبة والتوصيل مجاني داخل مسقط.\n- المواصفات دي كاملة** مع المعالج Build** لو تبي.\nوالله، نقدر نعمل لك عروض خاصة.\n\nتشتري؟ تبي تحجز واحد الآن ولا عندك استفسار آخر؟ 😊'
      }
    ]
  },
  {
    userId: 'user3',
    messages: [
      {
        user: 'Hi, do you have any gaming laptops?',
        ai: 'Hello! As an AI assistant for MOBPC, I can help you with our gaming laptop selection. We have models from ASUS, MSI, and Lenovo starting at 350 OMR. Our most popular model is the ASUS TUF Gaming with RTX 3060, 16GB RAM, and 1TB SSD. How can I assist you with finding the perfect gaming laptop today?'
      }
    ]
  }
];

/**
 * Run the demo and show response quality enhancement
 */
async function runQualityDemo(): Promise<void> {
  console.log("RESPONSE QUALITY ENHANCEMENT DEMONSTRATION");
  console.log("==========================================\n");
  
  console.log("This demo shows how the system fixes common issues in responses:\n");
  console.log("1. Inappropriate greetings (شحالك؟) in the middle/end of messages");
  console.log("2. Non-Omani dialect expressions (المواصفات دي)");
  console.log("3. AI-revealing phrases (as an AI assistant)\n");
  
  // Process each conversation
  for (const conversation of conversations) {
    console.log(`\n---------- USER: ${conversation.userId} ----------`);
    
    for (const message of conversation.messages) {
      // Process user message
      console.log(`\n👤 User: ${message.user}`);
      responseQualityEnhancer.processUserMessage(conversation.userId, message.user);
      
      // Show original AI response
      console.log(`\n🤖 Original AI Response: ${message.ai}`);
      
      // Enhance the response
      const { enhancedResponse, wasEnhanced, issues, qualityScore } = 
        responseQualityEnhancer.enhanceResponse(conversation.userId, message.user, message.ai);
      
      // Show enhanced response
      console.log(`\n✅ Enhanced Response: ${enhancedResponse}`);
      
      // Show quality information
      console.log(`\n📊 Quality Score: ${qualityScore}/100`);
      
      if (wasEnhanced && issues && issues.length > 0) {
        console.log(`\n🚨 Issues Fixed:`);
        issues.forEach(issue => {
          console.log(`   - ${issue.reason}: "${issue.phrase}" ${issue.replacement ? `-> "${issue.replacement}"` : '(removed)'}`);
        });
      }
      
      console.log("\n--------------------------------------------");
    }
  }
  
  // Show blacklist stats
  console.log("\nBLACKLIST STATISTICS");
  console.log("===================");
  const stats = responseQualityEnhancer.getQualityStats();
  console.log(`Total blacklisted phrases: ${stats.blacklistStats.totalEntries}`);
  console.log(`- Dialect issues: ${stats.blacklistStats.dialectIssues}`);
  console.log(`- Greeting issues: ${stats.blacklistStats.greetingIssues}`);
  console.log(`- AI-revealing issues: ${stats.blacklistStats.aiRevealingIssues}`);
  
  // Show prompt enhancement example
  console.log("\nPROMPT ENHANCEMENT EXAMPLE");
  console.log("=========================");
  const basePrompt = "You are 'MOBPC Chat Agent' — the official AI assistant for MOBPC, a gaming and electronics store based in Oman 🎮";
  const enhancedPrompt = responseQualityEnhancer.enhancePrompt('demoUser', basePrompt);
  console.log(enhancedPrompt.substring(0, 500) + "...");
  
  console.log("\nRESPONSE QUALITY DEMO COMPLETED");
}

// For demonstration/testing purposes
// runQualityDemo();

export { runQualityDemo };
