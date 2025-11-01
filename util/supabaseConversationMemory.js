/**
 * Supabase-Based Conversation Memory Manager (JavaScript)
 * 
 * This module provides conversation memory using Supabase as the backend
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase credentials. Please check your .env file.');
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

class SupabaseConversationMemory {
  constructor() {
    this.MESSAGE_LIMIT = 10; // Keep last 10 messages for context
  }

  /**
   * Get conversation memory for a thread
   */
  async getConversation(threadId) {
    try {
      const { data, error } = await supabase
        .from('conversation_memory')
        .select('*')
        .eq('thread_id', threadId)
        .single();

      if (error && error.code !== 'PGRST116') { // PGRST116 is "not found"
        console.error('Error fetching conversation:', error);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Exception in getConversation:', error);
      return null;
    }
  }

  /**
   * Add a message pair (user + assistant) to conversation memory
   */
  async addMessagePair(threadId, userMessage, assistantMessage) {
    try {
      // Get existing conversation
      const existing = await this.getConversation(threadId);
      
      const timestamp = new Date().toISOString();
      const newMessages = [
        { role: 'user', content: userMessage, timestamp },
        { role: 'assistant', content: assistantMessage, timestamp }
      ];

      if (existing) {
        // Update existing conversation
        const allMessages = [...existing.messages, ...newMessages];
        
        // Keep only last MESSAGE_LIMIT messages
        const limitedMessages = allMessages.slice(-this.MESSAGE_LIMIT);

        const { error } = await supabase
          .from('conversation_memory')
          .update({
            messages: limitedMessages,
            last_updated: timestamp
          })
          .eq('thread_id', threadId);

        if (error) {
          console.error('Error updating conversation:', error);
        }
      } else {
        // Create new conversation record
        const { error } = await supabase
          .from('conversation_memory')
          .insert({
            thread_id: threadId,
            messages: newMessages,
            last_updated: timestamp,
            needs_human: false,
            user_metadata: {}
          });

        if (error) {
          console.error('Error creating conversation:', error);
        }
      }
    } catch (error) {
      console.error('Exception in addMessagePair:', error);
    }
  }

  /**
   * Get recent messages for context (last 5 message pairs = 10 messages)
   */
  async getRecentMessages(threadId, limit = 5) {
    try {
      const conversation = await this.getConversation(threadId);
      
      if (!conversation || !conversation.messages) {
        return [];
      }

      // Return last N message pairs (each pair = user + assistant)
      return conversation.messages.slice(-limit * 2);
    } catch (error) {
      console.error('Exception in getRecentMessages:', error);
      return [];
    }
  }

  /**
   * Mark conversation as needing human takeover
   */
  async markNeedsHuman(threadId) {
    try {
      const { error } = await supabase
        .from('conversation_memory')
        .update({ needs_human: true })
        .eq('thread_id', threadId);

      if (error) {
        console.error('Error marking needs_human:', error);
      }
    } catch (error) {
      console.error('Exception in markNeedsHuman:', error);
    }
  }

  /**
   * Check if conversation needs human intervention
   */
  async needsHuman(threadId) {
    try {
      const conversation = await this.getConversation(threadId);
      return conversation?.needs_human || false;
    } catch (error) {
      console.error('Exception in needsHuman:', error);
      return false;
    }
  }

  /**
   * Detect if user is requesting human support
   */
  detectHumanRequest(message) {
    const humanTriggers = [
      // English
      'talk to a person', 'speak to someone', 'human agent', 'real person',
      'customer service', 'support agent', 'live agent', 'representative',
      
      // Arabic (Omani/Khaleeji)
      'أبي أتكلم مع شخص', 'أبي موظف', 'أبي خدمة عملاء',
      'تكلم مع إنسان', 'موظف حقيقي', 'بشر', 
      'خدمة العملاء', 'ممثل', 'شخص حقيقي'
    ];

    const messageLower = message.toLowerCase();
    return humanTriggers.some(trigger => messageLower.includes(trigger.toLowerCase()));
  }

  /**
   * Clear conversation history
   */
  async clearConversation(threadId) {
    try {
      const { error } = await supabase
        .from('conversation_memory')
        .delete()
        .eq('thread_id', threadId);

      if (error) {
        console.error('Error clearing conversation:', error);
      }
    } catch (error) {
      console.error('Exception in clearConversation:', error);
    }
  }

  /**
   * Update user metadata (preferences, name, etc.)
   */
  async updateUserMetadata(threadId, metadata) {
    try {
      const conversation = await this.getConversation(threadId);
      
      const updatedMetadata = {
        ...(conversation?.user_metadata || {}),
        ...metadata
      };

      const { error } = await supabase
        .from('conversation_memory')
        .update({ user_metadata: updatedMetadata })
        .eq('thread_id', threadId);

      if (error) {
        console.error('Error updating user metadata:', error);
      }
    } catch (error) {
      console.error('Exception in updateUserMetadata:', error);
    }
  }
}

// Export singleton instance
const supabaseConversationMemory = new SupabaseConversationMemory();
module.exports = supabaseConversationMemory;
