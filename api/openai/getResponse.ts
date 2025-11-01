import * as fs from 'fs';
import * as path from 'path';

interface getResponseProps {
  messages: any[];
  language?: 'ar' | 'en';
}

// Load configuration
const arConfig = JSON.parse(fs.readFileSync(path.join(__dirname, '../../config/mobpc_config_ar.json'), 'utf8'));
const enConfig = JSON.parse(fs.readFileSync(path.join(__dirname, '../../config/mobpc_config_en.json'), 'utf8'));

const getResponse = async ({ messages }: getResponseProps) => {
  // Detect language from the last message
  const lastMessage = messages[messages.length - 1]?.content || '';
  const language = detectLanguage(lastMessage);
  
  // Get configuration based on detected language
  const config = language === 'ar' ? arConfig : enConfig;
  const modelConfig = config.model;
  
  // Determine which API to use based on provider
  let apiKey: string | undefined;
  let apiUrl: string;
  const provider = modelConfig.provider;
  
  if (modelConfig.provider === "openai") {
    apiKey = process.env.OPENAI_API_KEY;
    apiUrl = "https://api.openai.com/v1/chat/completions";
    
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY is not set in environment variables");
    }
  } else if (modelConfig.provider === "mistral") {
    apiKey = process.env.MISTRAL_API_KEY;
    apiUrl = "https://api.mistral.ai/v1/chat/completions";
    
    if (!apiKey) {
      throw new Error("MISTRAL_API_KEY is not set in environment variables");
    }
  } else if (modelConfig.provider === "huggingface") {
    apiKey = process.env.HUGGINGFACE_API_KEY || "hf_free"; // Free tier available
    apiUrl = `https://api-inference.huggingface.co/models/${modelConfig.model}`;
  } else if (modelConfig.provider === "groq") {
    apiKey = process.env.GROQ_API_KEY;
    apiUrl = "https://api.groq.com/openai/v1/chat/completions";
    
    if (!apiKey) {
      throw new Error("GROQ_API_KEY is not set in environment variables. Get free key from https://console.groq.com/");
    }
  } else {
    throw new Error(`Unsupported AI provider: ${modelConfig.provider}`);
  }

  try {
    // Validate settings before proceeding
    if (!settingsLoader.validateSettings()) {
      throw new Error("Invalid agent settings configuration");
    }

    console.log(`Calling ${modelConfig.provider.toUpperCase()} API with enhanced settings...`);
    console.log(`API URL: ${apiUrl}`);
    console.log(`Model: ${modelConfig.model}`);
    
    // Check if agent should be busy
    if (settingsLoader.shouldBeBusy()) {
      console.log("Agent is currently busy");
      return settingsLoader.getBusyResponse();
    }
    
    // Enhance messages with context from settings
    const enhancedMessages = settingsLoader.enhanceMessages(messages);
    
    let requestBody: any;
    let headers: any = {
      "Content-Type": "application/json",
    };

    if (modelConfig.provider === "huggingface") {
      // Hugging Face format - get the last user message
      const lastMessage = enhancedMessages[enhancedMessages.length - 1];
      const userInput = lastMessage?.content || '';
      
      requestBody = {
        inputs: userInput,
        parameters: {
          temperature: modelConfig.temperature,
          max_length: modelConfig.max_tokens + userInput.length,
          top_p: modelConfig.top_p,
          do_sample: true,
          pad_token_id: 50256
        },
        options: {
          wait_for_model: true
        }
      };
      
      headers["Authorization"] = `Bearer ${apiKey}`;
    } else {
      // OpenAI/Mistral/Groq format
      headers["Authorization"] = `Bearer ${apiKey}`;
      requestBody = {
        model: modelConfig.model,
        messages: enhancedMessages,
        temperature: modelConfig.temperature,
        max_tokens: modelConfig.max_tokens,
        top_p: modelConfig.top_p,
      };
      
      // Only add these for non-Groq providers
      if (modelConfig.provider !== "groq") {
        requestBody.frequency_penalty = modelConfig.frequency_penalty;
        requestBody.presence_penalty = modelConfig.presence_penalty;
      }
    }
    
    const response = await fetch(apiUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error(`${modelConfig.provider.toUpperCase()} API error: ${response.status} - ${error}`);
      throw new Error(`${modelConfig.provider.toUpperCase()} API error: ${response.status} - ${error}`);
    }

    const data = await response.json();
    let responseText: string;
    
    if (modelConfig.provider === "huggingface") {
      // Hugging Face returns array of generated text
      if (Array.isArray(data) && data.length > 0) {
        responseText = data[0].generated_text || "Sorry, I couldn't generate a response.";
        // For DialoGPT, remove the input from the response
        const lastMessage = enhancedMessages[enhancedMessages.length - 1];
        const userInput = lastMessage?.content || '';
        if (responseText.startsWith(userInput)) {
          responseText = responseText.substring(userInput.length).trim();
        }
      } else {
        responseText = data.generated_text || "Sorry, I couldn't generate a response.";
      }
    } else {
      // OpenAI/Mistral format
      responseText = data.choices[0].message.content;
    }
    
    // Apply post-processing based on settings
    responseText = applyResponseEnhancements(responseText);
    
    console.log(`${modelConfig.provider.toUpperCase()} API response received and enhanced successfully`);
    return responseText;
  } catch (error) {
    console.error("Error in getResponse:", error);
    throw error;
  }
};

const applyResponseEnhancements = (text: string): string => {
  let enhancedText = text;
  
  // Add emojis if configured
  if (settingsLoader.shouldAddEmoji()) {
    const emoji = settingsLoader.getRandomEmoji();
    enhancedText += ` ${emoji}`;
  }
  
  // Apply typos/casual mistakes if configured
  if (settingsLoader.shouldAddTypos()) {
    enhancedText = applyTypos(enhancedText);
  }
  
  // Add slang based on language mixing settings
  const slangConfig = settingsLoader.shouldUseSlang();
  if (slangConfig.useMixed && Math.random() < 0.3) {
    const mixedSlang = settingsLoader.getRandomSlang('mixed_expressions');
    enhancedText = `${mixedSlang}, ${enhancedText}`;
  } else if (slangConfig.useArabic && Math.random() < 0.2) {
    const arabicSlang = settingsLoader.getRandomSlang('omani_gulf');
    enhancedText = `${arabicSlang} ${enhancedText}`;
  }
  
  return enhancedText;
};

const applyTypos = (text: string): string => {
  let modifiedText = text;
  
  // Random chance to make first letter lowercase
  if (Math.random() < 0.3) {
    modifiedText = modifiedText.charAt(0).toLowerCase() + modifiedText.slice(1);
  }
  
  // Random chance to remove ending punctuation
  if (Math.random() < 0.4 && modifiedText.endsWith('.')) {
    modifiedText = modifiedText.slice(0, -1);
  }
  
  // Replace some words with casual abbreviations
  const replacements = {
    'you': 'u',
    'your': 'ur',
    'going to': 'gonna',
    'want to': 'wanna',
    'because': 'cuz',
    'though': 'tho'
  };
  
  Object.entries(replacements).forEach(([formal, casual]) => {
    if (Math.random() < 0.3) {
      modifiedText = modifiedText.replace(new RegExp(`\\b${formal}\\b`, 'gi'), casual);
    }
  });
  
  return modifiedText;
};

export default getResponse;
