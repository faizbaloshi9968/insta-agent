import "dotenv/config";
import * as fs from "fs";

import { login, getAndSend, handleLatestMessage } from "./api/instagram";

import config from "./config.json";

import { clientHandle, intervalChecks, sleep } from "./util";

const client = clientHandle(() => login({ client }));

const main = async () => {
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

main();
