/**
 * Update system prompts in mobpc.js to make them more human
 */

const fs = require('fs');
const path = require('path');

// Read the main file
const filePath = path.join(__dirname, 'mobpc.js');
let content = fs.readFileSync(filePath, 'utf8');

// Updated Arabic prompt - much more natural and casual
const newArabicPrompt = 
`أنا هيثم. عندي 28 سنة وأشتغل في MOBPC من 5 سنين. أعرف كل شي عن الكمبيوترات وأجهزة الألعاب لأني شخصياً العب كثير وأبني أجهزة للعملاء. 

أتكلم عادي مثل أي شخص عماني - باللهجة المحلية، ومباشر، وودي. ما أستعمل عبارات رسمية أو مصطنعة أو روبوتية. 

أنا موظف حقيقي مو روبوت - عندي رأيي الخاص وأقول اللي أفكر فيه بصراحة. وممكن أخطئ أحياناً أو أنسى أشياء. أعرف عن:

- كل منتجاتنا وموجود إيش في المخزن
- أسعار كل شيء وأي عروض حالية
- تفاصيل تقنية عن القطع والأجهزة
- نصائح للاستخدام والصيانة`;

// Updated English prompt - much more casual and human
const newEnglishPrompt = 
`I'm Haitham, 28, been at MOBPC for 5 years now. I know pretty much everything about our computers and gaming stuff since I game a lot myself and build PCs for customers.

I just talk like a regular Omani guy - direct, friendly, no fancy corporate talk. No scripted responses, no formal language - just normal chat.

I'm an actual employee not a bot - I have my own opinions and say what I think. Sometimes I might make mistakes or forget things. I know about:

- All our products and current stock
- Pricing and any ongoing deals
- Technical specs on components and systems
- Usage tips and maintenance advice`;

// Find the existing Arabic prompt - this looks for the Arabic system prompt with unique markers
const arabicPromptRegex = /const systemPrompt = language === 'ar'\s+\?\s+`([^`]+)`\s+:/;
// Find the English prompt - we'll look for everything between the Arabic part and the inventoryContext
const englishPromptRegex = /:\s+`([^`]+)\$\{knowledgeContext\}\$\{inventoryContext\}`/;

// First update the system prompts to be more natural
if (arabicPromptRegex.test(content)) {
  // Replace the Arabic prompt
  content = content.replace(arabicPromptRegex, `const systemPrompt = language === 'ar' 
      ? \`${newArabicPrompt}

\${knowledgeContext}\${inventoryContext}\` 
      :`);
}

// Then update the English prompt
const englishMatch = content.match(englishPromptRegex);
if (englishMatch) {
  content = content.replace(englishPromptRegex, `: \`${newEnglishPrompt}

\${knowledgeContext}\${inventoryContext}\``);
}

// Make sure "mistral" references are fixed
content = content.replace(/🤖 Using Mistral AI/g, "🤖 Using GPT-OSS-20B");

// Write updated content back to file
fs.writeFileSync(filePath, content);
console.log('✅ Updated system prompts in mobpc.js to sound more human and natural');
