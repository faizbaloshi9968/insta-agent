/**
 * Response Logger
 * 
 * Advanced logging system that captures, analyzes, and improves agent responses over time.
 * This system tracks every response, flags issues, and builds an intelligence layer
 * that helps prevent the same mistakes from occurring again.
 */

import fs from 'fs';
import path from 'path';
import responseBlacklistManager from './responseBlacklistManager';

interface ResponseLogEntry {
  timestamp: number;
  userId: string;
  userMessage: string;
  originalResponse: string;
  fixedResponse?: string;
  issues?: Array<{
    phrase: string;
    reason: string;
    replacement?: string;
    severity: number;
  }>;
  conversationId: string;
  messageNumber: number;
  language: 'en' | 'ar' | 'mixed';
  isFixed: boolean;
}

interface ResponseLogStats {
  totalResponses: number;
  responsesWithIssues: number;
  fixedResponses: number;
  issuesByType: Record<string, number>;
  mostCommonIssues: Array<{phrase: string, count: number}>;
  lastUpdated: number;
}

class ResponseLogger {
  private logs: ResponseLogEntry[] = [];
  private readonly LOG_FILE_PATH: string;
  private readonly STATS_FILE_PATH: string;
  private readonly MAX_LOG_ENTRIES: number = 1000;
  private stats: ResponseLogStats;
  private conversationIds: Record<string, {
    id: string;
    messageCount: number;
    startTime: number;
    lastTime: number;
  }> = {};
  
  constructor() {
    const logDir = path.join(process.cwd(), 'data', 'logs');
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
    
    this.LOG_FILE_PATH = path.join(logDir, 'response_log.json');
    this.STATS_FILE_PATH = path.join(logDir, 'response_stats.json');
    this.loadLogs();
    this.loadStats();
  }
  
  /**
   * Load logs from file
   */
  private loadLogs(): void {
    try {
      if (fs.existsSync(this.LOG_FILE_PATH)) {
        const fileData = fs.readFileSync(this.LOG_FILE_PATH, 'utf-8');
        this.logs = JSON.parse(fileData);
        console.log(`[ResponseLogger] Loaded ${this.logs.length} response logs`);
      }
    } catch (error) {
      console.error('[ResponseLogger] Error loading logs:', error);
      this.logs = [];
    }
  }
  
  /**
   * Load stats from file
   */
  private loadStats(): void {
    try {
      if (fs.existsSync(this.STATS_FILE_PATH)) {
        const fileData = fs.readFileSync(this.STATS_FILE_PATH, 'utf-8');
        this.stats = JSON.parse(fileData);
        console.log(`[ResponseLogger] Loaded response stats`);
      } else {
        this.initializeStats();
      }
    } catch (error) {
      console.error('[ResponseLogger] Error loading stats:', error);
      this.initializeStats();
    }
  }
  
  /**
   * Initialize stats object
   */
  private initializeStats(): void {
    this.stats = {
      totalResponses: 0,
      responsesWithIssues: 0,
      fixedResponses: 0,
      issuesByType: {
        dialect_inconsistency: 0,
        inappropriate_greeting: 0,
        ai_revealing: 0,
        other: 0
      },
      mostCommonIssues: [],
      lastUpdated: Date.now()
    };
  }
  
  /**
   * Save logs to file
   */
  private saveLogs(): void {
    try {
      // Limit log size
      if (this.logs.length > this.MAX_LOG_ENTRIES) {
        this.logs = this.logs.slice(-this.MAX_LOG_ENTRIES);
      }
      
      fs.writeFileSync(this.LOG_FILE_PATH, JSON.stringify(this.logs, null, 2), 'utf-8');
    } catch (error) {
      console.error('[ResponseLogger] Error saving logs:', error);
    }
  }
  
  /**
   * Save stats to file
   */
  private saveStats(): void {
    try {
      fs.writeFileSync(this.STATS_FILE_PATH, JSON.stringify(this.stats, null, 2), 'utf-8');
    } catch (error) {
      console.error('[ResponseLogger] Error saving stats:', error);
    }
  }
  
