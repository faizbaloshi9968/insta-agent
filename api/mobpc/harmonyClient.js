/**
 * Harmony Client for MOBPC Chatbot
 * 
 * GPT-OSS-20B integration with Harmony response format
 * to provide natural responses without additional modification layers.
 */

const { HfInference } = require('@huggingface/inference');

// Initialize Hugging Face client with API key from environment variable
const hf = new HfInference(process.env.HUGGINGFACE_API_KEY);

// Model name
const MODEL_ID = "openai/gpt-oss-20b";

// REFACTOR 2024: Load settings from unified config
const fs = require('fs');
const path = require('path');

/**
 * Get recommended model parameters from agent settings
 * @returns {Object} Model parameters
 */
function getParameters() {
  try {
    const settings = JSON.parse(fs.readFileSync(path.join(__dirname, '../../config/agent_settings.json'), 'utf8'));
    const modelSettings = settings.ai_model;
    return {
      temperature: modelSettings.temperature || 0.9,
      max_tokens: modelSettings.max_tokens || 300,
      top_p: modelSettings.top_p || 0.95,
      frequency_penalty: modelSettings.frequency_penalty || 0.5,
      presence_penalty: modelSettings.presence_penalty || 0.5
    };
  } catch (error) {
    // Fallback parameters
    return {
      temperature: 0.9,
      max_tokens: 300,
      top_p: 0.95,
      frequency_penalty: 0.5,
      presence_penalty: 0.5
    };
  }
}

/**
 * Generate response using GPT-OSS-20B with Harmony format
 * 
 * @param {Object} options Configuration options
 * @param {Array} options.messages Array of message objects with role and content
 * @param {Object} options.params Model parameters
 * @returns {Promise<String>} Generated response
 */
async function generateWithHarmony({ messages, params = {} }) {
  try {
    console.log("🚀 Generating response with GPT-OSS-20B (Harmony format)...");
    
    // Merge default and custom parameters
    const modelParams = {
      ...getParameters(),
      ...params
    };
    
    // Call the Hugging Face API using chat completion
    const response = await hf.chatCompletion({
      model: MODEL_ID,
      messages: messages,
      temperature: modelParams.temperature,
      max_tokens: modelParams.max_tokens,
      top_p: modelParams.top_p,
    });
    
    // Process and return the response
    console.log("✅ GPT-OSS-20B response received");
    
    if (response.choices && response.choices.length > 0) {
      return response.choices[0].message.content;
    } else {
      throw new Error("No response choices returned from GPT-OSS-20B");
    }
  } catch (error) {
    console.error("❌ Error generating response with GPT-OSS-20B:", error);
    throw new Error(`GPT-OSS-20B API error: ${error.message}`);
  }
}

module.exports = {
  generateWithHarmony,
  getParameters,
  MODEL_ID
};
