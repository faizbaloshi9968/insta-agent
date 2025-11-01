# Response Quality Enhancement System - Integration Steps

This guide provides specific steps to manually integrate the Response Quality Enhancement System into your existing Instagram chatbot, working around any TypeScript compatibility issues.

## Step 1: Import Required Modules

Add these imports at the top of your `chat-server.ts` file:

```typescript
import responseBlacklistManager from './util/responseBlacklistManager';
import responseQualityEnhancer from './responseQualityEnhancer';
```

## Step 2: Process User Messages

Find where you receive and process incoming messages (likely in a route handler or WebSocket event). Add this code after you extract the user message:

```typescript
// After extracting user message and userId
// E.g., const { message, userId } = req.body;

// Process the user message to improve quality
responseQualityEnhancer.processUserMessage(userId, message);

console.log(`📨 Received chat message: ${message}`);
```

## Step 3: Enhance the AI Prompt

Find where you prepare the prompt for the AI model. Add this code before sending to the API:

```typescript
// After loading your base prompt
// E.g., const basePrompt = config.prompt;

// Enhance prompt with quality guidelines
const enhancedPrompt = responseQualityEnhancer.enhancePrompt(userId, basePrompt);

// Use enhancedPrompt instead of basePrompt in your API call
const messages = [
  { role: 'system', content: enhancedPrompt },
  { role: 'user', content: message }
];
```

## Step 4: Enhance the AI Response

Find where you receive the response from the AI model. Add this code after extracting the response:

```typescript
// After getting AI response
// E.g., const aiResponse = completion.choices[0].message.content;

// Enhance the response (fix any issues)
const { enhancedResponse, wasEnhanced, issues, qualityScore } = responseQualityEnhancer.enhanceResponse(
  userId,
  message,
  aiResponse
);

// Log quality information
if (wasEnhanced) {
  console.log(`🔍 Response enhanced (Quality Score: ${qualityScore}/100)`);
  if (issues && issues.length > 0) {
    console.log(`📝 Fixed issues: ${issues.map(i => i.phrase).join(', ')}`);
  }
}

// Use enhancedResponse instead of aiResponse
console.log(`🤖 AI Response: ${enhancedResponse}`);
res.json({ response: enhancedResponse });
```

## Step 5: Add Weekly Quality Reports (Optional)

Add this code in your server startup section:

```typescript
// After server.listen()

// Setup weekly quality reports
console.log('📊 Setting up weekly quality reporting');
setInterval(() => {
  const now = new Date();
  if (now.getDay() === 0 && now.getHours() === 0) {
    console.log('📊 Generating weekly quality report...');
    responseQualityEnhancer.generateQualityReport();
  }
}, 60 * 60 * 1000); // Check every hour
```

## Step 6: Test the Implementation

After making these changes, run your chatbot and verify:

1. The system loads without TypeScript errors
2. Responses are improved (Egyptian dialect converted to Omani)
3. Inappropriate greetings like "شحالك؟" are removed
4. Quality logs are displayed in the console

## Troubleshooting

If you encounter TypeScript errors:

1. **Spread Operator Issues**: Replace `[...array1, ...array2]` with `array1.concat(array2)`
2. **Iterator Issues**: Replace `for (const [key, value] of map.entries())` with traditional for loops
3. **ES Module Issues**: Make sure `tsconfig.json` has `"target": "ES2016"` and `"module": "commonjs"`

## Sample API Call with Enhancement

Here's a complete example of the API call with enhancements:

```typescript
app.post('/api/chat', async (req, res) => {
  try {
    const { message, userId } = req.body;
    
    // Process user message for quality improvement
    responseQualityEnhancer.processUserMessage(userId, message);
    
    console.log(`📨 Received chat message: ${message}`);
    
    // Load config and prompt
    const isArabic = /[\u0600-\u06FF]/.test(message);
    const configFile = isArabic ? 'mobpc_config_ar.json' : 'mobpc_config_en.json';
    const config = JSON.parse(fs.readFileSync(`./config/${configFile}`, 'utf8'));
    const basePrompt = config.prompt;
    
    // Enhance prompt with quality guidelines
    const enhancedPrompt = responseQualityEnhancer.enhancePrompt(userId, basePrompt);
    
    // Get optimal parameters
    const aiParams = responseQualityEnhancer.getOptimalParameters();
    
    // API call
    const completion = await openai.chat.completions.create({
      model: config.model.name,
      messages: [
        { role: 'system', content: enhancedPrompt },
        { role: 'user', content: message }
      ],
      temperature: aiParams.temperature,
      max_tokens: aiParams.max_tokens,
      top_p: aiParams.top_p,
      frequency_penalty: aiParams.frequency_penalty,
      presence_penalty: aiParams.presence_penalty
    });
    
    // Extract and enhance AI response
    const aiResponse = completion.choices[0].message.content;
    const { enhancedResponse } = responseQualityEnhancer.enhanceResponse(
      userId, message, aiResponse
    );
    
    // Send enhanced response
    console.log(`🤖 AI Response: ${enhancedResponse}`);
    res.json({ response: enhancedResponse });
  } catch (error) {
    console.error('Error processing chat:', error);
    res.status(500).json({ error: 'Error processing chat request' });
  }
});
```

## Verifying It Works

To verify the system is working correctly:

1. Run the demo script:
   ```
   node demo-quality-system.js
   ```

2. Test your chatbot with responses that might contain:
   - Egyptian dialect words like "دي" and "ده"
   - Inappropriate mid-conversation greetings like "شحالك؟"
   - AI-revealing phrases

3. Check the console logs for quality enhancements and fixes

For more detailed documentation, refer to `RESPONSE_QUALITY_README.md` and `QUICK_START.md`.
