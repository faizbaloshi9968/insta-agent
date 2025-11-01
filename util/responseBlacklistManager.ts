/**
 * Response Blacklist Manager
 * 
 * This advanced system tracks, filters, and prevents problematic language patterns:
 * - Inappropriate greetings in the middle or end of conversations
 * - Non-Omani dialect expressions (Egyptian, Levantine, etc.)
 * - Phrases that reveal AI nature
 * - Other blacklisted words or expressions
 * 
 * The system learns from mistakes and builds a self-improving filter over time.
 */

import fs from 'fs';
import path from 'path';
import languageDetector from './languageDetector';

interface BlacklistEntry {
  phrase: string;
  reason: 'dialect_inconsistency' | 'inappropriate_greeting' | 'ai_revealing' | 'other';
  replacement?: string;
  firstSeen: number;
  lastSeen: number;
  occurrences: number;
  context?: string;
  severity: 1 | 2 | 3; // 1=warning, 2=problematic, 3=critical
}

interface BlacklistLog {
  entries: Record<string, BlacklistEntry>;
  stats: {
    totalEntries: number;
    dialectIssues: number;
    greetingIssues: number;
    aiRevealingIssues: number;
    otherIssues: number;
    lastUpdated: number;
  };
  version: string;
}

class ResponseBlacklistManager {
  private blacklist: BlacklistLog;
  private readonly BLACKLIST_PATH: string;
  private readonly DEFAULT_REPLACEMENTS: Record<string, string> = {
    // Egyptian to Omani/Khaleeji replacements
    'دي': 'هذي',
    'ده': 'هذا',
    'عايز': 'أبغى',
    'عاوز': 'أبي',
    'بتاع': 'حق',
    'ازاي': 'كيف',
    'دلوقتي': 'الحين',
    'كويس': 'زين',
    'اوي': 'وايد',
    'خالص': 'مرة',
    'ازيك': 'شخبارك',
    'عامل ايه': 'شلونك',
    'ايه': 'شنو',
    // Levantine to Omani/Khaleeji replacements
    'هلق': 'الحين',
    'هيك': 'جذي',
    'بدي': 'أبي',
    'شو': 'شنو',
    // Mid-conversation inappropriate greetings
    'شحالك؟': '',
    'شخبارك؟': '',
    'كيف حالك؟': '',
    'how are you?': '',
    // AI-revealing phrases
    'كما ذكرت سابقاً': 'مثل ما قلت',
    'يمكنني مساعدتك': 'أقدر أساعدك',
    'يسعدني مساعدتك': 'يشرفني أخدمك',
    'أنا هنا لمساعدتك': 'أنا موجود',
    'as an ai': 'as a representative',
    'as an assistant': 'as a team member'
  };

  // Greeting patterns to detect and filter in mid-conversation
  private readonly GREETING_PATTERNS: RegExp[] = [
    /شحالك\??/,
    /شخبارك\??/,
    /كيف حالك\??/,
    /كيفك\??/,
    /how are you\??/i,
    /how's it going\??/i,
    /how have you been\??/i
  ];

  // Egyptian dialect markers
  private readonly EGYPTIAN_PATTERNS: RegExp[] = [
    /\b(دي|ده|عايز|عاوز|بتاع|ازاي|دلوقتي|اوي|خالص|ازيك|عامل ايه|فين|ايه)\b/,
    /المواصفات دي/,
    /العروض دي/,
    /الأسعار دي/,
    /الحاجات دي/
  ];
  
  // Levantine dialect markers
  private readonly LEVANTINE_PATTERNS: RegExp[] = [
    /\b(هلق|هيك|بدي|شو|هيدا|هيدي|منيح|كتير|عم)\b/
  ];
  
  // AI-revealing phrases
  private readonly AI_REVEALING_PATTERNS: RegExp[] = [
    /كما ذكرت سابقاً/,
    /يمكنني مساعدتك/,
    /يسعدني مساعدتك/,
    /أنا هنا لمساعدتك/,
    /as an ai/i,
    /as an assistant/i,
    /i'm an ai/i,
    /i am an ai/i
  ];
  