  /**
   * Get or create conversation ID for a user
   */
  private getConversationId(userId: string): {id: string, messageNumber: number} {
    const now = Date.now();
    
    // If user has no conversation or last message was more than 30 minutes ago, create new conversation
    if (!this.conversationIds[userId] || (now - this.conversationIds[userId].lastTime > 30 * 60 * 1000)) {
      this.conversationIds[userId] = {
        id: `${userId}_${now}`,
        messageCount: 1,
        startTime: now,
        lastTime: now
      };
      return {
        id: this.conversationIds[userId].id,
        messageNumber: 1
      };
    }
    
    // Update last time and increment message count
    this.conversationIds[userId].lastTime = now;
    this.conversationIds[userId].messageCount++;
    
    return {
      id: this.conversationIds[userId].id,
      messageNumber: this.conversationIds[userId].messageCount
    };
  }
  
  /**
   * Log a response and check for issues
   */
  public logResponse(
    userId: string,
    userMessage: string,
    response: string,
    language: 'en' | 'ar' | 'mixed' = 'ar'
  ): {
    fixedResponse: string;
    hadIssues: boolean;
    issues: any[];
  } {
    // Get conversation metadata
    const { id: conversationId, messageNumber } = this.getConversationId(userId);
    
    // Check if this is a follow-up message (not first in conversation)
    const isFollowUp = messageNumber > 1;
    
    // Check response for issues
    const { fixedResponse, issues, wasFixed } = responseBlacklistManager.fixResponse(response, isFollowUp);
    
    // Create log entry
    const logEntry: ResponseLogEntry = {
      timestamp: Date.now(),
      userId,
      userMessage,
      originalResponse: response,
      fixedResponse: wasFixed ? fixedResponse : undefined,
      issues: issues.length > 0 ? issues : undefined,
      conversationId,
      messageNumber,
      language,
      isFixed: wasFixed
    };
    
    // Add to logs
    this.logs.push(logEntry);
    
    // Update stats
    this.stats.totalResponses++;
    if (issues.length > 0) {
      this.stats.responsesWithIssues++;
      
      // Update issues by type
      issues.forEach(issue => {
        this.stats.issuesByType[issue.reason] = (this.stats.issuesByType[issue.reason] || 0) + 1;
      });
    }
    if (wasFixed) {
      this.stats.fixedResponses++;
    }
    this.stats.lastUpdated = Date.now();
    
    // Update most common issues
    this.updateMostCommonIssues();
    
    // Save changes
    this.saveLogs();
    this.saveStats();
    
    // Log issues to console if any were found and fixed
    if (wasFixed && issues.length > 0) {
      console.log(`[ResponseFixer] Fixed ${issues.length} issues in response:`);
      issues.forEach(issue => {
        console.log(`- ${issue.reason}: "${issue.phrase}" ${issue.replacement ? `-> "${issue.replacement}"` : ''}`);
      });
    }
    
    return {
      fixedResponse,
      hadIssues: issues.length > 0,
      issues
    };
  }
  
