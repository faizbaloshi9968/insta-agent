// Script to update model references
const fs = require('fs');
const path = require('path');

// Read the mobpc.js file
const filePath = path.join(__dirname, 'mobpc.js');
let content = fs.readFileSync(filePath, 'utf8');

// Update model references
content = content.replace(/model: 'mistral-medium'/g, "model: 'openai/gpt-oss-20b'");
content = content.replace(/aiModel: 'mistral-medium'/g, "aiModel: 'openai/gpt-oss-20b'");
content = content.replace(/🤖 Mistral AI Model: Active/g, "🤖 GPT-OSS-20B Model: Active");
content = content.replace(/console.log\('🚀 Sending request to Mistral AI...'\);/g, "console.log('🚀 Sending request to GPT-OSS-20B via Hugging Face...');");
content = content.replace(/console.log\('✅ Received Mistral response:/g, "console.log('✅ Received GPT-OSS-20B response:");

// Write the changes back to the file
fs.writeFileSync(filePath, content);
console.log('✅ Model references updated successfully in mobpc.js');

// Check for HUGGINGFACE_API_KEY in .env
const envPath = path.join(__dirname, '.env');
let envContent = fs.readFileSync(envPath, 'utf8');

if (!envContent.includes('HUGGINGFACE_API_KEY=')) {
  console.error('❌ HUGGINGFACE_API_KEY not found in .env file');
  console.log('The API key is already set:', envContent.includes('HUGGINGFACE_API_KEY'));
}
