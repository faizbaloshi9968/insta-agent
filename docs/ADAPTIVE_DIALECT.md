# Adaptive Phrase Memory System

This document explains the Adaptive Phrase Memory system implemented for the MOBPC Instagram Chatbot. The system enables the chatbot to dynamically learn and use user-specific phrases and slang, especially in Arabic, making conversations more personalized and naturally Omani/Khaleeji.

## Core Features

- **Dynamic Phrase Learning**: Automatically extracts and learns new phrases from user messages
- **Dialect Consistency**: Ensures responses maintain Omani/Khaleeji dialect even when users use other dialects
- **Natural Integration**: Incorporates learned phrases in a natural, non-forced manner
- **Memory Management**: Stores phrases with frequency tracking and automatic pruning
- **Dialect Protection**: Avoids adopting non-Khaleeji dialects (Egyptian, Levantine)

## System Components

### 1. Phrase Memory Manager (`phraseMemoryManager.ts`)
- Extracts and stores phrases from user messages
- Tracks phrase frequency and recency
- Categorizes phrases by language, dialect, and type
- Manages memory limits and pruning

### 2. Adaptive Dialect Enhancer (`adaptiveDialectEnhancer.ts`)
- Integrates learned phrases into the AI prompt
- Ensures dialect consistency in responses
- Optimizes AI parameters for natural language

### 3. Integration Layer (`adaptiveDialectIntegration.ts`)
- Connects the Adaptive Phrase Memory with the main application
- Provides a simplified API for using the system

## How It Works

### Phrase Extraction Process

1. **User Message Analysis**:
   - The system analyzes each incoming user message
   - Applies pattern matching to detect interesting phrases
   - Filters out stopwords, URLs, and other irrelevant content

2. **Phrase Storage**:
   - New phrases are stored in `phrase_memory.json`
   - Each phrase includes language, frequency, dialect info
   - Phrases are only "adopted" after seen 3+ times

3. **Prompt Enhancement**:
   - Before generating an AI response, relevant phrases are selected
   - These phrases are injected into the system prompt:
   ```
   You are MOBPC Chat Agent.
   Maintain a Khaleeji Omani Arabic tone.
   
   Use these words or expressions naturally when appropriate:
   حياك, شلونك, خوش, تبي, ما غالية, رهيب
   ```

4. **Dialect Protection**:
   - Response is checked for non-Khaleeji dialect markers
   - System adjusts future prompts to reinforce Omani dialect

## Configuration

The system uses these runtime parameters:

```javascript
{
  temperature: 0.85,
  top_p: 0.9,
  presence_penalty: 0.7,
  frequency_penalty: 0.6,
  max_tokens: 512
}
```

## Phrase Memory Structure

The phrase memory is stored in `data/phrase_memory.json` with this structure:

```json
{
  "phrases": {
    "حياك": {
      "text": "حياك",
      "language": "ar",
      "frequency": 5,
      "firstSeen": 1697010367000,
      "lastSeen": 1697010367000,
      "dialect": "omani"
    },
    "gaming pc": {
      "text": "gaming PC",
      "language": "en",
      "frequency": 3,
      "firstSeen": 1697010367000,
      "lastSeen": 1697010367000,
      "category": "gaming"
    }
  },
  "stats": {
    "totalPhrases": 15,
    "arabicPhrases": 12,
    "englishPhrases": 3,
    "lastUpdated": 1697010367000,
    "userCount": 1
  },
  "users": {
    "user123": {
      "id": "user123",
      "favoriteExpressions": ["gaming pc", "rtx 4080", "تبي", "شلونك"],
      "lastInteraction": 1697010367000
    }
  },
  "version": "1.0.0"
}
```

## Integration Guide

### Step 1: Initialize the System

```typescript
import adaptiveDialect from './adaptiveDialectIntegration';

// Schedule weekly exports for fine-tuning
adaptiveDialect.scheduleWeeklyExport();
```

### Step 2: Process User Messages

```typescript
async function handleInstagramMessage(userId: string, message: string) {
  // Learn from user message
  adaptiveDialect.processIncomingMessage(userId, message);
  
  // Your existing message handling code...
  // ...
}
```

### Step 3: Enhance AI Prompts

```typescript
async function generateAIResponse(userId: string, userMessage: string) {
  // Get your base prompt
  const basePrompt = "Your system prompt here...";
  
  // Enhance with learned phrases
  const enhancedPrompt = adaptiveDialect.enhanceSystemPrompt(userId, basePrompt);
  
  // Get optimized parameters
  const aiParams = adaptiveDialect.getDialectOptimizedParameters();
  
  // Generate response using your AI service
  const response = await yourAIService.generateResponse(enhancedPrompt, aiParams);
  
  // Ensure dialect consistency
  return adaptiveDialect.ensureDialectConsistency(response, userMessage);
}
```

## Example Conversation

**User**: "ازيك يا باشا، عايز اعرف اسعار الكمبيوتر عندكم" (Egyptian dialect)

**System**: Detects Egyptian dialect, enhances prompt with Khaleeji phrases

**Bot**: "هلا والله صديقي، شخبارك؟ نقدر نساعدك في موبي سي. تبي تشوف العروض الجديدة؟" (Responds in Khaleeji dialect)

**User**: "تبون تسوون لي بيلد قيمنق؟ أبا سيتب كامل" (Khaleeji with gaming terms)

**System**: Learns new phrases: "بيلد قيمنق", "سيتب كامل"

**Bot**: "حياك! خوش اختيار. نقدر نسوي لك بيلد قيمنق كامل ورهيب. تبي تعرف التفاصيل والأسعار؟" (Uses learned phrases naturally)

## Maintenance and Exports

- The system automatically manages phrase memory limits (max 500 phrases)
- Weekly exports can be scheduled for offline analysis or fine-tuning
- Export formats include JSON and CSV

```typescript
// Manual export example
const exportPath = adaptiveDialect.exportLearnedPhrases('csv');
console.log(`Exported phrases to: ${exportPath}`);
```

## Testing

You can test the adaptive dialect system by running:

```
node test-adaptive-dialect.js
```

This will demonstrate how the system learns phrases and maintains dialect consistency through a sample conversation.

## Future Enhancements

1. **LoRA Fine-tuning**: The exported phrase data can be used to create a custom "Omani Tone Adapter" for fine-tuning the base AI model
2. **Advanced Dialect Detection**: Implement more sophisticated dialect classification
3. **User-specific Adaptation**: Further personalize responses based on each user's language patterns
