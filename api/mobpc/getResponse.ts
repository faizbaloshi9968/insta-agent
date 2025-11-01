import * as fs from 'fs';
import * as path from 'path';
import responseQualityEnhancer from '../../responseQualityEnhancer';

interface getResponseProps {
  messages: any[];
  userId?: string;
}

// Load configuration
const arConfig = JSON.parse(fs.readFileSync(path.join(__dirname, '../../config/mobpc_config_ar.json'), 'utf8'));
const enConfig = JSON.parse(fs.readFileSync(path.join(__dirname, '../../config/mobpc_config_en.json'), 'utf8'));

// Arabic Unicode ranges for language detection
const arabicPattern = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

// Detect language from text
function detectLanguage(text: string): 'ar' | 'en' {
  return arabicPattern.test(text) ? 'ar' : 'en';
}

export const getResponse = async ({ messages, userId = 'default-user' }: getResponseProps) => {
  // Detect language from the last message
  const lastMessage = messages[messages.length - 1]?.content || '';
  const language = detectLanguage(lastMessage);
  
  // Process user message for quality improvement
  responseQualityEnhancer.processUserMessage(userId, lastMessage);
  
  // Get configuration based on detected language
  const config = language === 'ar' ? arConfig : enConfig;
  const modelConfig = config.model;
  
  // Get base prompt from the first system message
  const basePrompt = messages[0]?.content || '';
  
  // Enhance prompt with quality guidelines
  const enhancedPrompt = responseQualityEnhancer.enhancePrompt(userId, basePrompt);
  
  // Create enhanced messages array with improved prompt
  // Use Array.from instead of spread for better compatibility
  const enhancedMessages = Array.from(messages);
  if (enhancedMessages.length > 0 && enhancedMessages[0].role === 'system') {
    enhancedMessages[0].content = enhancedPrompt;
  }
  
  // Set API details based on provider
  let apiKey: string | undefined;
  let apiUrl: string;
  
  // For simplicity, we'll use Mistral API regardless of the provider setting in config
  apiKey = process.env.MISTRAL_API_KEY;
  apiUrl = "https://api.mistral.ai/v1/chat/completions";
  
  if (!apiKey) {
    throw new Error("MISTRAL_API_KEY is not set in environment variables");
  }

  try {
    console.log(`Using ${language.toUpperCase()} config with ${modelConfig.provider} API`);
    console.log(`API URL: ${apiUrl}`);
    console.log(`Model: ${modelConfig.name || 'mistral-medium'}`);
    
    // OpenAI/Mistral format request
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    };
    
    // Get optimal parameters for natural dialect
    const aiParams = responseQualityEnhancer.getOptimalParameters();
    
    const requestBody = {
      model: "mistral-medium", // Always use mistral-medium for now for reliability
      messages: enhancedMessages,
      temperature: aiParams.temperature,
      max_tokens: aiParams.max_tokens,
      top_p: aiParams.top_p,
      frequency_penalty: aiParams.frequency_penalty,
      presence_penalty: aiParams.presence_penalty
    };
    
    const response = await fetch(apiUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error(`API error: ${response.status} - ${error}`);
      throw new Error(`API error: ${response.status} - ${error}`);
    }

    const data = await response.json();
    const aiResponse = data.choices[0].message.content;
    
    console.log('API response received successfully');
    
    // Enhance the response (fix any issues)
    const { enhancedResponse, wasEnhanced, issues, qualityScore } = responseQualityEnhancer.enhanceResponse(
      userId,
      lastMessage,
      aiResponse
    );
    
    // Log quality information
    if (wasEnhanced) {
      console.log(`🔍 Response enhanced (Quality Score: ${qualityScore}/100)`);
      if (issues && issues.length > 0) {
        console.log(`📝 Fixed issues: ${issues.map(i => i.phrase).join(', ')}`);
      }
    }
    
    return enhancedResponse;
  } catch (error) {
    console.error("Error in getResponse:", error);
    throw error;
  }
};

export default getResponse;