  constructor() {
    this.BLACKLIST_PATH = path.join(process.cwd(), 'data', 'response_blacklist.json');
    this.loadBlacklist();
  }
  
  /**
   * Load blacklist from file
   */
  private loadBlacklist(): void {
    try {
      if (fs.existsSync(this.BLACKLIST_PATH)) {
        const fileData = fs.readFileSync(this.BLACKLIST_PATH, 'utf-8');
        this.blacklist = JSON.parse(fileData);
        console.log(`[Blacklist] Loaded ${Object.keys(this.blacklist.entries).length} blacklisted entries`);
      } else {
        // Initialize new blacklist
        this.blacklist = {
          entries: {},
          stats: {
            totalEntries: 0,
            dialectIssues: 0,
            greetingIssues: 0,
            aiRevealingIssues: 0,
            otherIssues: 0,
            lastUpdated: Date.now()
          },
          version: '1.0.0'
        };
        
        // Add default entries from DEFAULT_REPLACEMENTS
        Object.entries(this.DEFAULT_REPLACEMENTS).forEach(([phrase, replacement]) => {
          let reason: 'dialect_inconsistency' | 'inappropriate_greeting' | 'ai_revealing' | 'other' = 'other';
          
          // Determine reason based on the phrase
          if (this.EGYPTIAN_PATTERNS.some(pattern => pattern.test(phrase)) || 
              this.LEVANTINE_PATTERNS.some(pattern => pattern.test(phrase))) {
            reason = 'dialect_inconsistency';
          } else if (this.GREETING_PATTERNS.some(pattern => pattern.test(phrase))) {
            reason = 'inappropriate_greeting';
          } else if (this.AI_REVEALING_PATTERNS.some(pattern => pattern.test(phrase))) {
            reason = 'ai_revealing';
          }
          
          this.blacklist.entries[phrase] = {
            phrase,
            reason,
            replacement: replacement || undefined,
            firstSeen: Date.now(),
            lastSeen: Date.now(),
            occurrences: 1,
            severity: 2
          };
          
          // Update stats
          this.blacklist.stats.totalEntries++;
          if (reason === 'dialect_inconsistency') this.blacklist.stats.dialectIssues++;
          else if (reason === 'inappropriate_greeting') this.blacklist.stats.greetingIssues++;
          else if (reason === 'ai_revealing') this.blacklist.stats.aiRevealingIssues++;
          else this.blacklist.stats.otherIssues++;
        });
        
        this.saveBlacklist();
        console.log('[Blacklist] Initialized new response blacklist');
      }
    } catch (error) {
      console.error('[Blacklist] Error loading response blacklist:', error);
      // Initialize new blacklist on error
      this.blacklist = {
        entries: {},
        stats: {
          totalEntries: 0,
          dialectIssues: 0,
          greetingIssues: 0,
          aiRevealingIssues: 0,
          otherIssues: 0,
          lastUpdated: Date.now()
        },
        version: '1.0.0'
      };
    }
  }
  
