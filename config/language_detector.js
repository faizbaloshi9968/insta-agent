/**
 * Simple language detector for MOB chatbot
 * Switches between Arabic and English persona based on user's first message
 */

function detectLanguage(message) {
  // Arabic Unicode ranges
  const arabicPattern = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  
  // Check if message contains Arabic characters
  if (arabicPattern.test(message)) {
    return "ar";
  }
  
  // Default to English
  return "en";
}

// Example usage in a chat system
function handleNewConversation(firstMessage) {
  const userLanguage = detectLanguage(firstMessage);
  
  if (userLanguage === "ar") {
    // Load Arabic persona and config
    loadConfig("mobpc_config_ar.json");
    return "ar";
  } else {
    // Load English persona and config
    loadConfig("mobpc_config_en.json");
    return "en";
  }
}

// Placeholder for config loading function
function loadConfig(configFile) {
  // Implementation would depend on your system
  console.log(`Loading configuration from ${configFile}`);
  // Actual loading code would go here
}

module.exports = {
  detectLanguage,
  handleNewConversation
};
