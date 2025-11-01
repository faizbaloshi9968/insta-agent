import { IgApiClientRealtime } from "instagram_mqtt";
import getResponse from "../mobpc/getResponse";
import sendMessage from "./sendMessage";
import supabaseConversationMemory from "../../util/supabaseConversationMemory";
import messageLogger from "../../util/messageLogger";

interface GetAndSendProps {
  client: IgApiClientRealtime;
  thread: string;
  allMessages: string[];
}

const getAndSend = async ({ client, thread, allMessages }: GetAndSendProps) => {
  // Combine all messages into one
  let messagesCombined = "";
  allMessages.forEach((message) => {
    let last = false;
    if (allMessages.indexOf(message) == allMessages.length - 1) last = true;
    messagesCombined += message + (!last ? ", " : "");
  });

  console.log(`\n📨 Generating response for: \n${messagesCombined}`);

  // Check if conversation needs human intervention
  const needsHuman = await supabaseConversationMemory.needsHuman(thread);
  if (needsHuman) {
    console.log('⚠️ Conversation marked for human takeover. Skipping auto-response.');
    return false;
  }

  // Check if user is requesting human support
  if (supabaseConversationMemory.detectHumanRequest(messagesCombined)) {
    console.log('🙋 User requesting human support. Marking conversation...');
    await supabaseConversationMemory.markNeedsHuman(thread);
    
    // Send human takeover message
    const humanMessage = messagesCombined.includes('أ') || messagesCombined.includes('ا') 
      ? 'تمام، بحولك لأحد موظفينا الآن. شوي وبيردون عليك! 😊'
      : 'Sure, let me connect you with one of our team members. They\'ll be with you shortly! 😊';
    
    await sendMessage({
      client: client,
      thread: thread,
      message: humanMessage,
    });
    
    // Log the message
    await messageLogger.logOutgoing(thread, humanMessage, { human_takeover: true });
    
    return true;
  }

  // Get conversation history from Supabase
  const recentMessages = await supabaseConversationMemory.getRecentMessages(thread, 5);
  
  // Use enhanced agent with branch intelligence
  const enhancedAgent = require('../mobpc/enhancedAgent').default;
  
  const agentResponse = await enhancedAgent.generateResponse({
    message: messagesCombined,
    threadId: thread,
    userId: thread
  });
  
  const response = agentResponse.response;

  console.log(`\n✅ Sending response: \n${response}`);
  
  // Log if product info was included
  if (agentResponse.hasProductInfo) {
    console.log('📦 Response includes live branch stock data');
  }

  // Save conversation to Supabase
  await supabaseConversationMemory.addMessagePair(thread, messagesCombined, response);

  // Log outgoing message with metadata
  await messageLogger.logOutgoing(thread, response, {
    has_product_info: agentResponse.hasProductInfo,
    branch_data: agentResponse.branchData ? true : false
  });

  // Send message via Instagram
  await sendMessage({
    client: client,
    thread: thread,
    message: response,
  });

  return true;
};

export default getAndSend;
