/**
 * Cleanup script for the MOBPC platform
 * Removes duplicate and unnecessary files
 */

const fs = require('fs');
const path = require('path');

// Files to delete (relative to project root)
const filesToDelete = [
  // Backup and duplicate files
  'package.json.new',
  'README.md.new',
  'chat-server.backup-1760175634679.ts',
  'run-dashboard.js.new',
  'unified-server-fixed.ts',
  'unified-server.ts',
  'unified-server.ts.fixed',
  'unified-server-fixed-complete.ts',
  'unified-server-ai-integrated.ts',
  'chat-integration-mistral.ts',
  
  // Old standalone scripts
  'run-dashboard-new-port.js',
  'run-dashboard.js',
  'start-dashboard.js',
  'start-fixed.js',
  'start-mistral.js',
  'start-stock-server.js',
  
  // Old test files
  'demo-quality-system.js',
  'integrate-quality-system.js',
  'setup-quality-system.js',
  'test-adaptive-dialect.js',
  'test-ai.ts',
  'test-memory.js',
  'test-question-control.js',
  'test-response-enhancement.js',
  'test-response-quality.js',
  'test-smart-stock.js',
  'test-smart-stock.ts'
];

// Count deleted files
let deletedCount = 0;

// Delete each file
filesToDelete.forEach(file => {
  const filePath = path.join(__dirname, file);
  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
      console.log(`Deleted: ${file}`);
      deletedCount++;
    } catch (error) {
      console.error(`Failed to delete ${file}: ${error.message}`);
    }
  } else {
    console.log(`Skipped (not found): ${file}`);
  }
});

console.log(`\nCleanup completed. Deleted ${deletedCount} files.`);
