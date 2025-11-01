/**
 * Update .env file for Harmony integration
 */

const fs = require('fs');
const path = require('path');

// Path to .env file
const envPath = path.join(__dirname, '.env');

// Check if .env exists
if (fs.existsSync(envPath)) {
  console.log('Updating .env file for Harmony...');
  
  // Read current .env content
  let envContent = fs.readFileSync(envPath, 'utf8');
  
  // Add comment for OpenAI API key
  if (!envContent.includes('OPENAI_API_KEY')) {
    envContent += '\n\n# OpenAI API Key for Harmony model\n';
    envContent += 'OPENAI_API_KEY=\n';
  }
  
  // Write updated content
  fs.writeFileSync(envPath, envContent);
  console.log('✅ Updated .env file with OpenAI API key variable');
} else {
  // Create new .env file
  const newEnvContent = `# Environment variables for MOBPC Platform

# OpenAI API Key for Harmony model
OPENAI_API_KEY=

# Server Configuration
PORT=5000
NODE_ENV=development
`;
  
  fs.writeFileSync(envPath, newEnvContent);
  console.log('✅ Created new .env file with OpenAI API key variable');
}

console.log('⚠️ IMPORTANT: You need to add your OpenAI API key to the .env file');
