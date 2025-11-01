import fs from 'fs';
import path from 'path';

interface ConversationMemory {
  userId: string;
  lastGreeting?: string;
  greetingsUsed: string[];
  topicsDiscussed: string[];
  lastInteraction: number;
  sessionStarted: number;
  messageCount: number;
  language?: string;
  tone?: string;
  preferences?: Record<string, any>;
}

interface GreetingOptions {
  language: string;
  isReturningUser: boolean;
  timeOfDay: string;
  previousTopics: string[];
}

class ConversationImprover {
  private memoryMap: Map<string, ConversationMemory>;
  private greetingVariations: Record<string, string[]>;
  private conversationPatterns: any;
  private readonly MEMORY_FILE_PATH: string;
  
  constructor() {
    this.memoryMap = new Map();
    this.MEMORY_FILE_PATH = path.join(process.cwd(), 'data', 'conversation_memory.json');
    this.loadConversationPatterns();
    this.loadMemoryFromFile();
  }

  private loadConversationPatterns(): void {
    try {
      const patternFile = path.join(process.cwd(), 'config', 'conversation_patterns.json');
      const patterns = JSON.parse(fs.readFileSync(patternFile, 'utf-8'));
      this.greetingVariations = patterns.greeting_variations || { english: [], arabic: [] };
      this.conversationPatterns = patterns;
    } catch (error) {
      console.error('Failed to load conversation patterns:', error);
      this.greetingVariations = { english: [], arabic: [] };
      this.conversationPatterns = { improvisation: { enabled: true } };
    }
  }

  private loadMemoryFromFile(): void {
    try {
      if (fs.existsSync(this.MEMORY_FILE_PATH)) {
        const fileContent = fs.readFileSync(this.MEMORY_FILE_PATH, 'utf-8');
        const memories = JSON.parse(fileContent);
        
        Object.entries(memories).forEach(([userId, memory]) => {
          this.memoryMap.set(userId, memory as ConversationMemory);
        });
        
        console.log(`Loaded ${this.memoryMap.size} conversation memories`);
      }
    } catch (error) {
      console.error('Failed to load conversation memory:', error);
    }
  }

  private saveMemoryToFile(): void {
    try {
      const memoryObject = Object.fromEntries(this.memoryMap);
      
      // Ensure the directory exists
      const dir = path.dirname(this.MEMORY_FILE_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      
      fs.writeFileSync(this.MEMORY_FILE_PATH, JSON.stringify(memoryObject, null, 2));
    } catch (error) {
      console.error('Failed to save conversation memory:', error);
    }
  }

  public getOrCreateMemory(userId: string): ConversationMemory {
    if (!this.memoryMap.has(userId)) {
      const newMemory: ConversationMemory = {
        userId,
        greetingsUsed: [],
        topicsDiscussed: [],
        lastInteraction: Date.now(),
        sessionStarted: Date.now(),
        messageCount: 0
      };
      this.memoryMap.set(userId, newMemory);
    }
    
    return this.memoryMap.get(userId)!;
  }

  public updateMemory(userId: string, updates: Partial<ConversationMemory>): void {
    const memory = this.getOrCreateMemory(userId);
    Object.assign(memory, updates, { lastInteraction: Date.now() });
    memory.messageCount++;
    this.memoryMap.set(userId, memory);
    this.saveMemoryToFile();
  }

  public trackGreeting(userId: string, greeting: string): void {
    const memory = this.getOrCreateMemory(userId);
    memory.lastGreeting = greeting;
    memory.greetingsUsed.push(greeting);
    this.updateMemory(userId, memory);
  }

  public trackTopic(userId: string, topic: string): void {
    const memory = this.getOrCreateMemory(userId);
    if (!memory.topicsDiscussed.includes(topic)) {
      memory.topicsDiscussed.push(topic);
    }
    this.updateMemory(userId, memory);
  }

  public getSuitableGreeting(options: GreetingOptions): string {
    const { language, isReturningUser, previousTopics } = options;
    const availableGreetings = language === 'ar' ? 
      this.greetingVariations.arabic : 
      this.greetingVariations.english;
    
    if (!availableGreetings || availableGreetings.length === 0) {
      return language === 'ar' ? 'مرحباً! كيف يمكنني مساعدتك؟' : 'Hey! How can I help you?';
    }
    
    // For returning users with previous topics
    if (isReturningUser && previousTopics.length > 0 && Math.random() > 0.5) {
      const contextStarters = this.conversationPatterns.conversation_starters_by_context?.returning_user || [];
      if (contextStarters.length > 0) {
        const randomStarter = contextStarters[Math.floor(Math.random() * contextStarters.length)];
        return randomStarter.replace('{previous_category}', previousTopics[0]);
      }
    }
    
    // Filter out greetings already used with this user if possible
    const memory = this.getOrCreateMemory(options.isReturningUser ? options.language : '');
    let unusedGreetings = availableGreetings;
    
    if (memory && memory.greetingsUsed && memory.greetingsUsed.length > 0) {
      unusedGreetings = availableGreetings.filter(g => !memory.greetingsUsed.includes(g));
      
      // If all greetings used or none available, reset to all greetings
      if (unusedGreetings.length === 0) {
        unusedGreetings = availableGreetings;
      }
    }
    
    const randomIndex = Math.floor(Math.random() * unusedGreetings.length);
    return unusedGreetings[randomIndex];
  }
  
  public isFirstMessageInConversation(userId: string): boolean {
    const memory = this.getOrCreateMemory(userId);
    return memory.messageCount === 0;
  }
  
  public isReturningUser(userId: string): boolean {
    const memory = this.getOrCreateMemory(userId);
    const now = Date.now();
    const hoursSinceLastInteraction = (now - memory.lastInteraction) / (1000 * 60 * 60);
    
    // Consider a user returning if they haven't interacted in over 3 hours
    return memory.messageCount > 0 && hoursSinceLastInteraction > 3;
  }
  
  public shouldUseGreeting(userId: string): boolean {
    const memory = this.getOrCreateMemory(userId);
    
    // Always greet a first-time user
    if (memory.messageCount === 0) return true;
    
    const now = Date.now();
    const hoursSinceLastInteraction = (now - memory.lastInteraction) / (1000 * 60 * 60);
    
    // Greet returning users after 3 hours
    return hoursSinceLastInteraction > 3;
  }
  
  public getTimeOfDay(): string {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 17) return 'afternoon';
    if (hour >= 17 && hour < 22) return 'evening';
    return 'night';
  }
  
  public determineLanguage(messageText: string): string {
    // Simple language detection based on Arabic character presence
    const arabicPattern = /[\u0600-\u06FF]/;
    return arabicPattern.test(messageText) ? 'ar' : 'en';
  }
  
  public cleanupOldMemories(): void {
    const now = Date.now();
    const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
    
    // Use Object.keys instead of entries() for better compatibility
    const userIds = Array.from(this.memoryMap.keys());
    for (let i = 0; i < userIds.length; i++) {
      const userId = userIds[i];
      const memory = this.memoryMap.get(userId);
      if (now - memory.lastInteraction > MAX_AGE_MS) {
        this.memoryMap.delete(userId);
      }
    }
    
    this.saveMemoryToFile();
  }
}

// Export a singleton instance
const conversationImprover = new ConversationImprover();
export default conversationImprover;
