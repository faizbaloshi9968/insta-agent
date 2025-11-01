import getAndSend from './getAndSend';
import messageLogger from '../../util/messageLogger';

interface HandleLatestMessageProps {
  client: any;
  message: any;
  collectedThreads: any;
}

const handleLatestMessage = async ({ client, message, collectedThreads }: HandleLatestMessageProps) => {
  const fromuser = message.message?.user_id || message.user_id;
  
  console.log("Message from user:", fromuser);
  console.log("Bot username:", process.env.IG_USERNAME);
  
  if (fromuser == process.env.IG_USERNAME) {
    console.log("Message from bot itself, ignoring");
    return collectedThreads;
  }

  // Extract message details
  const messageContent = message.message?.text || message.text || '';
  const threadId = message.message?.thread_id || message.thread_id;
  const messageId = message.message?.item_id || message.item_id || `msg_${Date.now()}`;
  
  // Check if we have necessary data
  if (!messageContent || !threadId) {
    console.log("⚠️ No message content or thread ID found");
    return collectedThreads;
  }

  // MESSAGE DEDUPLICATION: Check if already processed
  const isProcessed = await messageLogger.isMessageProcessed(messageId);
  if (isProcessed) {
    console.log(`🔄 Message ${messageId} already processed. Skipping...`);
    return collectedThreads;
  }

  console.log(`📨 Received message: "${messageContent}" in thread: ${threadId}`);

  // Log incoming message
  await messageLogger.logIncoming(threadId, messageId, messageContent, fromuser);

  // 🔥 HUMANIZATION: 10-second delay before responding (natural human timing)
  console.log("⏱️ Waiting 10 seconds before responding (human-like timing)...");
  await new Promise(resolve => setTimeout(resolve, 10000));

  // Process the message and generate AI response
  try {
    await getAndSend({
      client,
      thread: threadId,
      allMessages: [messageContent]
    });
    
    console.log("✅ Response sent successfully");
  } catch (error) {
    console.error("❌ Error processing message:", error);
  }
  
  return collectedThreads;
};

export default handleLatestMessage;
