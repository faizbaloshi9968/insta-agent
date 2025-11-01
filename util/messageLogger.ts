/**
 * Message Logger
 * 
 * Logs all Instagram messages (incoming/outgoing) to Supabase for analytics and debugging
 */

import supabase from './supabaseClient';

interface MessageLogEntry {
  thread_id: string;
  message_id?: string;
  direction: 'incoming' | 'outgoing';
  content: string;
  sender_id?: string;
  metadata?: Record<string, any>;
}

class MessageLogger {
  /**
   * Log an incoming message from Instagram
   */
  async logIncoming(
    threadId: string,
    messageId: string,
    content: string,
    senderId: string,
    metadata: Record<string, any> = {}
  ): Promise<void> {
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
  async logOutgoing(
    threadId: string,
    content: string,
    metadata: Record<string, any> = {}
  ): Promise<void> {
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
  async isMessageProcessed(messageId: string): Promise<boolean> {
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
  async getThreadLogs(threadId: string, limit: number = 50): Promise<any[]> {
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
  async getRecentLogs(limit: number = 100): Promise<any[]> {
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
export default messageLogger;
