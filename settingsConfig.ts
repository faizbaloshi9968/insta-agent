#!/usr/bin/env node

import SettingsManager from './util/settingsManager';
import PresetLoader from './util/presetLoader';

const settingsManager = new SettingsManager();
const presetLoader = new PresetLoader();

// Simple CLI for managing settings
const args = process.argv.slice(2);
const command = args[0];

async function main() {
  try {
    switch (command) {
      case 'get':
        if (args[1]) {
          const value = settingsManager.getSetting(args[1]);
          console.log(`${args[1]}: ${JSON.stringify(value, null, 2)}`);
        } else {
          const settings = settingsManager.loadSettings();
          console.log(JSON.stringify(settings, null, 2));
        }
        break;

      case 'set':
        if (args[1] && args[2]) {
          let value: any = args[2];
          
          // Try to parse as JSON for complex values
          try {
            value = JSON.parse(args[2]);
          } catch {
            // Keep as string if not valid JSON
          }
          
          settingsManager.updateSetting(args[1], value);
          console.log(`Updated ${args[1]} to: ${value}`);
        } else {
          console.log('Usage: node settingsConfig.ts set <path> <value>');
        }
        break;

      case 'temperature':
        if (args[1]) {
          const temp = parseFloat(args[1]);
          settingsManager.updateTemperature(temp);
          console.log(`Temperature updated to: ${temp}`);
        } else {
          const temp = settingsManager.getSetting('ai_model.temperature');
          console.log(`Current temperature: ${temp}`);
        }
        break;

      case 'tokens':
        if (args[1]) {
          const tokens = parseInt(args[1]);
          settingsManager.updateMaxTokens(tokens);
          console.log(`Max tokens updated to: ${tokens}`);
        } else {
          const tokens = settingsManager.getSetting('ai_model.max_tokens');
          console.log(`Current max tokens: ${tokens}`);
        }
        break;

      case 'name':
        if (args[1]) {
          settingsManager.updateAgentName(args[1]);
          console.log(`Agent name updated to: ${args[1]}`);
        } else {
          const name = settingsManager.getSetting('agent.name');
          console.log(`Current agent name: ${name}`);
        }
        break;

      case 'age':
        if (args[1]) {
          const age = parseInt(args[1]);
          settingsManager.updateAgentAge(age);
          console.log(`Agent age updated to: ${age}`);
        } else {
          const age = settingsManager.getSetting('agent.age');
          console.log(`Current agent age: ${age}`);
        }
        break;

      case 'model':
        if (args[1]) {
          settingsManager.updateModel(args[1]);
          console.log(`AI model updated to: ${args[1]}`);
        } else {
          const model = settingsManager.getSetting('ai_model.model');
          console.log(`Current AI model: ${model}`);
        }
        break;

      case 'arabic':
        if (args[1]) {
          const prob = parseFloat(args[1]);
          settingsManager.updateArabicProbability(prob);
          console.log(`Arabic probability updated to: ${prob}`);
        } else {
          const prob = settingsManager.getSetting('communication.language_mixing.arabic_probability');
          console.log(`Current Arabic probability: ${prob}`);
        }
        break;

      case 'english':
        if (args[1]) {
          const prob = parseFloat(args[1]);
          settingsManager.updateEnglishProbability(prob);
          console.log(`English probability updated to: ${prob}`);
        } else {
          const prob = settingsManager.getSetting('communication.language_mixing.english_probability');
          console.log(`Current English probability: ${prob}`);
        }
        break;

      case 'emojis':
        if (args[1] === 'on' || args[1] === 'off') {
          settingsManager.toggleEmojis(args[1] === 'on');
          console.log(`Emojis ${args[1] === 'on' ? 'enabled' : 'disabled'}`);
        } else if (args[1] === 'low' || args[1] === 'moderate' || args[1] === 'high') {
          settingsManager.updateEmojiFrequency(args[1] as 'low' | 'moderate' | 'high');
          console.log(`Emoji frequency set to: ${args[1]}`);
        } else {
          const enabled = settingsManager.getSetting('communication.response_style.emoji_usage.enabled');
          const frequency = settingsManager.getSetting('communication.response_style.emoji_usage.frequency');
          console.log(`Emojis enabled: ${enabled}, frequency: ${frequency}`);
        }
        break;

      case 'typos':
        if (args[1] === 'on' || args[1] === 'off') {
          settingsManager.toggleTypos(args[1] === 'on');
          console.log(`Typos ${args[1] === 'on' ? 'enabled' : 'disabled'}`);
        } else if (args[1]) {
          const prob = parseFloat(args[1]);
          settingsManager.updateTypoProbability(prob);
          console.log(`Typo probability updated to: ${prob}`);
        } else {
          const enabled = settingsManager.getSetting('communication.response_style.typos_and_mistakes.enabled');
          const prob = settingsManager.getSetting('communication.response_style.typos_and_mistakes.probability');
          console.log(`Typos enabled: ${enabled}, probability: ${prob}`);
        }
        break;

      case 'busy':
        if (args[1]) {
          const prob = parseFloat(args[1]);
          settingsManager.updateBusyProbability(prob);
          console.log(`Busy probability updated to: ${prob}`);
        } else {
          const prob = settingsManager.getSetting('behavioral_patterns.availability.busy_probability');
          console.log(`Current busy probability: ${prob}`);
        }
        break;

      case 'add-slang':
        if (args[1] && args[2]) {
          const type = args[1] as 'omani_gulf' | 'english_casual' | 'mixed_expressions';
          const phrase = args.slice(2).join(' ');
          settingsManager.addSlangPhrase(type, phrase);
          console.log(`Added slang phrase "${phrase}" to ${type}`);
        } else {
          console.log('Usage: node settingsConfig.ts add-slang <type> <phrase>');
          console.log('Types: omani_gulf, english_casual, mixed_expressions');
        }
        break;

      case 'add-interest':
        if (args[1]) {
          const interest = args.slice(1).join(' ');
          settingsManager.addInterest(interest);
          console.log(`Added interest: ${interest}`);
        } else {
          console.log('Usage: node settingsConfig.ts add-interest <interest>');
        }
        break;

      case 'backup':
        const backupPath = args[1];
        settingsManager.backupSettings(backupPath);
        break;

      case 'restore':
        if (args[1]) {
          settingsManager.restoreSettings(args[1]);
        } else {
          console.log('Usage: node settingsConfig.ts restore <backup-file-path>');
        }
        break;

      case 'validate':
        const validation = settingsManager.validateSettings();
        if (validation.valid) {
          console.log('✅ Settings are valid');
        } else {
          console.log('❌ Settings validation failed:');
          validation.errors.forEach(error => console.log(`  - ${error}`));
        }
        break;

      case 'presets':
        const presets = presetLoader.listPresets();
        if (presets.length === 0) {
          console.log('No presets found');
        } else {
          console.log('Available presets:');
          presets.forEach(preset => {
            try {
              const info = presetLoader.getPresetInfo(preset);
              console.log(`  📋 ${preset}: ${info.description}`);
            } catch {
              console.log(`  📋 ${preset}`);
            }
          });
        }
        break;

      case 'apply-preset':
        if (args[1]) {
          presetLoader.applyPreset(args[1]);
        } else {
          console.log('Usage: node settingsConfig.ts apply-preset <preset-name>');
        }
        break;

      case 'create-preset':
        if (args[1] && args[2]) {
          const name = args[1];
          const description = args[2];
          const paths = args.slice(3);
          
          if (paths.length === 0) {
            // Default paths for a comprehensive preset
            const defaultPaths = [
              'ai_model.temperature',
              'ai_model.max_tokens',
              'communication.language_mixing',
              'communication.response_style',
              'behavioral_patterns.availability',
              'personality.mood_variations'
            ];
            presetLoader.createPreset(name, description, defaultPaths);
          } else {
            presetLoader.createPreset(name, description, paths);
          }
        } else {
          console.log('Usage: node settingsConfig.ts create-preset <name> <description> [setting-paths...]');
        }
        break;

      case 'help':
      default:
        console.log(`
🤖 Instagram AI Chatbot Settings Manager

Usage: node settingsConfig.ts <command> [arguments]

Commands:
  get [path]              Get setting value (or all settings if no path)
  set <path> <value>      Set setting value
  
  temperature [value]     Get/set AI temperature (0-2)
  tokens [value]          Get/set max tokens
  name [value]            Get/set agent name
  age [value]             Get/set agent age
  model [value]           Get/set AI model
  
  arabic [probability]    Get/set Arabic language probability (0-1)
  english [probability]   Get/set English language probability (0-1)
  
  emojis [on/off/low/moderate/high]  Control emoji usage
  typos [on/off/probability]         Control typos and casual mistakes
  busy [probability]                 Set busy response probability
  
  add-slang <type> <phrase>         Add slang phrase
  add-interest <interest>           Add personality interest
  
  backup [path]           Backup current settings
  restore <path>          Restore settings from backup
  validate                Validate current settings
  
  presets                 List available presets
  apply-preset <name>     Apply a preset configuration
  create-preset <name> <desc> [paths...]  Create new preset
  
  help                    Show this help

Examples:
  node settingsConfig.ts temperature 0.8
  node settingsConfig.ts name "Ahmed"
  node settingsConfig.ts emojis moderate
  node settingsConfig.ts add-slang omani_gulf "يا أخوي"
  node settingsConfig.ts set agent.location "Dubai"
  node settingsConfig.ts apply-preset casual-omani
  node settingsConfig.ts presets
        `);
        break;
    }
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

main();
