import fs from 'fs';
import path from 'path';
import SettingsManager from './settingsManager';
import { AgentSettings } from '../types/agentSettings';

interface Preset {
  name: string;
  description: string;
  settings: Partial<AgentSettings>;
}

class PresetLoader {
  private presetsDir: string;
  private settingsManager: SettingsManager;

  constructor(presetsDir: string = './presets', settingsPath?: string) {
    this.presetsDir = path.resolve(presetsDir);
    this.settingsManager = new SettingsManager(settingsPath);
  }

  public listPresets(): string[] {
    try {
      if (!fs.existsSync(this.presetsDir)) {
        return [];
      }
      
      return fs.readdirSync(this.presetsDir)
        .filter(file => file.endsWith('.json'))
        .map(file => file.replace('.json', ''));
    } catch (error) {
      console.error('Error listing presets:', error);
      return [];
    }
  }

  public loadPreset(presetName: string): Preset {
    const presetPath = path.join(this.presetsDir, `${presetName}.json`);
    
    if (!fs.existsSync(presetPath)) {
      throw new Error(`Preset "${presetName}" not found`);
    }

    try {
      const presetData = fs.readFileSync(presetPath, 'utf8');
      return JSON.parse(presetData) as Preset;
    } catch (error) {
      throw new Error(`Failed to load preset "${presetName}": ${error}`);
    }
  }

  public applyPreset(presetName: string): void {
    const preset = this.loadPreset(presetName);
    const currentSettings = this.settingsManager.loadSettings();
    
    // Deep merge preset settings with current settings
    const mergedSettings = this.deepMerge(currentSettings, preset.settings);
    
    this.settingsManager.saveSettings(mergedSettings);
    console.log(`✅ Applied preset: ${preset.name}`);
    console.log(`📝 Description: ${preset.description}`);
  }

  public createPreset(name: string, description: string, settingsPaths: string[]): void {
    const currentSettings = this.settingsManager.loadSettings();
    const presetSettings: any = {};
    
    // Extract only specified settings paths
    settingsPaths.forEach(path => {
      const value = this.getNestedValue(currentSettings, path);
      if (value !== undefined) {
        this.setNestedValue(presetSettings, path, value);
      }
    });

    const preset: Preset = {
      name,
      description,
      settings: presetSettings
    };

    const presetPath = path.join(this.presetsDir, `${name.toLowerCase().replace(/\s+/g, '-')}.json`);
    
    // Ensure presets directory exists
    if (!fs.existsSync(this.presetsDir)) {
      fs.mkdirSync(this.presetsDir, { recursive: true });
    }

    fs.writeFileSync(presetPath, JSON.stringify(preset, null, 2), 'utf8');
    console.log(`✅ Created preset: ${name}`);
  }

  public getPresetInfo(presetName: string): Preset {
    return this.loadPreset(presetName);
  }

  private deepMerge(target: any, source: any): any {
    const result = { ...target };
    
    for (const key in source) {
      if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        result[key] = this.deepMerge(result[key] || {}, source[key]);
      } else {
        result[key] = source[key];
      }
    }
    
    return result;
  }

  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  private setNestedValue(obj: any, path: string, value: any): void {
    const keys = path.split('.');
    const lastKey = keys.pop()!;
    
    const target = keys.reduce((current, key) => {
      if (!current[key]) current[key] = {};
      return current[key];
    }, obj);
    
    target[lastKey] = value;
  }
}

export default PresetLoader;