  /**
   * Update most common issues in stats
   */
  private updateMostCommonIssues(): void {
    // Count issues by phrase
    const issueCounts: Record<string, number> = {};
    this.logs
      .filter(log => log.issues && log.issues.length > 0)
      .forEach(log => {
        log.issues!.forEach(issue => {
          issueCounts[issue.phrase] = (issueCounts[issue.phrase] || 0) + 1;
        });
      });
    
    // Sort and limit
    this.stats.mostCommonIssues = Object.entries(issueCounts)
      .map(([phrase, count]) => ({ phrase, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 20);
  }
  
  /**
   * Get statistics about the logged responses
   */
  public getStats(): ResponseLogStats {
    return this.stats;
  }
  
  /**
   * Get recent issues for a specific user
   */
  public getRecentIssues(userId?: string, limit: number = 10): any[] {
    let filteredLogs = this.logs.filter(log => log.issues && log.issues.length > 0);
    
    if (userId) {
      filteredLogs = filteredLogs.filter(log => log.userId === userId);
    }
    
    return filteredLogs
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit)
      .map(log => ({
        timestamp: new Date(log.timestamp).toISOString(),
        issues: log.issues,
        userMessage: log.userMessage,
        originalResponse: log.originalResponse,
        fixedResponse: log.fixedResponse
      }));
  }
  
  /**
   * Generate a detailed report of response quality
   */
  public generateReport(): string {
    // Calculate stats
    const totalIssues = Object.values(this.stats.issuesByType).reduce((sum, count) => sum + count, 0);
    const issueRate = this.stats.totalResponses > 0 
      ? (this.stats.responsesWithIssues / this.stats.totalResponses * 100).toFixed(2) 
      : '0';
    const fixRate = this.stats.responsesWithIssues > 0 
      ? (this.stats.fixedResponses / this.stats.responsesWithIssues * 100).toFixed(2) 
      : '0';
    
    // Build report
    let report = `# Response Quality Report\n\n`;
    report += `Generated: ${new Date().toISOString()}\n\n`;
    report += `## Overall Statistics\n\n`;
    report += `- Total Responses: ${this.stats.totalResponses}\n`;
    report += `- Responses with Issues: ${this.stats.responsesWithIssues} (${issueRate}%)\n`;
    report += `- Fixed Responses: ${this.stats.fixedResponses} (${fixRate}% of issues)\n`;
    report += `- Total Issues Found: ${totalIssues}\n\n`;
    
    report += `## Issues by Type\n\n`;
    for (const [type, count] of Object.entries(this.stats.issuesByType)) {
      const percentage = totalIssues > 0 ? (count / totalIssues * 100).toFixed(2) : '0';
      report += `- ${type}: ${count} (${percentage}%)\n`;
    }
    
    report += `\n## Most Common Issues\n\n`;
    this.stats.mostCommonIssues.forEach((issue, index) => {
      report += `${index + 1}. "${issue.phrase}" - ${issue.count} occurrences\n`;
    });
    
    report += `\n## Recent Examples\n\n`;
    const recentIssues = this.getRecentIssues(undefined, 5);
    recentIssues.forEach((example, index) => {
      report += `### Example ${index + 1}\n\n`;
      report += `Time: ${example.timestamp}\n`;
      report += `User: ${example.userMessage}\n`;
      report += `Original: ${example.originalResponse}\n`;
      if (example.fixedResponse) {
        report += `Fixed: ${example.fixedResponse}\n`;
      }
      report += `Issues:\n`;
      example.issues.forEach((issue: any) => {
        report += `- ${issue.reason}: "${issue.phrase}" ${issue.replacement ? `-> "${issue.replacement}"` : ''}\n`;
      });
      report += `\n`;
    });
    
    // Export report to file
    try {
      const reportPath = path.join(process.cwd(), 'data', 'logs', `quality_report_${Date.now()}.md`);
      fs.writeFileSync(reportPath, report, 'utf-8');
      console.log(`[ResponseLogger] Report exported to ${reportPath}`);
    } catch (error) {
      console.error('[ResponseLogger] Error exporting report:', error);
    }
    
    return report;
  }
  
  /**
   * Generate prompt additions to improve future responses
   */
  public generatePromptAdditions(): string {
    const recentIssues = this.getRecentIssues(undefined, 10);
    
    let additions = "# RESPONSE QUALITY GUIDELINES\n\n";
    
    if (recentIssues.length > 0) {
      additions += "## Recent Issues to Avoid\n\n";
      
      // Group issues by reason
      const issuesByReason: Record<string, string[]> = {};
      recentIssues.forEach(example => {
        example.issues.forEach((issue: any) => {
          if (!issuesByReason[issue.reason]) {
            issuesByReason[issue.reason] = [];
          }
          if (!issuesByReason[issue.reason].includes(issue.phrase)) {
            issuesByReason[issue.reason].push(issue.phrase);
          }
        });
      });
      
      // Add issue groups to prompt
      if (issuesByReason.inappropriate_greeting) {
        additions += "### DO NOT use these greetings mid-conversation:\n";
        issuesByReason.inappropriate_greeting.forEach(phrase => {
          additions += `- "${phrase}"\n`;
        });
        additions += "\n";
      }
      
      if (issuesByReason.dialect_inconsistency) {
        additions += "### DO NOT use these non-Omani dialect expressions:\n";
        issuesByReason.dialect_inconsistency.forEach(phrase => {
          additions += `- "${phrase}"\n`;
        });
        additions += "\n";
      }
      
      if (issuesByReason.ai_revealing) {
        additions += "### DO NOT use these AI-revealing phrases:\n";
        issuesByReason.ai_revealing.forEach(phrase => {
          additions += `- "${phrase}"\n`;
        });
        additions += "\n";
      }
    }
    
    // Add general guidelines
    additions += "## General Guidelines\n\n";
    additions += "1. NEVER ask how the user is doing (شحالك/شخبارك) in the middle or end of conversations\n";
    additions += "2. ALWAYS maintain Omani/Khaleeji dialect, NEVER use Egyptian expressions like 'دي/ده/عايز'\n";
    additions += "3. DO NOT add unnecessary greetings when answering follow-up questions\n";
    additions += "4. Focus on directly answering the user's question in a natural, conversational style\n";
    
    return additions;
  }
}

// Export singleton instance
const responseLogger = new ResponseLogger();
export default responseLogger;
