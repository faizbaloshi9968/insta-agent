# Question Control System

This document explains how the MOBPC Instagram Chatbot controls its question-asking behavior to create more human-like, natural conversations.

## Problem Statement

AI chatbots often ask too many questions at once, which can feel overwhelming and unnatural to users. The image example shows the bot asking 4 questions in a single message:

1. Do you want a complete build or just a graphics card?
2. What's your budget for additional components?
3. Do you prefer Intel or AMD?
4. Do you want something ready for delivery or build with specific parts?

Human customer service agents typically ask only one question at a time and focus on the most important information they need next.

## Solution

The Question Control system ensures:

1. **One question per message**: The bot will ask at most one question in each message
2. **Only ask when necessary**: The bot will avoid asking questions it already knows the answers to
3. **Priority-based selection**: When multiple questions are possible, the most important one is selected
4. **Natural integration**: Questions feel natural and conversational, not scripted

## How It Works

### 1. Question Detection

The system analyzes each outgoing message to detect questions using:
- Question marks
- Question words (what, which, how, etc.)
- Preference indicators (would you like, do you want, etc.)
- Arabic question patterns (هل, كيف, etc.)

### 2. Question Prioritization

When multiple questions are detected, they're prioritized in this order:

1. **Clarification** - Questions that clarify understanding
2. **Preference** - Questions about user preferences
3. **Budget** - Questions about price range or budget
4. **Technical** - Questions about technical specifications
5. **Logistics** - Questions about delivery, timing, etc.

### 3. Context Awareness

The bot maintains a memory of what it already knows about the user:
- Previous budget mentions (500 OMR)
- Brand preferences (AMD, ASUS, etc.)
- Products of interest (gaming PC, monitors, etc.)

If the bot already knows certain information, it will avoid asking redundant questions.

### 4. Natural Response Construction

The optimized response is constructed to:
- Maintain the informational content of the original message
- Keep the conversational and helpful tone
- Include only the single highest priority question (if needed)
- Place the question in a natural position in the message

## Configuration Options

The question control system is configurable through `agentConfig.js`:

```javascript
message_rules: {
  questions: {
    max_per_message: 1,           // Maximum questions allowed per message
    only_when_needed: true,       // Only ask when information is required
    priority_order: [             // Question priority order
      "clarification",
      "preference",
      "budget",
      "technical",
      "logistics"
    ],
    allow_followup_question: false // Whether to allow follow-up questions
  }
}
```

## Examples

### Before:
```
I need to know a few things to help you:
1) What games do you play mostly?
2) What's your budget for the gaming PC?
3) Do you prefer Intel or AMD?
4) Do you need peripherals like keyboard and monitor too?
```

### After:
```
I can help you find the perfect gaming PC! What games do you play mostly?
```

## Testing

You can test the question control system by running:

```
node test-question-control.js
```

This will demonstrate how the system optimizes various responses and handles a complete conversation.

## Benefits

- **More natural conversations**: Users feel like they're chatting with a real person
- **Less overwhelming**: One question at a time is easier for users to process
- **Better response rates**: Users are more likely to answer a single question
- **Context-aware**: The system builds on previous information naturally
- **Human-like**: Real humans don't ask multiple questions at once in chat
