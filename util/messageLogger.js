/**
 * Message Logger (JavaScript)
 * 
 * Logs all Instagram messages (incoming/outgoing) to Supabase
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase credentials. Please check your .env file.');
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

class MessageLogger {
  /**
   * Log an incoming message from Instagram
   */
  async logIncoming(threadId, messageId, content, senderId, metadata = {}) {
    try {
      const { error } = await supabase
        .from('message_logs')
        .insert({
          thread_id: threadId,
          message_id: messageId,
          direction: 'incoming',
          content: content,
          sender_id: senderId,
          metadata: metadata
        });

      if (error) {
        console.error('Error logging incoming message:', error);
      }
    } catch (error) {
      console.error('Exception in logIncoming:', error);
    }
  }

  /**
   * Log an outgoing message sent by the bot
   */
  async logOutgoing(threadId, content, metadata = {}) {
    try {
      const { error } = await supabase
        .from('message_logs')
        .insert({
          thread_id: threadId,
          direction: 'outgoing',
          content: content,
          metadata: metadata
        });

      if (error) {
        console.error('Error logging outgoing message:', error);
      }
    } catch (error) {
      console.error('Exception in logOutgoing:', error);
    }
  }

  /**
   * Check if a message ID has already been processed (deduplication)
   */
  async isMessageProcessed(messageId) {
    try {
      const { data, error } = await supabase
        .from('message_logs')
        .select('message_id')
        .eq('message_id', messageId)
        .single();

      if (error && error.code !== 'PGRST116') { // PGRST116 is "not found"
        console.error('Error checking message duplication:', error);
        return false;
      }

      return !!data;
    } catch (error) {
      console.error('Exception in isMessageProcessed:', error);
      return false;
    }
  }

  /**
   * Get conversation logs for a thread
   */
  async getThreadLogs(threadId, limit = 50) {
    try {
      const { data, error } = await supabase
        .from('message_logs')
        .select('*')
        .eq('thread_id', threadId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error fetching thread logs:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Exception in getThreadLogs:', error);
      return [];
    }
  }

  /**
   * Get all recent logs (for dashboard)
   */
  async getRecentLogs(limit = 100) {
    try {
      const { data, error } = await supabase
        .from('message_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error fetching recent logs:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Exception in getRecentLogs:', error);
      return [];
    }
  }
}

// Export singleton instance
const messageLogger = new MessageLogger();
module.exports = messageLogger;
