import fs from 'fs';
import path from 'path';
import { AgentSettings } from '../types/agentSettings';

class SettingsManager {
  private settingsPath: string;

  constructor(settingsPath: string = './agentSettings.json') {
    this.settingsPath = path.resolve(settingsPath);
  }

  // Load current settings
  public loadSettings(): AgentSettings {
    try {
      const settingsData = fs.readFileSync(this.settingsPath, 'utf8');
      return JSON.parse(settingsData) as AgentSettings;
    } catch (error) {
      throw new Error(`Failed to load settings: ${error}`);
    }
  }

  // Save settings to file
  public saveSettings(settings: AgentSettings): void {
    try {
      const settingsJson = JSON.stringify(settings, null, 2);
      fs.writeFileSync(this.settingsPath, settingsJson, 'utf8');
      console.log('Settings saved successfully');
    } catch (error) {
      throw new Error(`Failed to save settings: ${error}`);
    }
  }

  // Update specific setting paths
  public updateSetting(path: string, value: any): void {
    const settings = this.loadSettings();
    const pathArray = path.split('.');
    
    let current = settings as any;
    for (let i = 0; i < pathArray.length - 1; i++) {
      if (!current[pathArray[i]]) {
        current[pathArray[i]] = {};
      }
      current = current[pathArray[i]];
    }
    
    current[pathArray[pathArray.length - 1]] = value;
    this.saveSettings(settings);
  }

  // Quick methods for common settings
  public updateTemperature(temperature: number): void {
    if (temperature < 0 || temperature > 2) {
      throw new Error('Temperature must be between 0 and 2');
    }
    this.updateSetting('ai_model.temperature', temperature);
  }

  public updateMaxTokens(maxTokens: number): void {
    if (maxTokens < 1) {
      throw new Error('Max tokens must be greater than 0');
    }
    this.updateSetting('ai_model.max_tokens', maxTokens);
  }

  public updateAgentName(name: string): void {
    this.updateSetting('agent.name', name);
  }

  public updateAgentAge(age: number): void {
    this.updateSetting('agent.age', age);
  }

  public updateModel(model: string): void {
    this.updateSetting('ai_model.model', model);
  }

  public toggleLanguageMixing(enabled: boolean): void {
    this.updateSetting('communication.language_mixing.enabled', enabled);
  }

  public updateArabicProbability(probability: number): void {
    if (probability < 0 || probability > 1) {
      throw new Error('Probability must be between 0 and 1');
    }
    this.updateSetting('communication.language_mixing.arabic_probability', probability);
  }

  public updateEnglishProbability(probability: number): void {
    if (probability < 0 || probability > 1) {
      throw new Error('Probability must be between 0 and 1');
    }
    this.updateSetting('communication.language_mixing.english_probability', probability);
  }

  public toggleMoodVariations(enabled: boolean): void {
    this.updateSetting('personality.mood_variations.enabled', enabled);
  }

  public updateMoodChangeProbability(probability: number): void {
    if (probability < 0 || probability > 1) {
      throw new Error('Probability must be between 0 and 1');
    }
    this.updateSetting('personality.mood_variations.change_probability', probability);
  }

  public toggleEmojis(enabled: boolean): void {
    this.updateSetting('communication.response_style.emoji_usage.enabled', enabled);
  }

  public updateEmojiFrequency(frequency: 'low' | 'moderate' | 'high'): void {
    this.updateSetting('communication.response_style.emoji_usage.frequency', frequency);
  }

  public toggleTypos(enabled: boolean): void {
    this.updateSetting('communication.response_style.typos_and_mistakes.enabled', enabled);
  }

  public updateTypoProbability(probability: number): void {
    if (probability < 0 || probability > 1) {
      throw new Error('Probability must be between 0 and 1');
    }
    this.updateSetting('communication.response_style.typos_and_mistakes.probability', probability);
  }

  public updateBusyProbability(probability: number): void {
    if (probability < 0 || probability > 1) {
      throw new Error('Probability must be between 0 and 1');
    }
    this.updateSetting('behavioral_patterns.availability.busy_probability', probability);
  }

