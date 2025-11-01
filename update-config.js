/**
 * Update config files to use Harmony
 */

const fs = require('fs');
const path = require('path');

// Update English config
const enConfigPath = path.join(__dirname, 'config', 'mobpc_config_en.json');
const enConfig = JSON.parse(fs.readFileSync(enConfigPath, 'utf8'));

// Update to use Harmony
enConfig.model.name = "harmony";
enConfig.model.provider = "openai";
enConfig.model.params = {
  "temperature": 0.9,
  "top_p": 0.95,
  "max_tokens": 300,
  "presence_penalty": 0.5,
  "frequency_penalty": 0.5
};

// Write updated English config
fs.writeFileSync(enConfigPath, JSON.stringify(enConfig, null, 2));
console.log('✅ Updated English config to use Harmony');

// Update Arabic config
const arConfigPath = path.join(__dirname, 'config', 'mobpc_config_ar.json');
const arConfig = JSON.parse(fs.readFileSync(arConfigPath, 'utf8'));

// Update to use Harmony
arConfig.model.name = "harmony";
arConfig.model.provider = "openai";
arConfig.model.params = {
  "temperature": 0.9,
  "top_p": 0.95,
  "max_tokens": 300,
  "presence_penalty": 0.5,
  "frequency_penalty": 0.5
};

// Write updated Arabic config
fs.writeFileSync(arConfigPath, JSON.stringify(arConfig, null, 2));
console.log('✅ Updated Arabic config to use Harmony');
