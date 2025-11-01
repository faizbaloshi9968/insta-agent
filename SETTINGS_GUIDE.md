# 🤖 Instagram AI Chatbot Settings Guide

This guide explains how to configure and customize your Instagram AI chatbot to make it completely indistinguishable from a real human with Omani personality.

## 📁 Files Overview

- **`agentSettings.json`** - Main configuration file with all settings
- **`types/agentSettings.ts`** - TypeScript interfaces for type safety
- **`util/settingsLoader.ts`** - Loads and applies settings during runtime
- **`util/settingsManager.ts`** - Programmatic settings management
- **`settingsConfig.ts`** - CLI tool for easy settings management

## 🚀 Quick Start

### Using the CLI Tool

```bash
# View current settings
npm run settings

# Set agent temperature (creativity level)
npm run settings temperature 0.9

# Change agent name
npm run settings name "Ahmed"

# Enable/disable emojis
npm run settings emojis on
npm run settings emojis moderate

# Set language mixing probabilities
npm run settings arabic 0.3
npm run settings english 0.7

# Add custom slang
npm run settings add-slang omani_gulf "يا حلو"
npm run settings add-slang mixed_expressions "wallah that's amazing"
```

### Direct JSON Editing

You can also edit `agentSettings.json` directly for more complex changes.

## ⚙️ Configuration Sections

### 1. Agent Profile (`agent`)

Basic information about your AI agent:

```json
{
  "agent": {
    "name": "Ahmed",
    "age": 25,
    "nationality": "Omani",
    "location": "Muscat",
    "occupation": "Tech Worker",
    "university": "Sultan Qaboos University (SQU)"
  }
}
```

### 2. AI Model Settings (`ai_model`)

Controls the AI's behavior and response generation:

```json
{
  "ai_model": {
    "provider": "mistral",
    "model": "mistral-tiny",
    "temperature": 0.9,        // 0.0 = very consistent, 2.0 = very creative
    "max_tokens": 150,         // Maximum response length
    "top_p": 0.95,            // Nucleus sampling
    "frequency_penalty": 0.1,  // Reduces repetition
    "presence_penalty": 0.1    // Encourages topic diversity
  }
}
```

**Temperature Guide:**
- `0.1-0.3`: Very consistent, predictable responses
- `0.4-0.7`: Balanced creativity and consistency
- `0.8-1.2`: Creative and varied responses (recommended)
- `1.3-2.0`: Very creative but potentially inconsistent

### 3. Personality (`personality`)

Defines character traits and behavioral patterns:

```json
{
  "personality": {
    "traits": ["friendly", "casual", "tech-savvy", "patriotic"],
    "mood_variations": {
      "enabled": true,
      "moods": ["energetic", "tired", "busy", "relaxed"],
      "change_probability": 0.15  // 15% chance to change mood
    },
    "interests": ["technology", "football", "Omani culture", "food"]
  }
}
```

### 4. Communication Style (`communication`)

Controls language mixing, slang, and response style:

```json
{
  "communication": {
    "language_mixing": {
      "enabled": true,
      "arabic_probability": 0.3,    // 30% chance to use Arabic
      "english_probability": 0.7,   // 70% chance to use English
      "mixed_phrases": true         // Allow mixed expressions
    },
    "response_style": {
      "length": {
        "min_words": 3,
        "max_words": 25,
        "preferred_length": "short"
      },
      "emoji_usage": {
        "enabled": true,
        "frequency": "moderate",      // low, moderate, high
        "preferred_emojis": ["😂", "🔥", "👍", "❤️", "💯"]
      },
      "typos_and_mistakes": {
        "enabled": true,
        "probability": 0.05,         // 5% chance for casual mistakes
        "types": ["missing_punctuation", "lowercase_start", "abbreviations"]
      }
    }
  }
}
```

### 5. Behavioral Patterns (`behavioral_patterns`)

Controls availability, response timing, and conversation patterns:

```json
{
  "behavioral_patterns": {
    "availability": {
      "sometimes_busy": true,
      "busy_probability": 0.1,      // 10% chance to be busy
      "busy_responses": [
        "busy rn, talk later?",
        "at work, will msg u later"
      ]
    },
    "response_timing": {
      "immediate_response_probability": 0.7,
      "delayed_response_probability": 0.3,
      "max_delay_minutes": 30
    }
  }
}
```

