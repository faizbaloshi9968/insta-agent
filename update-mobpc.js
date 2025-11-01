/**
 * Update mobpc.js to use Harmony and remove custom humanization
 */

const fs = require('fs');
const path = require('path');

// Read the main file
const filePath = path.join(__dirname, 'mobpc.js');
let content = fs.readFileSync(filePath, 'utf8');

// Update API key check from Hugging Face to OpenAI
content = content.replace(
  /\/\/ Check for Hugging Face API key[\s\S]*?process\.exit\(1\);/,
  `// Check for OpenAI API key
if (!process.env.OPENAI_API_KEY) {
  console.error('\\n❌ ERROR: OPENAI_API_KEY not found in .env file');
  console.error('The AI chatbot requires an OpenAI API key to function with Harmony.');
  console.error('Please add your OpenAI API key to the .env file.');
  console.error('Example: OPENAI_API_KEY=your_api_key_here\\n');
  process.exit(1);
}`
);

// Remove user memory import if it exists
content = content.replace(/\/\/ Import user memory system\s*\nconst userMemory = require\('\.\/util\/userMemory'\);/g, '');

// Update model name references
content = content.replace(/GPT-OSS-20B/g, 'Harmony');
content = content.replace(/🤖 GPT-OSS-20B Model: Active/g, '🤖 Harmony Model: Active');

// Update console logs
content = content.replace(/🚀 Sending request to GPT-OSS-20B via Hugging Face/g, '🚀 Sending request to Harmony');
content = content.replace(/✅ Received GPT-OSS-20B response/g, '✅ Received Harmony response');

// Update system prompts to be simpler with no custom humanization layers
const newArabicPrompt = 
`أنت هيثم، موظف خدمة عملاء في شركة MOBPC المتخصصة في أجهزة الكمبيوتر والألعاب في عُمان. تعرف كل شيء عن منتجات الشركة وتقدم المساعدة للعملاء.`;

const newEnglishPrompt = 
`You're Haitham, a customer service employee at MOBPC, a computer and gaming company in Oman. You know everything about the company's products and provide assistance to customers.`;

// Replace the Arabic system prompt with simpler version
content = content.replace(
  /const systemPrompt = language === 'ar'\s*\?\s*`([^`]+)`\s*:/,
  `const systemPrompt = language === 'ar'
      ? \`${newArabicPrompt}

\${knowledgeContext}\${inventoryContext}\`
      :`
);

// Replace the English system prompt with simpler version
content = content.replace(
  /:\s*`([^`]+)\$\{knowledgeContext\}\$\{inventoryContext\}`/,
  `: \`${newEnglishPrompt}

\${knowledgeContext}\${inventoryContext}\``
);

// Write the updated content to the file
fs.writeFileSync(filePath, content);
console.log('✅ Updated mobpc.js to use Harmony and removed custom humanization code');
