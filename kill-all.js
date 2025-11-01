/**
 * Kill All Tasks Script
 * 
 * This script kills all Node.js processes and frees up ports
 * used by the MOBPC platform (5000, 3000, 3001)
 */

const { exec } = require('child_process');

console.log('Killing all Node.js processes and freeing ports...');

// For Windows - kill all Node.js processes
const killNodeProcesses = () => {
  return new Promise((resolve, reject) => {
    exec('taskkill /F /IM node.exe', (error, stdout, stderr) => {
      if (error && error.code !== 128) {
        // Code 128 just means no processes found, which is fine
        console.error(`Error killing Node processes: ${error}`);
        reject(error);
        return;
      }
      console.log('✅ Killed all Node.js processes');
      resolve();
    });
  });
};

// Free specific ports (5000, 3000, 3001)
const freePort = (port) => {
  return new Promise((resolve) => {
    exec(`netstat -ano | findstr :${port}`, (error, stdout) => {
      if (error || !stdout) {
        console.log(`Port ${port} is already free`);
        resolve();
        return;
      }
      
      // Extract PIDs using port
      const lines = stdout.trim().split('\n');
      const pids = new Set();
      
      lines.forEach(line => {
        const parts = line.trim().split(/\s+/);
        if (parts.length > 4) {
          const pid = parts[4];
          if (pid && !isNaN(parseInt(pid))) {
            pids.add(pid);
          }
        }
      });
      
      // Kill each PID
      pids.forEach(pid => {
        exec(`taskkill /F /PID ${pid}`, (err) => {
          if (err) {
            console.error(`Error killing process ${pid}: ${err}`);
          } else {
            console.log(`✅ Killed process using port ${port} (PID: ${pid})`);
          }
        });
      });
      
      resolve();
    });
  });
};

// Main function
async function main() {
  try {
    // Kill all Node processes first
    await killNodeProcesses();
    
    // Then specifically free important ports
    await freePort(5000);
    await freePort(3000);
    await freePort(3001);
    
    console.log('\n✅ All tasks killed and ports freed');
    console.log('You can now safely start the platform with: npm start');
  } catch (error) {
    console.error('Error during cleanup:', error);
  }
}

main();
