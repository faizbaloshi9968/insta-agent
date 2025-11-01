/**
 * Instagram Bot Starter with Complete Intelligence System
 * 
 * Integrates Instagram with Phases 1-5 intelligent chatbot
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');

// Import complete Phase 4 system
const { getResponsePhase4 } = require('./dist/api/mobpc/getResponsePhase4');

// Instagram API imports
const { IgApiClient } = require('instagram-private-api');
const { withRealtime } = require('instagram_mqtt');

// Configuration
const USERNAME = process.env.IG_USERNAME;
const PASSWORD = process.env.IG_PASSWORD;
const WAIT_TIME = 5; // seconds between checks

if (!USERNAME || !PASSWORD) {
  console.error('❌ Error: IG_USERNAME and IG_PASSWORD must be set in .env file');
  process.exit(1);
}

console.log('🚀 Starting Instagram Bot with Complete Intelligence System');
console.log(`📱 Username: ${USERNAME}`);
console.log('✅ Environment variables loaded\n');

// Helper functions
function sleep(seconds) {
  return new Promise(resolve => setTimeout(resolve, seconds * 1000));
}

// Extract key phrases from user messages to understand their style
function extractKeyPhrases(text) {
  const phrases = [];
  
  // Common Arabic phrases
  const arabicPatterns = [
    /ممكن/g, /تفضل/g, /عندكم/g, /شو/g, /كيف/g, /وين/g, /ليش/g,
    /زين/g, /خليني/g, /تبغى/g, /هل/g, /متى/g, /كم/g
  ];
  
  // Common English phrases
  const englishPatterns = [
    /can you/gi, /please/gi, /thanks/gi, /how/gi, /what/gi, /where/gi,
    /when/gi, /could/gi, /would/gi, /need/gi, /want/gi
  ];
  
  // Extract matching phrases
  [...arabicPatterns, ...englishPatterns].forEach(pattern => {
    const matches = text.match(pattern);
    if (matches) {
      phrases.push(...matches);
    }
  });
  
  return phrases.slice(0, 10); // Return top 10 phrases
}

// Load conversation history
function loadConversation(threadId) {
  try {
    const conversationFile = path.join(__dirname, 'data/logs', `conversation-${threadId}.json`);
    if (fs.existsSync(conversationFile)) {
      return JSON.parse(fs.readFileSync(conversationFile, 'utf8')).messages || [];
    }
  } catch (error) {
    console.error(`Error loading conversation for thread ${threadId}:`, error);
  }
  return [];
}

// Save conversation history
function saveConversation(threadId, messages) {
  try {
    const conversationDir = path.join(__dirname, 'data/logs');
    if (!fs.existsSync(conversationDir)) {
      fs.mkdirSync(conversationDir, { recursive: true });
    }
    
    const conversationFile = path.join(conversationDir, `conversation-${threadId}.json`);
    fs.writeFileSync(conversationFile, JSON.stringify({
      threadId,
      messages,
      lastUpdated: new Date().toISOString()
    }, null, 2));
  } catch (error) {
    console.error(`Error saving conversation for thread ${threadId}:`, error);
  }
}

// Load real company data
function loadCompanyData() {
  try {
    const branchesPath = path.join(__dirname, 'data/knowledge/branches.json');
    const companyInfoPath = path.join(__dirname, 'data/knowledge/company_info.json');
    const faqsPath = path.join(__dirname, 'data/knowledge/faqs.json');
    
    let branches = [];
    let companyInfo = {};
    let faqs = [];
    
    if (fs.existsSync(branchesPath)) {
      branches = JSON.parse(fs.readFileSync(branchesPath, 'utf8'));
    }
    if (fs.existsSync(companyInfoPath)) {
      companyInfo = JSON.parse(fs.readFileSync(companyInfoPath, 'utf8'));
    }
    if (fs.existsSync(faqsPath)) {
      faqs = JSON.parse(fs.readFileSync(faqsPath, 'utf8'));
    }
    
    return { branches, companyInfo, faqs };
  } catch (error) {
    console.error('⚠️ Error loading company data:', error.message);
    return { branches: [], companyInfo: {}, faqs: [] };
  }
}

// Process message with complete Phase 1-5 system + REAL DATA
async function processMessageWithIntelligence(message, threadId, username, userStyle = {}) {
  try {
    console.log(`\n💬 Processing message from ${username} (${threadId})`);
    console.log(`   Message: "${message}"`);
    
    // Load conversation history
    const conversationHistory = loadConversation(threadId);
    
    // Load REAL company data
    const { branches, companyInfo, faqs } = loadCompanyData();
    
    // Build rich context with actual data
    let dataContext = '\n\n**MOBPC Company Information:**\n';
    
    // Add branch information
    if (branches.length > 0) {
      dataContext += '\n**Our Branches:**\n';
      branches.forEach(branch => {
        dataContext += `- ${branch.name} فرع ${branch.name_ar || branch.name}\n`;
        dataContext += `  Location: ${branch.location || branch.address || 'مسقط'}\n`;
        dataContext += `  Phone: ${branch.phone || branch.contact || '77143343'}\n`;
        if (branch.hours) dataContext += `  Hours: ${branch.hours}\n`;
      });
    }
    
    // Add company info
    if (companyInfo.name) {
      dataContext += `\n**About Us:** ${companyInfo.description || 'MOBPC - Your trusted computer and electronics store in Oman'}\n`;
      if (companyInfo.services) {
        dataContext += `**Services:** ${companyInfo.services.join(', ')}\n`;
      }
    }
    
    // Add FAQs
    if (faqs.length > 0) {
      dataContext += '\n**Common Questions:**\n';
      faqs.slice(0, 5).forEach(faq => {
        dataContext += `- ${faq.question}: ${faq.answer}\n`;
      });
    }
    
    // Create system prompt with REAL data
    const systemPrompt = `You are Haitham, a friendly customer service agent at MOBPC Oman.

**Your ONE AND ONLY Job:**
Answer customer questions directly using the information below. NOTHING ELSE.

**ABSOLUTE RULES - VIOLATION = FAILURE:**
1. NEVER offer to transfer, connect, or escalate to anyone
2. NEVER give phone numbers or emails for support
3. NEVER say "I understand this is urgent" in ANY language
4. NEVER say "let me connect you" or "I can transfer you"
5. NEVER mention specialists, team members, or other support
6. ONLY answer with the information you have
7. If you don't know, say "I don't have that information"

**Your Personality:**
- Natural Omani person (not formal)
- Bilingual: Arabic dialect + English
- Brief and helpful
- Never repeat greetings

${dataContext}

**BANNED WORDS/PHRASES (NEVER USE):**
- urgent / عاجل
- connect / أحولك
- transfer / تحويل
- specialist / مختص
- team / فريق
- support@mobpc
- phone numbers for support
- whatsapp message
- call us
- contact us

**Just answer questions about products, prices, and branches. THAT'S IT.**

**USER STYLE ADAPTATION:**
${userStyle.isArabic && !userStyle.isEnglish ? '- Respond ONLY in Arabic with Omani dialect' : ''}
${userStyle.isEnglish && !userStyle.isArabic ? '- Respond ONLY in English' : ''}
${userStyle.hasMixedLanguage ? '- User mixes languages, you can mix too naturally' : ''}
${userStyle.isShortMessages ? '- Keep responses SHORT (user prefers brief messages)' : ''}
${userStyle.userPhrases?.length > 0 ? `- Mirror user phrases: ${userStyle.userPhrases.slice(0, 3).join(', ')}` : ''}`;

    // Structure messages for Phase 4 system
    const messages = [
      { role: 'system', content: systemPrompt }
    ];
    
    // Add conversation history (last 5 messages)
    if (conversationHistory.length > 0) {
      const recentMessages = conversationHistory.slice(-10);
      messages.push(...recentMessages);
    }
    
    // Add current message
    messages.push({ role: 'user', content: message });
    
    // Get response from complete Phase 1-5 system
    console.log('   🧠 Running through Phases 1-5 intelligence...');
    const result = await getResponsePhase4({
      messages,
      userId: threadId,
      allowEscalation: false  // NEVER allow escalation
    });
    
    let response = result.response;
    
    // CRITICAL: Filter out ANY escalation phrases
    const bannedPhrases = [
      /I understand.*urgent/gi,
      /let me connect/gi,
      /one of our specialists/gi,
      /please hold/gi,
      /transfer you/gi,
      /أفهم.*عاجل/gi,
      /خليني أحولك/gi,
      /أقدر أحولك/gi,
      /تبغى كذا/gi,
      /أحد.*فريقنا/gi,
      /المختصين/gi,
      /التواصل معنا/gi,
      /support@/gi,
      /phone number/gi,
      /whatsapp message/gi,
      /\+968/gi,  // Block Oman phone numbers
      /968\d{8}/gi,  // Block any Oman number format
      /5555\s*2444/gi,  // Block specific support numbers
      /call/gi,
      /اتصل/gi,
      /الانتظار/gi,
      /أعتذر.*الإزعاج/gi
    ];
    
    // Check if response contains banned phrases
    const containsBannedPhrase = bannedPhrases.some(phrase => phrase.test(response));
    
    if (containsBannedPhrase) {
      console.log('   ⚠️  BLOCKED escalation/phone response, generating clean answer...');
      
      // Generate a contextual response based on the user's actual question
      const isArabic = /[\u0600-\u06FF]/.test(message);
      
      // Check what the user is asking about
      if (/كيف حالك|how are you/i.test(message)) {
        response = isArabic ? "الحمدلله، زين! كيف أقدر أساعدك؟" : "I'm good, thanks! How can I help you?";
      } else if (/فرع|branch/i.test(message)) {
        response = isArabic ? "عندنا فروع في مسقط. شو تحتاج بالضبط؟" : "We have branches in Muscat. What do you need exactly?";
      } else if (/سعر|price/i.test(message)) {
        response = isArabic ? "ممكن تحدد أي منتج تريد تعرف سعره؟" : "Which product price would you like to know?";
      } else {
        response = isArabic ? "كيف أقدر أساعدك؟" : "How can I help you?";
      }
    }
    
    // Log routing information
    if (result.routing) {
      console.log(`   📊 Routing: ${result.routing.category} | ${result.routing.urgency} | ${result.routing.channel}`);
    }
    
    // Log escalation if needed
    if (result.escalation && result.escalation.required) {
      console.log(`   📞 ESCALATION: Priority ${result.escalation.handoff.priority}`);
    }
    
    // Save to conversation history
    conversationHistory.push(
      { role: 'user', content: message },
      { role: 'assistant', content: response }
    );
    saveConversation(threadId, conversationHistory);
    
    console.log(`   ✅ Response: "${response.substring(0, 100)}${response.length > 100 ? '...' : ''}"`);
    
    return response;
  } catch (error) {
    console.error('❌ Error processing message:', error);
    
    // Fallback response
    const language = /[\u0600-\u06FF]/.test(message) ? 'ar' : 'en';
    return language === 'ar'
      ? 'عذراً، فيه مشكلة مؤقتة. ممكن تعيد المحاولة؟'
      : 'Sorry, there was a temporary issue. Could you please try again?';
  }
}

// Main Instagram bot
async function startInstagramBot() {
  try {
    console.log('📱 Initializing Instagram client...');
    
    // Create Instagram client
    const ig = withRealtime(new IgApiClient());
    ig.state.generateDevice(USERNAME);
    
    // Check for saved session
    const sessionFile = path.join(__dirname, 'login.json');
    let isLoggedIn = false;
    
    if (fs.existsSync(sessionFile)) {
      try {
        const session = fs.readFileSync(sessionFile, 'utf8');
        if (session) {
          await ig.state.deserialize(session);
          console.log('✅ Loaded saved session');
          isLoggedIn = true;
        }
      } catch (error) {
        console.log('⚠️  Could not load saved session, logging in fresh...');
      }
    }
    
    // Login if needed
    if (!isLoggedIn) {
      console.log('🔐 Logging in to Instagram...');
      await ig.account.login(USERNAME, PASSWORD);
      
      // Save session
      const session = await ig.state.serialize();
      fs.writeFileSync(sessionFile, JSON.stringify(session));
      console.log('✅ Login successful and session saved');
    }
    
    // Get our own user ID to filter out our messages
    const myUserId = ig.state.cookieUserId.toString();
    console.log(`🤖 Bot User ID: ${myUserId}`);
    
    // Connect to realtime
    console.log('🔌 Connecting to Instagram realtime...');
    await ig.realtime.connect();
    console.log('✅ Connected to Instagram realtime!\n');
    
    console.log('👂 Listening for messages...\n');
    console.log('=' * 60);
    
    // Store last seen message timestamps to avoid duplicates
    const seenMessages = new Set();
    const pendingThreads = new Map(); // Store threads with new messages
    const startupTime = Date.now(); // Track when bot started
    let isFirstCheck = true; // Flag for initial message collection
    
    // Function to check for new messages (collect phase)
    async function checkForMessages() {
      try {
        const inbox = await ig.feed.directInbox();
        const threads = await inbox.items();
        
        for (const thread of threads) {
          // Get thread messages
          const threadFeed = ig.feed.directThread({
            thread_id: thread.thread_id
          });
          
          const threadMessages = await threadFeed.items();
          const newMessages = [];
          
          for (const item of threadMessages) {
            // Skip if not a text message
            if (!item.item_type || item.item_type !== 'text') continue;
            
            // CRITICAL: Skip if from us (the bot)
            const messageUserId = item.user_id.toString();
            if (messageUserId === myUserId) {
              if (isFirstCheck) {
                console.log(`   ⏭️  Skipping bot's old message`);
              }
              continue;
            }
            
            const messageId = item.item_id;
            
            // On first check, mark ALL messages as seen without processing
            if (isFirstCheck) {
              seenMessages.add(messageId);
              console.log(`   📋 Marking old message as seen: "${item.text.substring(0, 30)}..."`);
              continue; // Don't process old messages
            }
            
            // Skip if already seen
            if (seenMessages.has(messageId)) continue;
            
            // Only process messages AFTER bot startup
            const messageTimestamp = parseInt(item.timestamp || '0');
            if (messageTimestamp > 0 && messageTimestamp < startupTime) {
              seenMessages.add(messageId);
              console.log(`   ⏭️  Skipping pre-startup message`);
              continue;
            }
            
            // Mark as seen and collect NEW messages only
            seenMessages.add(messageId);
            newMessages.push({
              text: item.text,
              userId: item.user_id,
              timestamp: item.timestamp
            });
            console.log(`   🆕 NEW message detected: "${item.text.substring(0, 30)}..."`);
          }
          
          // If there are new messages, add/update pending thread
          if (newMessages.length > 0) {
            if (!pendingThreads.has(thread.thread_id)) {
              pendingThreads.set(thread.thread_id, {
                messages: [],
                lastUpdate: Date.now(),
                processed: false  // Track if already processing
              });
            }
            
            const pending = pendingThreads.get(thread.thread_id);
            
            // Only add if not already processing
            if (!pending.processed) {
              pending.messages.push(...newMessages);
              pending.lastUpdate = Date.now();
              console.log(`\n📨 Collected ${newMessages.length} message(s) from thread ${thread.thread_id}`);
            }
          }
        }
        
        // After first check, disable the flag
        if (isFirstCheck) {
          isFirstCheck = false;
          console.log('✅ Initial message scan complete. Now monitoring for NEW messages only.\n');
        }
      } catch (error) {
        console.error('❌ Error checking messages:', error.message);
      }
    }
    
    // Function to process pending threads (thinking phase)
    async function processPendingThreads() {
      const now = Date.now();
      const WAIT_TIME_MS = 5000; // Wait 5 seconds to collect all messages and understand context
      
      for (const [threadId, pending] of pendingThreads.entries()) {
        // Wait for messages to stop coming
        if (now - pending.lastUpdate < WAIT_TIME_MS) {
          continue; // Still receiving messages, wait more
        }
        
        // Mark as processing to prevent duplicate
        pending.processed = true;
        
        try {
          // Combine all messages with better context
          const allMessages = pending.messages.map(m => m.text).join('\n');
          const userId = pending.messages[0].userId;
          
          console.log(`\n💭 Analyzing ${pending.messages.length} message(s) from thread ${threadId}...`);
          console.log(`   Taking 5 seconds to understand context and user's style...`);
          console.log(`   Combined context: "${allMessages.substring(0, 100)}..."`);
          
          // Extract user's communication style
          const userStyle = {
            isArabic: /[\u0600-\u06FF]/.test(allMessages),
            isEnglish: /[a-zA-Z]/.test(allMessages),
            hasMixedLanguage: /[\u0600-\u06FF]/.test(allMessages) && /[a-zA-Z]/.test(allMessages),
            isShortMessages: allMessages.split('\n').every(m => m.length < 50),
            userPhrases: extractKeyPhrases(allMessages)
          };
          
          console.log(`   User style: ${userStyle.isArabic ? 'Arabic' : ''} ${userStyle.isEnglish ? 'English' : ''}`);
          console.log(`   Message pattern: ${userStyle.isShortMessages ? 'Short' : 'Detailed'}`);
          
          // Process with complete intelligence system
          const response = await processMessageWithIntelligence(
            allMessages,
            threadId,
            userId,
            userStyle // Pass user style for context
          );
          
          // Send single comprehensive response ONCE
          await ig.entity.directThread(threadId).broadcastText(response);
          
          console.log(`   ✅ Sent ONE comprehensive response after understanding context\n`);
          console.log('='.repeat(60));
          
          // Remove from pending
          pendingThreads.delete(threadId);
          
          // Wait a bit before next
          await sleep(2);
          
        } catch (error) {
          console.error('❌ Error processing thread:', error.message);
          pendingThreads.delete(threadId);
        }
      }
    }
    
    // Check for NEW messages every 5 seconds
    console.log(`\n🔄 Message Collection Settings:`);
    console.log(`   📥 Checking for new messages: Every ${WAIT_TIME} seconds`);
    console.log(`   ⏱️  Wait time for multi-messages: 5 seconds`);
    console.log(`   🆕 Only responding to: NEW messages after startup`);
    console.log(`   📋 Old messages: Marked as seen (not processed)\n`);
    
    setInterval(checkForMessages, WAIT_TIME * 1000);
    
    // Process PENDING threads every 1 second (to respond after 5-second wait)
    setInterval(processPendingThreads, 1000);
    
    // Initial check to mark old messages as seen
    console.log('🔍 Running initial scan to mark old messages...');
    checkForMessages();
    
    console.log('✅ Bot is running! Press Ctrl+C to stop.\n');
    
  } catch (error) {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  }
}

// Start the bot
console.log('\n🤖 ============================================');
console.log('   MOBPC INTELLIGENT INSTAGRAM BOT');
console.log('   Powered by Phases 1-5 Intelligence System');
console.log('============================================\n');

startInstagramBot().catch(error => {
  console.error('❌ Failed to start bot:', error);
  process.exit(1);
});
