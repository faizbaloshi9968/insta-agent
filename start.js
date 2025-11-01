/**
 * MOBPC Unified Startup Script
 * 
 * This script starts the unified server that combines both the Instagram chatbot
 * and the stock management dashboard in a single application.
 */

const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');

// Ensure required directories exist
console.log('Setting up required directories...');
const dirs = [
  path.join(__dirname, 'data', 'uploads'),
  path.join(__dirname, 'data', 'memory'),
  path.join(__dirname, 'data', 'test-stocks')
];

dirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`Created directory: ${dir}`);
  }
});

// Update package.json to add the unified script
console.log('Updating package.json...');
try {
  const packagePath = path.join(__dirname, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
  
  // Add the unified script if it doesn't exist
  if (!pkg.scripts.unified) {
    pkg.scripts.unified = 'ts-node unified-server-fixed-complete.ts';
    fs.writeFileSync(packagePath, JSON.stringify(pkg, null, 2));
    console.log('Added "unified" script to package.json');
  }
} catch (error) {
  console.error('Error updating package.json:', error.message);
}

// Start the unified server
console.log('\nStarting MOBPC Unified Server...');
console.log('(Press Ctrl+C to stop the server)\n');

// Use ts-node to start the fixed unified server
const serverProcess = exec('npx ts-node unified-server-fixed-complete.ts', (error, stdout, stderr) => {
  if (error) {
    console.error(`Error: ${error.message}`);
    return;
  }
  console.log(stdout);
  if (stderr) {
    console.error(`stderr: ${stderr}`);
  }
});

// Forward the output to console
serverProcess.stdout.on('data', (data) => {
  console.log(data.toString());
});

serverProcess.stderr.on('data', (data) => {
  console.error(data.toString());
});

console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   MOBPC Instagram Chatbot & Stock Dashboard                ║
║                                                            ║
║   Starting all systems...                                  ║
║                                                            ║
║   - Dashboard will be available at:                        ║
║     http://localhost:3000/dashboard                        ║
║                                                            ║
║   - Instagram chat and stock management are now linked.    ║
║     Upload inventory files through the dashboard to        ║
║     automatically update the chatbot's product knowledge.  ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
`);