  /**
   * Save blacklist to file
   */
  private saveBlacklist(): void {
    try {
      // Ensure directory exists
      const dir = path.dirname(this.BLACKLIST_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      
      // Update stats before saving
      this.blacklist.stats.totalEntries = Object.keys(this.blacklist.entries).length;
      this.blacklist.stats.lastUpdated = Date.now();
      this.blacklist.stats.dialectIssues = Object.values(this.blacklist.entries)
        .filter(entry => entry.reason === 'dialect_inconsistency').length;
      this.blacklist.stats.greetingIssues = Object.values(this.blacklist.entries)
        .filter(entry => entry.reason === 'inappropriate_greeting').length;
      this.blacklist.stats.aiRevealingIssues = Object.values(this.blacklist.entries)
        .filter(entry => entry.reason === 'ai_revealing').length;
      this.blacklist.stats.otherIssues = Object.values(this.blacklist.entries)
        .filter(entry => entry.reason === 'other').length;
      
      // Write to file
      fs.writeFileSync(this.BLACKLIST_PATH, JSON.stringify(this.blacklist, null, 2), 'utf-8');
    } catch (error) {
      console.error('[Blacklist] Error saving response blacklist:', error);
    }
  }
  
  /**
   * Add a new entry to the blacklist
   */
  public addEntry(
    phrase: string,
    reason: 'dialect_inconsistency' | 'inappropriate_greeting' | 'ai_revealing' | 'other',
    replacement?: string,
    severity: 1 | 2 | 3 = 2,
    context?: string
  ): void {
    const now = Date.now();
    const normalizedPhrase = phrase.trim().toLowerCase();
    
    // Skip if phrase is too short
    if (normalizedPhrase.length < 2) return;
    
    // If entry already exists, update it
    if (this.blacklist.entries[normalizedPhrase]) {
      this.blacklist.entries[normalizedPhrase].occurrences++;
      this.blacklist.entries[normalizedPhrase].lastSeen = now;
      
      // Update replacement if provided
      if (replacement) {
        this.blacklist.entries[normalizedPhrase].replacement = replacement;
      }
      
      // Update context if provided
      if (context) {
        this.blacklist.entries[normalizedPhrase].context = context;
      }
      
      // Update severity if higher
      if (severity > this.blacklist.entries[normalizedPhrase].severity) {
        this.blacklist.entries[normalizedPhrase].severity = severity;
      }
    } else {
      // Create new entry
      this.blacklist.entries[normalizedPhrase] = {
        phrase: normalizedPhrase,
        reason,
        replacement,
        firstSeen: now,
        lastSeen: now,
        occurrences: 1,
        context,
        severity
      };
    }
    
    this.saveBlacklist();
  }
  
  /**
   * Get all blacklisted phrases for a specific category
   */
  public getBlacklistedPhrases(reason?: 'dialect_inconsistency' | 'inappropriate_greeting' | 'ai_revealing' | 'other'): string[] {
    if (!reason) {
      return Object.keys(this.blacklist.entries);
    }
    
    return Object.values(this.blacklist.entries)
      .filter(entry => entry.reason === reason)
      .map(entry => entry.phrase);
  }
  
  /**
   * Check if a response contains blacklisted phrases
   * and return information about the issues
   */
  public checkResponse(response: string): {
    hasIssues: boolean;
    issues: Array<{
      phrase: string;
      reason: 'dialect_inconsistency' | 'inappropriate_greeting' | 'ai_revealing' | 'other';
      replacement?: string;
      severity: 1 | 2 | 3;
    }>;
  } {
    const issues: Array<{
      phrase: string;
      reason: 'dialect_inconsistency' | 'inappropriate_greeting' | 'ai_revealing' | 'other';
      replacement?: string;
      severity: 1 | 2 | 3;
    }> = [];
    
    // Check against known blacklisted phrases
    Object.values(this.blacklist.entries).forEach(entry => {
      // Create a regex that matches word boundaries for the phrase
      const phraseRegex = new RegExp(`\\b${entry.phrase}\\b`, 'i');
      if (phraseRegex.test(response)) {
        issues.push({
          phrase: entry.phrase,
          reason: entry.reason,
          replacement: entry.replacement,
          severity: entry.severity
        });
      }
    });
    
    // Check for Egyptian dialect patterns
    this.EGYPTIAN_PATTERNS.forEach(pattern => {
      const matches = response.match(pattern);
      if (matches && matches[0]) {
        const phrase = matches[0];
        // Skip if already in issues
        if (!issues.some(issue => issue.phrase === phrase)) {
          issues.push({
            phrase,
            reason: 'dialect_inconsistency',
            replacement: this.DEFAULT_REPLACEMENTS[phrase],
            severity: 2
          });
          
          // Add to blacklist if not already there
          if (!this.blacklist.entries[phrase]) {
            this.addEntry(phrase, 'dialect_inconsistency', this.DEFAULT_REPLACEMENTS[phrase], 2, response);
          }
        }
      }
    });
    
    // Check for Levantine dialect patterns
    this.LEVANTINE_PATTERNS.forEach(pattern => {
      const matches = response.match(pattern);
      if (matches && matches[0]) {
        const phrase = matches[0];
        // Skip if already in issues
        if (!issues.some(issue => issue.phrase === phrase)) {
          issues.push({
            phrase,
            reason: 'dialect_inconsistency',
            replacement: this.DEFAULT_REPLACEMENTS[phrase],
            severity: 2
          });
          
          // Add to blacklist if not already there
          if (!this.blacklist.entries[phrase]) {
            this.addEntry(phrase, 'dialect_inconsistency', this.DEFAULT_REPLACEMENTS[phrase], 2, response);
          }
        }
      }
    });
    
    // Check for greeting patterns in non-initial messages (assuming this is mid-conversation)
    this.GREETING_PATTERNS.forEach(pattern => {
      const matches = response.match(pattern);
      if (matches && matches[0]) {
        const phrase = matches[0];
        // Skip if already in issues
        if (!issues.some(issue => issue.phrase === phrase)) {
          issues.push({
            phrase,
            reason: 'inappropriate_greeting',
            replacement: '',
            severity: 2
          });
          
          // Add to blacklist if not already there
          if (!this.blacklist.entries[phrase]) {
            this.addEntry(phrase, 'inappropriate_greeting', '', 2, response);
          }
        }
      }
    });
    
    // Check for AI-revealing patterns
    this.AI_REVEALING_PATTERNS.forEach(pattern => {
      const matches = response.match(pattern);
      if (matches && matches[0]) {
        const phrase = matches[0];
        // Skip if already in issues
        if (!issues.some(issue => issue.phrase === phrase)) {
          issues.push({
            phrase,
            reason: 'ai_revealing',
            replacement: this.DEFAULT_REPLACEMENTS[phrase],
            severity: 3
          });
          
          // Add to blacklist if not already there
          if (!this.blacklist.entries[phrase]) {
            this.addEntry(phrase, 'ai_revealing', this.DEFAULT_REPLACEMENTS[phrase], 3, response);
          }
        }
      }
    });
    
    return {
      hasIssues: issues.length > 0,
      issues
    };
  }
  
  /**
   * Fix issues in a response based on blacklisted phrases
   */
  public fixResponse(response: string, isFollowUpMessage = true): {
    fixedResponse: string;
    issues: Array<{
      phrase: string;
      reason: string;
      replacement?: string;
      severity: number;
    }>;
    wasFixed: boolean;
  } {
    const { issues } = this.checkResponse(response);
    let fixedResponse = response;
    
    // Apply fixes based on severity and reason
    issues.forEach(issue => {
      const replacement = issue.replacement || '';
      
      // For greeting issues in follow-up messages, always remove them
      if (isFollowUpMessage && issue.reason === 'inappropriate_greeting') {
        // Remove the greeting phrase and any surrounding punctuation/whitespace
        const regex = new RegExp(`\\s*\\b${issue.phrase}\\b[\\s,.?!]*`, 'gi');
        fixedResponse = fixedResponse.replace(regex, ' ');
      } 
      // For dialect inconsistencies and other issues, replace them if replacement exists
      else if (issue.replacement) {
        const regex = new RegExp(`\\b${issue.phrase}\\b`, 'gi');
        fixedResponse = fixedResponse.replace(regex, issue.replacement);
      }
    });
    
    // Clean up double spaces and trim
    fixedResponse = fixedResponse.replace(/\s+/g, ' ').trim();
    
    // Log issues for analysis
    if (issues.length > 0) {
      this.logResponseIssues(response, issues);
    }
    
    return {
      fixedResponse,
      issues,
      wasFixed: fixedResponse !== response
    };
  }
  
  /**
   * Log response issues to a separate log file for analysis
   */
  private logResponseIssues(response: string, issues: any[]): void {
    try {
      const logPath = path.join(process.cwd(), 'data', 'response_issues.log');
      const now = new Date().toISOString();
      const logEntry = `[${now}] Issues found:\n${JSON.stringify(issues, null, 2)}\nResponse: ${response}\n\n`;
      
      // Append to log file
      fs.appendFileSync(logPath, logEntry);
    } catch (error) {
      console.error('[Blacklist] Error logging response issues:', error);
    }
  }
  
  /**
   * Generate a blacklist prompt addition to help the AI avoid problematic phrases
   */
  public generateBlacklistPrompt(): string {
    // Get the most common issues
    const dialectIssues = Object.values(this.blacklist.entries)
      .filter(entry => entry.reason === 'dialect_inconsistency')
      .sort((a, b) => b.occurrences - a.occurrences)
      .slice(0, 10)
      .map(entry => entry.phrase + (entry.replacement ? ` → ${entry.replacement}` : ''));
      
    const greetingIssues = Object.values(this.blacklist.entries)
      .filter(entry => entry.reason === 'inappropriate_greeting')
      .sort((a, b) => b.occurrences - a.occurrences)
      .slice(0, 5)
      .map(entry => entry.phrase);
      
    const aiRevealingIssues = Object.values(this.blacklist.entries)
      .filter(entry => entry.reason === 'ai_revealing')
      .sort((a, b) => b.occurrences - a.occurrences)
      .slice(0, 5)
      .map(entry => entry.phrase);
    
    // Build prompt
    let prompt = "IMPORTANT - AVOID THESE MISTAKES:\n";
    
    if (dialectIssues.length > 0) {
      prompt += "\n1. NEVER use these non-Omani words or phrases (use the replacements instead):\n";
      prompt += dialectIssues.map(issue => `   - ${issue}`).join('\n');
    }
    
    if (greetingIssues.length > 0) {
      prompt += "\n\n2. NEVER ask these greeting questions in the middle or end of conversations:\n";
      prompt += greetingIssues.map(issue => `   - ${issue}`).join('\n');
    }
    
    if (aiRevealingIssues.length > 0) {
      prompt += "\n\n3. NEVER use these AI-revealing phrases:\n";
      prompt += aiRevealingIssues.map(issue => `   - ${issue}`).join('\n');
    }
    
    prompt += "\n\nALWAYS maintain Omani/Khaleeji dialect, NEVER use Egyptian or Levantine Arabic expressions.";
    
    return prompt;
  }
  
  /**
   * Get statistics about the blacklist
   */
  public getStats(): any {
    return {
      ...this.blacklist.stats,
      topDialectIssues: this.getTopIssues('dialect_inconsistency', 10),
      topGreetingIssues: this.getTopIssues('inappropriate_greeting', 5),
      topAIRevealingIssues: this.getTopIssues('ai_revealing', 5)
    };
  }
  
  /**
   * Get top issues by category
   */
  private getTopIssues(reason: 'dialect_inconsistency' | 'inappropriate_greeting' | 'ai_revealing' | 'other', limit: number): Array<{phrase: string, occurrences: number, replacement?: string}> {
    return Object.values(this.blacklist.entries)
      .filter(entry => entry.reason === reason)
      .sort((a, b) => b.occurrences - a.occurrences)
      .slice(0, limit)
      .map(entry => ({
        phrase: entry.phrase,
        occurrences: entry.occurrences,
        replacement: entry.replacement
      }));
  }
  
  /**
   * Export blacklist data for analysis
   */
  public exportBlacklist(format: 'json' | 'csv' = 'json'): string {
    const exportPath = path.join(process.cwd(), 'data', `response_blacklist_export_${Date.now()}.${format}`);
    
    if (format === 'csv') {
      // Generate CSV
      const header = 'phrase,reason,replacement,firstSeen,lastSeen,occurrences,severity\n';
      const rows = Object.values(this.blacklist.entries).map(entry => 
        `"${entry.phrase.replace(/"/g, '""')}",${entry.reason},"${entry.replacement || ''}",${entry.firstSeen},${entry.lastSeen},${entry.occurrences},${entry.severity}`
      ).join('\n');
      
      fs.writeFileSync(exportPath, header + rows, 'utf-8');
    } else {
      // Default to JSON export
      fs.writeFileSync(exportPath, JSON.stringify(this.blacklist, null, 2), 'utf-8');
    }
    
    console.log(`[Blacklist] Exported to ${exportPath}`);
    return exportPath;
  }
}

// Export singleton instance
const responseBlacklistManager = new ResponseBlacklistManager();
export default responseBlacklistManager;
