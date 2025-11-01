import fs from 'fs';
import path from 'path';
import { AgentSettings, MessageContext, EnhancedMessage } from '../types/agentSettings';

class SettingsLoader {
  private settings: AgentSettings | null = null;
  private settingsPath: string;

  constructor(settingsPath: string = './agentSettings.json') {
    this.settingsPath = path.resolve(settingsPath);
    this.loadSettings();
  }

  private loadSettings(): void {
    try {
      const settingsData = fs.readFileSync(this.settingsPath, 'utf8');
      this.settings = JSON.parse(settingsData) as AgentSettings;
      console.log('Agent settings loaded successfully');
    } catch (error) {
      console.error('Error loading agent settings:', error);
      throw new Error('Failed to load agent settings');
    }
  }

  public reloadSettings(): void {
    this.loadSettings();
  }

  public getSettings(): AgentSettings {
    if (!this.settings) {
      throw new Error('Settings not loaded');
    }
    return this.settings;
  }

  public getRandomMood(): string {
    const settings = this.getSettings();
    if (!settings.personality.mood_variations.enabled) {
      return 'normal';
    }

    const shouldChangeMood = Math.random() < settings.personality.mood_variations.change_probability;
    if (!shouldChangeMood) {
      return 'normal';
    }

    const moods = settings.personality.mood_variations.moods;
    return moods[Math.floor(Math.random() * moods.length)];
  }

  public getTimeBasedContext(): MessageContext {
    const settings = this.getSettings();
    const currentHour = new Date().getHours();
    
    let timeContext;
    let timeOfDay;

    if (currentHour >= 6 && currentHour < 12) {
      timeContext = settings.time_based_behavior.morning;
      timeOfDay = 'morning';
    } else if (currentHour >= 12 && currentHour < 17) {
      timeContext = settings.time_based_behavior.afternoon;
      timeOfDay = 'afternoon';
    } else if (currentHour >= 17 && currentHour < 22) {
      timeContext = settings.time_based_behavior.evening;
      timeOfDay = 'evening';
    } else {
      timeContext = settings.time_based_behavior.night;
      timeOfDay = 'night';
    }

    const mood = this.getRandomMood();
    const contextPrompt = `\n\nContext: It's ${timeOfDay}. You ${timeContext.context}. Current mood: ${mood}. Energy level: ${timeContext.energy_level}.`;

    return {
      timeOfDay,
      mood,
      energyLevel: timeContext.energy_level,
      commonActivities: timeContext.common_activities,
      contextPrompt
    };
  }

  public shouldBeBusy(): boolean {
    const settings = this.getSettings();
    if (!settings.behavioral_patterns.availability.sometimes_busy) {
      return false;
    }
    return Math.random() < settings.behavioral_patterns.availability.busy_probability;
  }

  public getBusyResponse(): string {
    const settings = this.getSettings();
    const responses = settings.behavioral_patterns.availability.busy_responses;
    return responses[Math.floor(Math.random() * responses.length)];
  }

  public shouldUseSlang(): { useArabic: boolean; useEnglish: boolean; useMixed: boolean } {
    const settings = this.getSettings();
    const langMixing = settings.communication.language_mixing;
    
    if (!langMixing.enabled) {
      return { useArabic: false, useEnglish: true, useMixed: false };
    }

    const arabicChance = Math.random() < langMixing.arabic_probability;
    const englishChance = Math.random() < langMixing.english_probability;
    const mixedChance = langMixing.mixed_phrases && Math.random() < 0.2;

    return {
      useArabic: arabicChance,
      useEnglish: englishChance,
      useMixed: mixedChance
    };
  }

  public getRandomSlang(type: 'omani_gulf' | 'english_casual' | 'mixed_expressions'): string {
    const settings = this.getSettings();
    const slangArray = settings.communication.slang[type];
    return slangArray[Math.floor(Math.random() * slangArray.length)];
  }

  public shouldAddTypos(): boolean {
    const settings = this.getSettings();
    return settings.communication.response_style.typos_and_mistakes.enabled &&
           Math.random() < settings.communication.response_style.typos_and_mistakes.probability;
  }

  public getRandomEmoji(): string {
    const settings = this.getSettings();
    const emojis = settings.communication.response_style.emoji_usage.preferred_emojis;
    return emojis[Math.floor(Math.random() * emojis.length)];
  }

  public shouldAddEmoji(): boolean {
    const settings = this.getSettings();
    const emojiConfig = settings.communication.response_style.emoji_usage;
    
    if (!emojiConfig.enabled) return false;
    
    const frequency = emojiConfig.frequency;
    let probability = 0.3; // default moderate
    
    if (frequency === 'low') probability = 0.1;
    else if (frequency === 'high') probability = 0.6;
    
    return Math.random() < probability;
  }

  public enhanceMessages(messages: any[]): EnhancedMessage[] {
    const context = this.getTimeBasedContext();
    // Use Array.from() for better compatibility
    const enhancedMessages = Array.from(messages);
    
    // Add context to the last message
    if (enhancedMessages.length > 0) {
      enhancedMessages[enhancedMessages.length - 1].content += context.contextPrompt;
    }
    
    return enhancedMessages;
  }

  public getAIModelConfig() {
    const settings = this.getSettings();
    return settings.ai_model;
  }

  public validateSettings(): boolean {
    try {
      const settings = this.getSettings();
      
      // Basic validation
      if (!settings.agent || !settings.personality || !settings.communication) {
        return false;
      }
      
      if (settings.ai_model.temperature < 0 || settings.ai_model.temperature > 2) {
        console.warn('Temperature should be between 0 and 2');
        return false;
      }
      
      if (settings.ai_model.max_tokens < 1) {
        console.warn('Max tokens should be greater than 0');
        return false;
      }
      
      return true;
    } catch (error) {
      console.error('Settings validation failed:', error);
      return false;
    }
  }
}

export default SettingsLoader;
