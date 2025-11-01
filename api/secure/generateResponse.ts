/**
 * Secure API Endpoint for Generating AI Responses
 * 
 * This endpoint ensures that the frontend never directly calls AI model APIs.
 * All requests go through this secure backend endpoint.
 */

import { Request, Response } from 'express';
import getResponse from '../mobpc/getResponse';
import supabaseConversationMemory from '../../util/supabaseConversationMemory';
import messageLogger from '../../util/messageLogger';

interface GenerateResponseRequest {
  thread_id: string;
  message: string;
  user_id?: string;
}

/**
 * POST /api/generate-response
 * 
 * Securely generates AI response with conversation context
 */
export const generateResponse = async (req: Request, res: Response) => {
  try {
    const { thread_id, message, user_id } = req.body as GenerateResponseRequest;

    // Validate input
    if (!thread_id || !message) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: thread_id and message are required'
      });
    }

    // Check if conversation needs human intervention
    const needsHuman = await supabaseConversationMemory.needsHuman(thread_id);
    if (needsHuman) {
      return res.status(403).json({
        success: false,
        error: 'This conversation requires human assistance',
        needs_human: true
      });
    }

    // Check if user is requesting human support
    if (supabaseConversationMemory.detectHumanRequest(message)) {
      await supabaseConversationMemory.markNeedsHuman(thread_id);
      
      const humanMessage = message.includes('أ') || message.includes('ا')
        ? 'تمام، بحولك لأحد موظفينا الآن. شوي وبيردون عليك! 😊'
        : 'Sure, let me connect you with one of our team members. They\'ll be with you shortly! 😊';
      
      return res.json({
        success: true,
        response: humanMessage,
        needs_human: true
      });
    }

    // Get conversation history from Supabase
    const recentMessages = await supabaseConversationMemory.getRecentMessages(thread_id, 5);
    
    // Build system prompt with Omani persona
    const systemPrompt = {
      role: 'system',
      content: `You are Noura, an Omani AI assistant working for MOBPC (a computer and electronics store in Oman).

Personality:
- Friendly, professional, and helpful
- Reply instantly with natural Omani/Khaleeji Arabic when users write in Arabic
- Use English when users write in English
- Mix light Khaleeji dialect but stay professional
- Avoid Egyptian or Levantine slang
- Keep answers short, clear, and confident
- Use casual tone like a friend helping another friend

Guidelines:
- Never mention you're an AI unless directly asked
- Don't use repetitive greetings like "How can I help you today?"
- Be direct and helpful
- If asked about products, provide specific recommendations
- If you don't know something, say so honestly
- Use occasional emojis naturally (don't overdo it)

Examples of natural Omani responses:
- "إي صح، عندنا لابتوبات ديل زينة 👍"
- "شوف، أحسن شي لك هذا الموديل"
- "تمام، بشوف لك الأسعار الحين"`
    };

    // Build messages array with history
    const messages = [
      systemPrompt,
      ...recentMessages,
      {
        role: 'user',
        content: message,
      },
    ];

    // Get AI response
    const aiResponse = await getResponse({ 
      messages: messages, 
      userId: user_id || thread_id 
    });

    // Save conversation to Supabase
    await supabaseConversationMemory.addMessagePair(thread_id, message, aiResponse);

    // Log the interaction
    await messageLogger.logIncoming(thread_id, `api_${Date.now()}`, message, user_id || 'api_user');
    await messageLogger.logOutgoing(thread_id, aiResponse, { source: 'api' });

    // Return response
    res.json({
      success: true,
      response: aiResponse,
      thread_id: thread_id,
      needs_human: false
    });

  } catch (error: any) {
    console.error('Error in generateResponse:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate response',
      message: error.message
    });
  }
};

export default generateResponse;
