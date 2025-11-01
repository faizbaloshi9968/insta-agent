/**
 * MOBPC Complete Platform Starter
 * 
 * This script runs cleanup and starts the complete platform.
 */

const { exec, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   MOBPC Complete Platform Starter                          ║
║                                                            ║
║   Starting all systems in one go...                        ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
`);

// Run the cleanup script first
console.log('Running cleanup to remove unnecessary files...');
require('./cleanup');

// Ensure .env file exists with Mistral API key
console.log('\nChecking API keys...');
const envPath = path.join(__dirname, '.env');
if (!fs.existsSync(envPath)) {
  console.error('❌ ERROR: .env file not found');
  console.error('Please create a .env file with your Mistral API key:');
  console.error('MISTRAL_API_KEY=your_api_key_here');
  process.exit(1);
}

const envContent = fs.readFileSync(envPath, 'utf8');
if (!envContent.includes('MISTRAL_API_KEY=')) {
  console.error('❌ ERROR: MISTRAL_API_KEY not found in .env file');
  console.error('Please add your Mistral API key to the .env file:');
  console.error('MISTRAL_API_KEY=your_api_key_here');
  process.exit(1);
}

// Check if node_modules exists, if not install dependencies
console.log('\nChecking dependencies...');
if (!fs.existsSync(path.join(__dirname, 'node_modules'))) {
  console.log('Installing server dependencies...');
  try {
    execSync('npm install', { stdio: 'inherit' });
  } catch (error) {
    console.error('❌ ERROR: Failed to install server dependencies');
    process.exit(1);
  }
}

// Check if admin dashboard node_modules exists
if (!fs.existsSync(path.join(__dirname, 'admin-dashboard', 'node_modules'))) {
  console.log('Installing admin dashboard dependencies...');
  try {
    execSync('cd admin-dashboard && npm install', { stdio: 'inherit' });
  } catch (error) {
    console.error('❌ ERROR: Failed to install admin dashboard dependencies');
    process.exit(1);
  }
}

// Make sure build folder exists (or create it)
if (!fs.existsSync(path.join(__dirname, 'admin-dashboard', 'build'))) {
  console.log('\nBuilding admin dashboard...');
  try {
    execSync('cd admin-dashboard && npm run build', { stdio: 'inherit' });
  } catch (error) {
    console.error('❌ ERROR: Failed to build admin dashboard');
    process.exit(1);
  }
}

// Start the unified server
console.log('\n✅ All checks passed! Starting MOBPC Platform...');
const server = exec('node unified-server.js', (error, stdout, stderr) => {
  if (error) {
    console.error(`\n❌ Error: ${error.message}`);
    return;
  }
});

server.stdout.on('data', (data) => {
  process.stdout.write(data);
});

server.stderr.on('data', (data) => {
  process.stderr.write(data);
});

// Add helpful message after a delay
setTimeout(() => {
  console.log(`
When the server is ready, you can access the platform at:
- http://localhost:5000

Press Ctrl+C to stop the platform.
`);
}, 5000);
