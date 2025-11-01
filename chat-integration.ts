/**
 * Instagram Chat Integration
 * 
 * This module integrates the Instagram chat functionality with the shared stock system.
 * It ensures that when the chatbot is asked about products, it uses the most up-to-date
 * inventory information from the dashboard uploads.
 */

import "dotenv/config";
import * as fs from "fs";
import { login, getAndSend, handleLatestMessage } from "./api/instagram";
import config from "./config.json";
import { clientHandle, intervalChecks, sleep } from "./util";
import { SmartStockManager } from './util/smartStockManager';
import { globalEvents } from './unified-server';

// Shared stock manager instance
let stockManager: SmartStockManager;

// Message processing with stock integration
async function processMessageWithStockData(message: string, language: 'en' | 'ar'): Promise<string> {
  try {
    // Import dynamically to avoid circular dependencies
    const stockHandler = await import('./api/mobpc/stockHandler');
    const stockResult = stockHandler.default.processStockQuery(message, language);
    
    if (stockResult.isProductQuery && stockResult.response) {
      return stockResult.response;
    }
    
    // If not a stock query, continue with normal message processing
    return '';
  } catch (error) {
    console.error('Error processing stock query:', error);
    return '';
  }
}

// Modified getAndSend function
const enhancedGetAndSend = async (params: any) => {
  let messagesCombined = "";
  params.allMessages.forEach((message: string) => {
    let last = false;
    if (params.allMessages.indexOf(message) == params.allMessages.length - 1) last = true;
    messagesCombined += message + (!last ? ", " : "");
  });

  console.log(`\nGenerating response for compiled messages: \n${messagesCombined}`);

  // Detect language
  const arabicPattern = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  const language = arabicPattern.test(messagesCombined) ? 'ar' : 'en';
  
  // Check if this is a stock/product query
  const stockResponse = await processMessageWithStockData(messagesCombined, language);
  
  if (stockResponse) {
    console.log(`\nSending stock-related response: \n${stockResponse}.`);
    
    await params.sendMessage({
      client: params.client,
      thread: params.thread,
      message: stockResponse,
    });
    
    return true;
  }
  
  // If not a stock query, proceed with normal processing
  const { messages } = require('./util').loadData();

  messages.push({
    role: "user",
    content: messagesCombined,
  });

  const { getResponse } = await import('./api/openai');
  const response = await getResponse({ messages: messages });

  messages.push({
    role: "assistant",
    content: response,
  });

  console.log(`\nSending response: \n${response}.`);

  require('./util').saveData({ messages: messages, lastTimestamp: new Date().getTime() });

  await params.sendMessage({
    client: params.client,
    thread: params.thread,
    message: response,
  });

  return true;
};

// Initialize Instagram chat with stock integration
const initialize = (sharedStockManagerInstance: SmartStockManager) => {
  // Store shared stock manager reference
  stockManager = sharedStockManagerInstance;
  
  // Subscribe to stock data updates
  globalEvents.on('stockDataUpdated', (data: any) => {
    console.log(`Instagram chatbot: Stock data updated from file ${data.file} at ${data.timestamp}`);
  });

  const client = clientHandle(() => login({ client }));

  const startChatProcess = async () => {
    intervalChecks({ prompt: config.prompt });

    let isLogin: string;
    try {
      isLogin = fs.readFileSync("./login.json", "utf-8");
    } catch {
      fs.writeFileSync("./login.json", "");
    }

    if (!isLogin) {
      await login({ client }).catch(() => {});
    }

    if (isLogin) {
      await client.state.deserialize(JSON.parse(isLogin));
    }

    console.log(`Watching for messages. (${config.waitTime} seconds)`);

    let collectedThreads: { id: string; messages: string[] }[] = [];
    
    console.log("Setting up message listener...");
    
    // Log ALL events to debug
    client.realtime.on("error", (error) => {
      console.error("Realtime error:", error);
    });
    
    client.realtime.on("disconnect", () => {
      console.log("Realtime disconnected");
    });
    
    client.realtime.on("receive", (topic, messages) => {
      console.log("Received event on topic:", topic);
    });
    
    client.realtime.on("message", async (message) => {
      console.log("✓ Message event triggered!");
      const newThreads = await handleLatestMessage({
        client,
        message,
        collectedThreads,
      });

      if (newThreads) {
        collectedThreads = newThreads;
      }
    });

    console.log("Connecting to Instagram realtime...");
    try {
      // Add delay before connecting
      await sleep({ seconds: 3 });
      
      // Try to get inbox data with error handling
      let inboxData, pendingData;
      
      try {
        console.log("Attempting to access inbox...");
        inboxData = await client.feed.directInbox().request();
        console.log("✓ Inbox access successful");
      } catch (inboxError) {
        console.log("⚠️ Inbox access failed, trying alternative approach...");
        // Try without inbox data
        inboxData = null;
      }
      
      try {
        pendingData = await client.feed.directPending().request();
        console.log("✓ Pending messages access successful");
      } catch (pendingError) {
        console.log("⚠️ Pending messages access failed");
        pendingData = null;
      }
      
      // Connect with whatever data we have
      const connectOptions: any = {};
      if (inboxData) {
        connectOptions.irisData = inboxData;
      }
      if (pendingData) {
        connectOptions.irisData = connectOptions.irisData || pendingData;
      }
      
      await client.realtime.connect(connectOptions);
      console.log("✓ Successfully connected to Instagram realtime!");
      console.log("✓ Monitoring both inbox and message requests");
    } catch (error) {
      console.error("✗ Failed to connect to Instagram realtime:", error);
      throw error;
    }

    // Override the getAndSend function with our enhanced version
    const originalGetAndSend = getAndSend;
    require('./api/instagram').getAndSend = async (params: any) => {
      return await enhancedGetAndSend({
        ...params,
        sendMessage: require('./api/instagram').sendMessage
      });
    };

    while (true) {
      if (collectedThreads.length > 0) {
        collectedThreads.forEach(async (thread) => {
          collectedThreads = collectedThreads.filter(
            (item) => item.id !== thread.id
          );

          await getAndSend({
            client,
            thread: thread.id,
            allMessages: thread.messages,
          });

          console.log(`\nWatching for messages. (${config.waitTime} seconds)`);
        });
      }

      await sleep({ seconds: config.waitTime });
    }
  };

  // Start the chat process in the background
  startChatProcess().catch(err => {
    console.error("Error starting Instagram chat:", err);
  });

  return {
    status: 'running',
    timestamp: new Date().toISOString()
  };
};

export default { initialize };
