// Script to update API key check
const fs = require('fs');
const path = require('path');

// Read the mobpc.js file
const filePath = path.join(__dirname, 'mobpc.js');
let content = fs.readFileSync(filePath, 'utf8');

// Define the old and new blocks of code
const oldBlock = `// Check for Mistral API key
if (!process.env.MISTRAL_API_KEY) {
  console.error('\\n❌ ERROR: MISTRAL_API_KEY not found in .env file');
  console.error('The AI chatbot requires a Mistral API key to function.');
  console.error('Please add your Mistral API key to the .env file.');
  console.error('Example: MISTRAL_API_KEY=your_api_key_here\\n');
  process.exit(1);
}`;

const newBlock = `// Check for Hugging Face API key
if (!process.env.HUGGINGFACE_API_KEY) {
  console.error('\\n❌ ERROR: HUGGINGFACE_API_KEY not found in .env file');
  console.error('The AI chatbot requires a Hugging Face API key to function with GPT-OSS-20B.');
  console.error('Please add your Hugging Face API key to the .env file.');
  console.error('Example: HUGGINGFACE_API_KEY=your_api_key_here\\n');
  process.exit(1);
}`;

// Replace the block
content = content.replace(oldBlock, newBlock);

// Update chat API comment
content = content.replace(/\/\/ Chat API with Mistral integration/g, "// Chat API with GPT-OSS-20B integration");
content = content.replace(/\/\/ If it's not a product query, use Mistral AI/g, "// If it's not a product query, use GPT-OSS-20B");

// Write the changes back to the file
fs.writeFileSync(filePath, content);
console.log('✅ API key check updated successfully in mobpc.js');
