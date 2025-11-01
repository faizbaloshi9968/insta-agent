# Conversation Memory System

This document explains the conversation memory system implemented for the MOBPC Instagram Chatbot. The system enables the chatbot to maintain context, remember user preferences, and refer back to previous parts of the conversation naturally.

## Core Features

- **Remembers last 10 messages** to maintain conversation context
- **Tracks topics** the user has asked about (e.g., "looking for gaming PC")
- **Refers back naturally** to previous topics in a human-like way
- **Detects conversation resets** when users return after a long absence
- **Extracts entities and preferences** like budget, preferred brands, etc.

## System Components

The conversation memory system consists of these main components:

### 1. Conversation Memory (`conversationMemory.ts`)
- Stores and retrieves conversation history
- Tracks topics and user preferences
- Handles the persistence of data

### 2. Context Controller (`contextController.ts`)
- Extracts topics and entities from messages
- Generates natural references to previous topics
- Controls conversation flow and resets

### 3. Response Generator (`responseGenerator.ts`) 
- Enhances AI responses with contextual information
- Creates context-aware prompts for the AI
- Ensures natural conversation flow

### 4. Memory Integration (`memoryIntegration.ts`)
- Provides a simple interface to use the memory system
- Connects the memory components to the main application
- Handles maintenance and cleanup

## How It Works

### Conversation Flow

1. **User sends a message** to the Instagram chatbot
2. **System analyzes the message** for topics and entities
3. **Memory is checked** for previous context and preferences
4. **AI prompt is generated** with relevant context from memory
5. **AI response is enhanced** with natural references to previous context
6. **Enhanced response is sent** to the user
7. **Conversation is stored** for future context

### Reference Generation

The system naturally refers back to previous topics using phrases like:
- "You mentioned you're looking for a gaming setup under 500 OMR, right?"
- "You said you liked ASUS — want me to show you another model?"
- "Based on the games you mentioned (Fortnite and CoD), this PC would be perfect..."

### Conversation Resets

When a user returns after a significant time (default: 24 hours):
1. The system **detects the conversation reset**
2. It **greets the returning user** appropriately
3. It **maintains previous context knowledge** to refer back when relevant
4. The chatbot can **acknowledge the return** naturally

## Integration Guide

### Step 1: Initialize the Memory System

```typescript
import memory from './memoryIntegration';

// Initialize when your application starts
memory.initializeMemorySystem();
```

### Step 2: Process User Messages

```typescript
async function handleInstagramMessage(userId: string, messageText: string) {
  // Generate AI prompt with conversation context
  const contextualPrompt = memory.generateContextAwarePrompt(userId, messageText);
  
  // Get response from your AI service
  const aiResponse = await yourAIService.generateResponse(contextualPrompt);
  
  // Enhance response with conversation memory
  const enhancedResponse = memory.processUserMessage(userId, messageText, aiResponse);
  
  // Check if this is a returning user
  const returningGreeting = memory.handleReturningUser(userId);
  
  // Final response with greeting if applicable
  const finalResponse = returningGreeting 
    ? `${returningGreeting} ${enhancedResponse}`
    : enhancedResponse;
    
  return finalResponse;
}
```

### Step 3: Maintain the Memory System

```typescript
// Schedule this to run periodically (e.g., once a day)
function scheduledMaintenance() {
  memory.performMemoryMaintenance();
}
```

## Configuration

The memory system uses the central agent configuration. You can adjust these settings in `agentConfig.ts`:

```typescript
memory: {
  store_context: true,
  context_lifespan_days: 30,  // How long to keep conversations
  track_preferences: true,
  remember: [
    "user_name",
    "preferred_products",
    "budget_range",
    "previous_inquiries",
    "favorite_games",
    "technical_preferences"
  ]
}
```

## Example Use Cases

### Remembering Budget

```
User: "I'm looking for a gaming PC under 500 OMR"
Bot: "Great! I can show you several options under 500 OMR."

[Later in the conversation or next day]

User: "What monitors do you recommend?"
Bot: "Based on your 500 OMR budget for the PC, I'd suggest the ASUS VG24VQ. It's a great balance of price and performance."
```

### Recalling Preferences

```
User: "I prefer AMD processors"
Bot: "AMD is an excellent choice for gaming PCs."

[Later in the conversation]

User: "What graphics card would you recommend?"
Bot: "Since you mentioned you like AMD, the Radeon RX 6700 XT would pair perfectly with an AMD processor."
```

### Conversation Reset

```
[User returns after 2 days]

User: "Hi there"
Bot: "Hey there! Welcome back. Were you still interested in that gaming PC we discussed earlier? Or can I help you with something new today?"
```

## Directory Structure

```
/util
  /conversationMemory.ts    # Core memory storage
  /contextController.ts     # Topic extraction and context management
  /responseGenerator.ts     # Response enhancement with context
/memoryIntegration.ts       # Main integration interface
/data
  /memory                   # Directory for persisted memory files
/examples
  /conversationMemoryDemo.ts        # Example implementation
  /instagramBotIntegration.ts       # Instagram integration example
```

## Maintenance and Scaling

- Memory files are stored in `data/memory/` as JSON files
- Old conversations are automatically cleaned up after the configured lifespan
- The system is designed to handle thousands of users with minimal performance impact
