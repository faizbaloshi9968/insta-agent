# Harmony Integration for MOBPC Chatbot

This document outlines the integration of OpenAI's Harmony model into the MOBPC chatbot platform.

## What is Harmony?

Harmony is an advanced conversational model from OpenAI that provides naturally human-like responses without needing additional humanization layers. This model has been trained to deliver authentic conversational experiences while maintaining informational accuracy.

## Changes Made

1. **Model Switch**
   - Replaced GPT-OSS-20B with Harmony
   - Updated configuration files to use OpenAI's model parameters

2. **API Client**
   - Added `harmonyClient.js` using OpenAI's SDK
   - Configured optimal parameters for natural conversation

3. **Simplified Response Processing**
   - Removed all artificial humanization layers
   - Let the Harmony model handle natural conversation directly

4. **System Prompts**
   - Simplified system prompts to be cleaner and more direct
   - Removed specific instructions for humanization

5. **Dependencies**
   - Added OpenAI SDK (v4)
   - Configured environment for OpenAI API key

## Configuration Parameters

For Harmony, we've set the following parameters to ensure natural, human-like conversations:

```javascript
{
  "temperature": 0.9,    // Higher creativity for varied responses
  "top_p": 0.95,         // Diverse token sampling
  "max_tokens": 300,     // Reasonable response length
  "frequency_penalty": 0.5,  // Reduce repetition
  "presence_penalty": 0.5    // Encourage diverse topics
}
```

## Setup Requirements

1. Obtain an API key for OpenAI
2. Add the API key to your `.env` file: `OPENAI_API_KEY=your_key_here`
3. Install dependencies: `npm install`
4. Start the server: `node mobpc.js`

## Knowledge Base Integration

The model will continue to use the existing MOBPC knowledge base for:
- Product information
- Company details
- Stock availability

No predefined phrases, templates, or responses are provided - the Harmony model handles all conversation naturally while accessing the knowledge base as needed.

## Performance Notes

- Response times may vary based on API latency
- The model is capable of bilingual Arabic/English responses
- No additional customization is needed for natural conversation