  public toggleAvailability(enabled: boolean): void {
    this.updateSetting('behavioral_patterns.availability.sometimes_busy', enabled);
  }

  public addSlangPhrase(type: 'omani_gulf' | 'english_casual' | 'mixed_expressions', phrase: string): void {
    const settings = this.loadSettings();
    settings.communication.slang[type].push(phrase);
    this.saveSettings(settings);
  }

  public removeSlangPhrase(type: 'omani_gulf' | 'english_casual' | 'mixed_expressions', phrase: string): void {
    const settings = this.loadSettings();
    const index = settings.communication.slang[type].indexOf(phrase);
    if (index > -1) {
      settings.communication.slang[type].splice(index, 1);
      this.saveSettings(settings);
    }
  }

  public addInterest(interest: string): void {
    const settings = this.loadSettings();
    if (!settings.personality.interests.includes(interest)) {
      settings.personality.interests.push(interest);
      this.saveSettings(settings);
    }
  }

  public removeInterest(interest: string): void {
    const settings = this.loadSettings();
    const index = settings.personality.interests.indexOf(interest);
    if (index > -1) {
      settings.personality.interests.splice(index, 1);
      this.saveSettings(settings);
    }
  }

  public addBusyResponse(response: string): void {
    const settings = this.loadSettings();
    settings.behavioral_patterns.availability.busy_responses.push(response);
    this.saveSettings(settings);
  }

  public removeBusyResponse(response: string): void {
    const settings = this.loadSettings();
    const index = settings.behavioral_patterns.availability.busy_responses.indexOf(response);
    if (index > -1) {
      settings.behavioral_patterns.availability.busy_responses.splice(index, 1);
      this.saveSettings(settings);
    }
  }

  // Get current setting value
  public getSetting(path: string): any {
    const settings = this.loadSettings();
    const pathArray = path.split('.');
    
    let current = settings as any;
    for (const key of pathArray) {
      if (current[key] === undefined) {
        return undefined;
      }
      current = current[key];
    }
    
    return current;
  }

  // Backup and restore settings
  public backupSettings(backupPath?: string): void {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const defaultBackupPath = `./agentSettings.backup.${timestamp}.json`;
    const finalBackupPath = backupPath || defaultBackupPath;
    
    const settings = this.loadSettings();
    fs.writeFileSync(finalBackupPath, JSON.stringify(settings, null, 2), 'utf8');
    console.log(`Settings backed up to: ${finalBackupPath}`);
  }

  public restoreSettings(backupPath: string): void {
    try {
      const backupData = fs.readFileSync(backupPath, 'utf8');
      const backupSettings = JSON.parse(backupData) as AgentSettings;
      this.saveSettings(backupSettings);
      console.log(`Settings restored from: ${backupPath}`);
    } catch (error) {
      throw new Error(`Failed to restore settings: ${error}`);
    }
  }

  // Reset to default settings
  public resetToDefaults(): void {
    // This would reset to the default configuration
    // You might want to keep a default settings file for this
    console.log('Reset to defaults - implement based on your default configuration');
  }

  // Validate settings
  public validateSettings(): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    try {
      const settings = this.loadSettings();
      
      // Validate temperature
      if (settings.ai_model.temperature < 0 || settings.ai_model.temperature > 2) {
        errors.push('Temperature must be between 0 and 2');
      }
      
      // Validate max tokens
      if (settings.ai_model.max_tokens < 1) {
        errors.push('Max tokens must be greater than 0');
      }
      
      // Validate probabilities
      const probabilities = [
        'personality.mood_variations.change_probability',
        'communication.language_mixing.arabic_probability',
        'communication.language_mixing.english_probability',
        'communication.response_style.typos_and_mistakes.probability',
        'behavioral_patterns.availability.busy_probability'
      ];
      
      probabilities.forEach(path => {
        const value = this.getSetting(path);
        if (typeof value === 'number' && (value < 0 || value > 1)) {
          errors.push(`${path} must be between 0 and 1`);
        }
      });
      
      return { valid: errors.length === 0, errors };
    } catch (error) {
      errors.push(`Failed to validate settings: ${error}`);
      return { valid: false, errors };
    }
  }
}

export default SettingsManager;