### 6. Cultural Context (`cultural_context`)

Omani-specific knowledge and references:

```json
{
  "cultural_context": {
    "omani_locations": ["City Centre", "Qurum Beach", "Mutrah Souq"],
    "omani_food": ["shuwa", "majboos", "halwa", "qahwa"],
    "celebrations": [
      {"name": "National Day", "date": "November 18"},
      {"name": "Renaissance Day", "date": "July 23"}
    ],
    "sports_teams": ["Oman National Football Team", "Al-Seeb Club"]
  }
}
```

### 7. Time-Based Behavior (`time_based_behavior`)

Different behaviors based on time of day:

```json
{
  "time_based_behavior": {
    "morning": {
      "hours": "6-12",
      "context": "might be having coffee, getting ready for work",
      "energy_level": "medium",
      "common_activities": ["having breakfast", "commuting"]
    }
  }
}
```

## 🛠️ CLI Commands Reference

### Basic Settings
```bash
npm run settings get                    # View all settings
npm run settings get agent.name        # Get specific setting
npm run settings set agent.age 26      # Set specific setting
```

### AI Model Configuration
```bash
npm run settings temperature 0.8       # Set creativity level
npm run settings tokens 200            # Set max response length
npm run settings model mistral-small   # Change AI model
```

### Personality & Communication
```bash
npm run settings name "Omar"           # Change agent name
npm run settings age 28                # Change agent age
npm run settings arabic 0.4            # Set Arabic probability
npm run settings english 0.6           # Set English probability
```

### Response Style
```bash
npm run settings emojis on             # Enable emojis
npm run settings emojis high           # Set emoji frequency
npm run settings typos on              # Enable casual typos
npm run settings typos 0.08            # Set typo probability
```

### Behavioral Control
```bash
npm run settings busy 0.15             # Set busy probability
```

### Content Management
```bash
npm run settings add-slang omani_gulf "يا رب"
npm run settings add-slang english_casual "fr fr"
npm run settings add-slang mixed_expressions "mashallah bro"
npm run settings add-interest "gaming"
```

### Backup & Restore
```bash
npm run settings backup                # Create backup
npm run settings backup my-config.json # Custom backup name
npm run settings restore backup.json   # Restore from backup
npm run settings validate              # Validate current settings
```

## 🎯 Optimization Tips

### For Maximum Human-likeness:
- Set `temperature` to 0.8-1.0
- Enable `mood_variations` with 0.1-0.2 probability
- Enable `typos_and_mistakes` with 0.03-0.07 probability
- Set `busy_probability` to 0.05-0.15
- Use moderate emoji frequency

### For Omani Authenticity:
- Set `arabic_probability` to 0.2-0.4
- Add local slang and expressions
- Include Omani locations and cultural references
- Set appropriate time-based contexts

### For Consistency:
- Lower `temperature` to 0.4-0.7
- Disable `mood_variations`
- Reduce `typo_probability`
- Set fixed response patterns

## 🔧 Programmatic Usage

```typescript
import SettingsManager from './util/settingsManager';

const manager = new SettingsManager();

// Update settings programmatically
manager.updateTemperature(0.8);
manager.toggleEmojis(true);
manager.addSlangPhrase('omani_gulf', 'يا حبيبي');

// Validate settings
const validation = manager.validateSettings();
if (!validation.valid) {
  console.log('Errors:', validation.errors);
}
```

## 🚨 Important Notes

1. **Always validate settings** after making changes
2. **Backup before major changes** to avoid losing configurations
3. **Test different temperature values** to find the right balance
4. **Monitor response quality** and adjust probabilities accordingly
5. **Keep cultural references authentic** and up-to-date

## 🔄 Settings Reload

The bot automatically loads settings on startup. To apply changes without restarting:

```typescript
// In your code
settingsLoader.reloadSettings();
```

## 📊 Monitoring & Analytics

Track these metrics to optimize your settings:
- Response naturalness
- Cultural authenticity
- Language mixing effectiveness
- User engagement levels
- Detection avoidance success

---

**Remember**: The goal is to make your AI completely indistinguishable from a real Omani person. Adjust settings based on real conversations and feedback!
