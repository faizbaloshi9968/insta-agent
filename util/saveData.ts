import * as fs from "fs";
import path from "path";
import configManager from "./agentConfigManager";

interface Message {
  role: "user" | "assistant" | "system";
  content: string;
  userId?: string;
  timestamp?: number;
  language?: string;
  topics?: string[];
}

interface SaveDataProps {
  messages: Message[];
  lastTimestamp: number;
  userId?: string;
}

const saveData = ({ messages, lastTimestamp, userId }: SaveDataProps) => {
  // Get the default data path
  const defaultDataPath = "./data.json";
  
  // If a userId is provided and memory tracking is enabled in config, save user-specific data
  if (userId && configManager.getSection('memory').store_context) {
    try {
      // Create the user-specific data directory if it doesn't exist
      const userDataDir = path.join(process.cwd(), "data", "users");
      if (!fs.existsSync(userDataDir)) {
        fs.mkdirSync(userDataDir, { recursive: true });
      }
      
      // Save the conversation to the user's data file
      const userDataPath = path.join(userDataDir, `${userId}.json`);
      let userData = { messages: [], contexts: {}, preferences: {} };
      
      // Load existing user data if available
      if (fs.existsSync(userDataPath)) {
        userData = JSON.parse(fs.readFileSync(userDataPath, 'utf-8'));
      }
      
      // Update with new messages
      // Use concat instead of spread for better compatibility
      userData.messages = userData.messages.concat(messages.filter(m => !userData.messages.some(
        existingMsg => existingMsg.timestamp === m.timestamp && existingMsg.content === m.content
      )));
      
      // Extract topics from messages for context memory
      messages.forEach(message => {
        if (message.topics && message.topics.length > 0) {
          message.topics.forEach(topic => {
            userData.contexts[topic] = (userData.contexts[topic] || 0) + 1;
          });
        }
      });
      
      fs.writeFileSync(
        userDataPath,
        JSON.stringify(userData, null, 2)
      );
    } catch (error) {
      console.error(`Failed to save user data for ${userId}:`, error);
    }
  }
  
  // Always save to the default data file as well
  fs.writeFileSync(
    defaultDataPath,
    JSON.stringify({
      messages: messages,
      lastTimestamp: lastTimestamp,
    }, null, 2)
  );
};

export default saveData;
