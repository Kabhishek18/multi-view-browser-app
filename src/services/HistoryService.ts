import AsyncStorage from '@react-native-async-storage/async-storage';
import { ValidationService } from './ValidationService';
import {
  HistoryEntry,
  HistoryStats,
  HistoryFilterOptions,
  HistoryServiceConfig,
  historyEntrySchema,
  defaultHistoryConfig,
  HISTORY_STORAGE_KEYS,
  CURRENT_HISTORY_VERSION,
} from '../utils/historyTypes';
import { ProxyConfig, AutoReloadConfig } from '../utils/types';

// History validation result interface
interface HistoryValidationResult {
  isValid: boolean;
  errors: string[];
}

/**
 * HistoryService class for managing browsing history storage and retrieval
 * Handles history entries with validation, search, statistics, and persistence
 */
export class HistoryService {
  private history: HistoryEntry[] = [];
  private config: HistoryServiceConfig;
  private listeners: Array<(history: HistoryEntry[]) => void> = [];

  constructor(config: Partial<HistoryServiceConfig> = {}) {
    this.config = { ...defaultHistoryConfig, ...config };
  }

  /**
   * Initialize the history service by loading existing data
   */
  async initialize(): Promise<void> {
    try {
      await this.loadHistory();
      await this.performMaintenance();
      console.log('HistoryService initialized successfully');
    } catch (error) {
      console.error('Failed to initialize HistoryService:', error);
      // Continue with empty history on initialization failure
      this.history = [];
    }
  }

  /**
   * Add a new history entry
   * @param entry - History entry data to add
   * @returns Promise that resolves to the created history entry
   */
  async addHistoryEntry(entry: Omit<HistoryEntry, 'id' | 'timestamp'>): Promise<HistoryEntry> {
    try {
      const historyEntry: HistoryEntry = {
        id: this.generateId(),
        timestamp: Date.now(),
        ...entry,
      };

      // Validate the entry before adding
      const validation = this.validateHistoryEntry(historyEntry);
      if (!validation.isValid) {
        throw new Error(`Invalid history entry: ${validation.errors.join(', ')}`);
      }

      // Add to the beginning of the array (most recent first)
      this.history.unshift(historyEntry);

      // Enforce size limits
      if (this.history.length > this.config.maxEntries) {
        this.history = this.history.slice(0, this.config.maxEntries);
      }

      // Save to storage
      await this.saveHistory();

      // Notify listeners
      this.notifyListeners();

      console.log('History entry added:', historyEntry.url);
      return historyEntry;
    } catch (error) {
      console.error('Failed to add history entry:', error);
      throw error;
    }
  }

  /**
   * Get all history entries
   * @returns Array of history entries
   */
  getHistory(): HistoryEntry[] {
    return [...this.history];
  }

  /**
   * Search and filter history entries
   * @param query - Search query string
   * @param filters - Filter options
   * @returns Filtered and sorted history entries
   */
  searchHistory(query: string = '', filters: Partial<HistoryFilterOptions> = {}): HistoryEntry[] {
    let filtered = [...this.history];

    // Apply text search
    if (query.trim()) {
      const searchTerm = query.toLowerCase().trim();
      filtered = filtered.filter(entry => 
        entry.url.toLowerCase().includes(searchTerm) ||
        entry.metadata?.title?.toLowerCase().includes(searchTerm) ||
        entry.metadata?.description?.toLowerCase().includes(searchTerm)
      );
    }

    // Apply date range filter
    if (filters.dateRange && filters.dateRange !== 'all') {
      const cutoff = this.getDateRangeCutoff(filters.dateRange);
      filtered = filtered.filter(entry => entry.timestamp >= cutoff);
    }

    // Apply success filter
    if (filters.successOnly) {
      filtered = filtered.filter(entry => entry.sessionData.success);
    }

    // Apply sorting
    const sortBy = filters.sortBy || 'timestamp';
    const sortOrder = filters.sortOrder || 'desc';
    
    filtered.sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'url':
          comparison = a.url.localeCompare(b.url);
          break;
        case 'duration':
          comparison = a.sessionData.duration - b.sessionData.duration;
          break;
        case 'loadTime':
          comparison = a.sessionData.loadTime - b.sessionData.loadTime;
          break;
        case 'timestamp':
        default:
          comparison = a.timestamp - b.timestamp;
          break;
      }
      
      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return filtered;
  }

  /**
   * Get history statistics
   * @returns History statistics object
   */
  getHistoryStats(): HistoryStats {
    const stats: HistoryStats = {
      totalEntries: this.history.length,
      successRate: this.calculateSuccessRate(),
      averageLoadTime: this.calculateAverageLoadTime(),
      mostVisitedUrls: this.getMostVisitedUrls(),
      usageByDay: this.getUsageByDay(),
    };

    return stats;
  }

  /**
   * Get performance metrics for history entries
   * @returns Performance breakdown statistics
   */
  getPerformanceMetrics(): {
    fastLoads: number;
    slowLoads: number;
    failedLoads: number;
    avgErrorCount: number;
  } {
    if (this.history.length === 0) {
      return { fastLoads: 0, slowLoads: 0, failedLoads: 0, avgErrorCount: 0 };
    }

    const fastLoads = this.history.filter(entry => entry.sessionData.loadTime < 2000).length;
    const slowLoads = this.history.filter(entry => entry.sessionData.loadTime >= 5000).length;
    const failedLoads = this.history.filter(entry => !entry.sessionData.success).length;
    const avgErrorCount = this.history.reduce((sum, entry) => sum + entry.sessionData.errorCount, 0) / this.history.length;

    return {
      fastLoads,
      slowLoads,
      failedLoads,
      avgErrorCount,
    };
  }

  /**
   * Get usage trends and insights
   * @returns Trend analysis data
   */
  getUsageTrends(): {
    dailyAverage: number;
    weeklyGrowth: number;
    peakDay: { date: string; count: number } | null;
  } {
    const usageByDay = this.getUsageByDay();
    const dayEntries = Object.entries(usageByDay).sort(([a], [b]) => a.localeCompare(b));
    
    if (dayEntries.length === 0) {
      return { dailyAverage: 0, weeklyGrowth: 0, peakDay: null };
    }

    // Calculate daily average
    const totalVisits = dayEntries.reduce((sum, [, count]) => sum + count, 0);
    const dailyAverage = totalVisits / dayEntries.length;

    // Find peak day
    const peakDay = dayEntries.reduce((peak, [date, count]) => 
      count > peak.count ? { date, count } : peak, 
      { date: dayEntries[0][0], count: dayEntries[0][1] }
    );

    // Calculate weekly growth (comparing first half vs second half of period)
    let weeklyGrowth = 0;
    if (dayEntries.length >= 7) {
      const midPoint = Math.floor(dayEntries.length / 2);
      const firstHalf = dayEntries.slice(0, midPoint);
      const secondHalf = dayEntries.slice(midPoint);
      
      const firstHalfAvg = firstHalf.reduce((sum, [, count]) => sum + count, 0) / firstHalf.length;
      const secondHalfAvg = secondHalf.reduce((sum, [, count]) => sum + count, 0) / secondHalf.length;
      
      weeklyGrowth = firstHalfAvg > 0 ? ((secondHalfAvg - firstHalfAvg) / firstHalfAvg) * 100 : 0;
    }

    return {
      dailyAverage,
      weeklyGrowth,
      peakDay,
    };
  }

  /**
   * Get detailed most visited URLs with additional metrics
   * @param limit - Maximum number of URLs to return
   * @returns Array of URLs with detailed metrics
   */
  getDetailedMostVisitedUrls(limit: number = 10): Array<{
    url: string;
    count: number;
    lastVisited: number;
    successRate: number;
    avgLoadTime: number;
  }> {
    const urlMetrics = new Map<string, {
      count: number;
      successCount: number;
      totalLoadTime: number;
      lastVisited: number;
    }>();
    
    this.history.forEach(entry => {
      const existing = urlMetrics.get(entry.url);
      if (existing) {
        existing.count++;
        if (entry.sessionData.success) existing.successCount++;
        existing.totalLoadTime += entry.sessionData.loadTime;
        existing.lastVisited = Math.max(existing.lastVisited, entry.timestamp);
      } else {
        urlMetrics.set(entry.url, {
          count: 1,
          successCount: entry.sessionData.success ? 1 : 0,
          totalLoadTime: entry.sessionData.loadTime,
          lastVisited: entry.timestamp,
        });
      }
    });
    
    return Array.from(urlMetrics.entries())
      .map(([url, metrics]) => ({
        url,
        count: metrics.count,
        lastVisited: metrics.lastVisited,
        successRate: (metrics.successCount / metrics.count) * 100,
        avgLoadTime: metrics.totalLoadTime / metrics.count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);
  }

  /**
   * Get a specific history entry by ID
   * @param id - History entry ID
   * @returns History entry or undefined if not found
   */
  getHistoryEntry(id: string): HistoryEntry | undefined {
    return this.history.find(entry => entry.id === id);
  }

  /**
   * Delete a specific history entry
   * @param id - History entry ID to delete
   * @returns Promise that resolves when deletion is complete
   */
  async deleteHistoryEntry(id: string): Promise<void> {
    try {
      const initialLength = this.history.length;
      this.history = this.history.filter(entry => entry.id !== id);
      
      if (this.history.length < initialLength) {
        await this.saveHistory();
        this.notifyListeners();
        console.log('History entry deleted:', id);
      } else {
        console.warn('History entry not found for deletion:', id);
      }
    } catch (error) {
      console.error('Failed to delete history entry:', error);
      throw error;
    }
  }

  /**
   * Clear history entries based on options
   * @param options - Clear options
   * @returns Promise that resolves when clearing is complete
   */
  async clearHistory(options: {
    all?: boolean;
    before?: number;
    ids?: string[];
    olderThanDays?: number;
  } = {}): Promise<void> {
    try {
      const initialLength = this.history.length;

      if (options.all) {
        this.history = [];
      } else if (options.before) {
        this.history = this.history.filter(entry => entry.timestamp >= options.before!);
      } else if (options.ids) {
        this.history = this.history.filter(entry => !options.ids!.includes(entry.id));
      } else if (options.olderThanDays) {
        const cutoff = Date.now() - (options.olderThanDays * 24 * 60 * 60 * 1000);
        this.history = this.history.filter(entry => entry.timestamp >= cutoff);
      }

      if (this.history.length !== initialLength) {
        await this.saveHistory();
        this.notifyListeners();
        console.log(`Cleared ${initialLength - this.history.length} history entries`);
      }
    } catch (error) {
      console.error('Failed to clear history:', error);
      throw error;
    }
  }

  /**
   * Get the count of history entries
   * @returns Number of history entries
   */
  getHistoryCount(): number {
    return this.history.length;
  }

  /**
   * Check if a URL exists in history
   * @param url - URL to check
   * @returns True if URL exists in history
   */
  hasUrl(url: string): boolean {
    return this.history.some(entry => entry.url === url);
  }

  /**
   * Get recent URLs for suggestions
   * @param limit - Maximum number of URLs to return
   * @returns Array of recent URLs
   */
  getRecentUrls(limit: number = 10): string[] {
    const recentEntries = this.history
      .filter(entry => entry.sessionData.success)
      .slice(0, limit);
    
    // Remove duplicates while preserving order
    const uniqueUrls: string[] = [];
    const seen = new Set<string>();
    
    for (const entry of recentEntries) {
      if (!seen.has(entry.url)) {
        uniqueUrls.push(entry.url);
        seen.add(entry.url);
      }
    }
    
    return uniqueUrls;
  }

  /**
   * Add a listener for history changes
   * @param listener - Function to call when history changes
   * @returns Function to remove the listener
   */
  addListener(listener: (history: HistoryEntry[]) => void): () => void {
    this.listeners.push(listener);
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  /**
   * Update service configuration
   * @param config - New configuration options
   */
  updateConfig(config: Partial<HistoryServiceConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Export history data for backup or analysis
   * @returns Promise that resolves to history data as JSON string
   */
  async exportHistory(): Promise<string> {
    try {
      const exportData = {
        version: CURRENT_HISTORY_VERSION,
        timestamp: Date.now(),
        config: this.config,
        history: this.history,
        stats: this.getHistoryStats(),
      };
      
      return JSON.stringify(exportData, null, 2);
    } catch (error) {
      console.error('Failed to export history:', error);
      throw error;
    }
  }

  /**
   * Import history data from backup
   * @param data - JSON string containing history data
   * @param merge - Whether to merge with existing history or replace
   * @returns Promise that resolves when import is complete
   */
  async importHistory(data: string, merge: boolean = false): Promise<void> {
    try {
      const importData = JSON.parse(data);
      
      // Validate import data structure
      if (!importData.history || !Array.isArray(importData.history)) {
        throw new Error('Invalid import data: missing or invalid history array');
      }

      // Validate each history entry
      for (const entry of importData.history) {
        const validation = this.validateHistoryEntry(entry);
        if (!validation.isValid) {
          console.warn('Skipping invalid history entry during import:', validation.errors);
          continue;
        }
      }

      if (merge) {
        // Merge with existing history, avoiding duplicates
        const existingIds = new Set(this.history.map(entry => entry.id));
        const newEntries = importData.history.filter((entry: HistoryEntry) => 
          !existingIds.has(entry.id)
        );
        
        this.history = [...this.history, ...newEntries];
        
        // Sort by timestamp (most recent first)
        this.history.sort((a, b) => b.timestamp - a.timestamp);
      } else {
        // Replace existing history
        this.history = importData.history;
      }

      // Enforce size limits
      if (this.history.length > this.config.maxEntries) {
        this.history = this.history.slice(0, this.config.maxEntries);
      }

      await this.saveHistory();
      this.notifyListeners();
      
      console.log(`Imported ${importData.history.length} history entries`);
    } catch (error) {
      console.error('Failed to import history:', error);
      throw error;
    }
  }

  // Private methods

  /**
   * Generate a unique ID for history entries
   * @returns Unique ID string
   */
  private generateId(): string {
    return `history_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Validate a history entry against the schema
   * @param entry - History entry to validate
   * @returns Validation result
   */
  private validateHistoryEntry(entry: any): HistoryValidationResult {
    const errors: string[] = [];

    // Basic structure validation
    if (!entry || typeof entry !== 'object') {
      return { isValid: false, errors: ['History entry must be an object'] };
    }

    // Validate required fields
    if (!entry.id || typeof entry.id !== 'string') {
      errors.push('ID must be a non-empty string');
    }

    if (!entry.url || typeof entry.url !== 'string') {
      errors.push('URL must be a non-empty string');
    } else {
      const urlValidation = ValidationService.validateURL(entry.url);
      if (!urlValidation.isValid) {
        errors.push(`Invalid URL: ${urlValidation.error}`);
      }
    }

    if (typeof entry.timestamp !== 'number' || entry.timestamp <= 0) {
      errors.push('Timestamp must be a positive number');
    }

    if (typeof entry.viewCount !== 'number' || entry.viewCount < 1 || entry.viewCount > 20) {
      errors.push('View count must be a number between 1 and 20');
    }

    // Validate proxy configurations
    if (!Array.isArray(entry.proxyConfigs)) {
      errors.push('Proxy configurations must be an array');
    } else {
      entry.proxyConfigs.forEach((proxy: any, index: number) => {
        if (!proxy || typeof proxy !== 'object') {
          errors.push(`Proxy configuration at index ${index} must be an object`);
        } else {
          if (!['preset', 'custom'].includes(proxy.type)) {
            errors.push(`Proxy configuration at index ${index} must have type 'preset' or 'custom'`);
          }
          if (typeof proxy.value !== 'string') {
            errors.push(`Proxy configuration at index ${index} must have a string value`);
          }
        }
      });
    }

    // Validate display mode
    if (!['mobile', 'desktop'].includes(entry.displayMode)) {
      errors.push('Display mode must be either "mobile" or "desktop"');
    }

    // Validate auto-reload configuration
    if (!entry.autoReloadConfig || typeof entry.autoReloadConfig !== 'object') {
      errors.push('Auto-reload configuration must be an object');
    } else {
      if (typeof entry.autoReloadConfig.enabled !== 'boolean') {
        errors.push('Auto-reload enabled must be a boolean');
      }
      if (typeof entry.autoReloadConfig.interval !== 'number' || 
          entry.autoReloadConfig.interval < 1 || 
          entry.autoReloadConfig.interval > 10) {
        errors.push('Auto-reload interval must be a number between 1 and 10');
      }
    }

    // Validate session data
    if (!entry.sessionData || typeof entry.sessionData !== 'object') {
      errors.push('Session data must be an object');
    } else {
      if (typeof entry.sessionData.loadTime !== 'number' || entry.sessionData.loadTime < 0) {
        errors.push('Load time must be a non-negative number');
      }
      if (typeof entry.sessionData.success !== 'boolean') {
        errors.push('Success must be a boolean');
      }
      if (typeof entry.sessionData.errorCount !== 'number' || entry.sessionData.errorCount < 0) {
        errors.push('Error count must be a non-negative number');
      }
      if (typeof entry.sessionData.duration !== 'number' || entry.sessionData.duration < 0) {
        errors.push('Duration must be a non-negative number');
      }
    }

    // Validate metadata (optional)
    if (entry.metadata && typeof entry.metadata !== 'object') {
      errors.push('Metadata must be an object');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Save history to AsyncStorage
   * @returns Promise that resolves when save is complete
   */
  private async saveHistory(): Promise<void> {
    try {
      const historyData = {
        version: CURRENT_HISTORY_VERSION,
        timestamp: Date.now(),
        config: this.config,
        history: this.history,
      };

      await AsyncStorage.setItem(
        HISTORY_STORAGE_KEYS.HISTORY_ENTRIES,
        JSON.stringify(historyData)
      );
    } catch (error) {
      console.error('Failed to save history to storage:', error);
      throw error;
    }
  }

  /**
   * Load history from AsyncStorage
   * @returns Promise that resolves when load is complete
   */
  private async loadHistory(): Promise<void> {
    try {
      const historyString = await AsyncStorage.getItem(HISTORY_STORAGE_KEYS.HISTORY_ENTRIES);
      
      if (!historyString) {
        console.log('No stored history found, starting with empty history');
        this.history = [];
        return;
      }

      const historyData = JSON.parse(historyString);
      
      // Validate loaded data
      if (!historyData.history || !Array.isArray(historyData.history)) {
        console.warn('Invalid history data structure, starting with empty history');
        this.history = [];
        return;
      }

      // Filter out invalid entries
      const validEntries: HistoryEntry[] = [];
      for (const entry of historyData.history) {
        const validation = this.validateHistoryEntry(entry);
        if (validation.isValid) {
          validEntries.push(entry);
        } else {
          console.warn('Skipping invalid history entry:', validation.errors);
        }
      }

      this.history = validEntries;
      
      // Update config if provided
      if (historyData.config) {
        this.config = { ...this.config, ...historyData.config };
      }

      console.log(`Loaded ${this.history.length} history entries`);
    } catch (error) {
      console.error('Failed to load history from storage:', error);
      this.history = [];
    }
  }

  /**
   * Perform maintenance tasks like cleanup and optimization
   * @returns Promise that resolves when maintenance is complete
   */
  private async performMaintenance(): Promise<void> {
    try {
      if (!this.config.autoCleanupEnabled) {
        return;
      }

      const initialCount = this.history.length;
      
      // Remove entries older than retention period
      if (this.config.retentionDays > 0) {
        const cutoff = Date.now() - (this.config.retentionDays * 24 * 60 * 60 * 1000);
        this.history = this.history.filter(entry => entry.timestamp >= cutoff);
      }

      // Enforce size limits
      if (this.history.length > this.config.maxEntries) {
        this.history = this.history.slice(0, this.config.maxEntries);
      }

      const cleanedCount = initialCount - this.history.length;
      if (cleanedCount > 0) {
        await this.saveHistory();
        console.log(`History maintenance: cleaned up ${cleanedCount} entries`);
      }
    } catch (error) {
      console.error('History maintenance failed:', error);
    }
  }

  /**
   * Notify all listeners of history changes
   */
  private notifyListeners(): void {
    this.listeners.forEach(listener => {
      try {
        listener([...this.history]);
      } catch (error) {
        console.error('Error in history listener:', error);
      }
    });
  }

  /**
   * Get date range cutoff timestamp
   * @param range - Date range option
   * @returns Cutoff timestamp
   */
  private getDateRangeCutoff(range: string): number {
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;
    
    switch (range) {
      case 'today':
        return now - day;
      case 'week':
        return now - (7 * day);
      case 'month':
        return now - (30 * day);
      default:
        return 0;
    }
  }

  /**
   * Calculate success rate from history
   * @returns Success rate as a percentage (0-1)
   */
  private calculateSuccessRate(): number {
    if (this.history.length === 0) return 1;
    
    const successCount = this.history.filter(entry => entry.sessionData.success).length;
    return successCount / this.history.length;
  }

  /**
   * Calculate average load time from history
   * @returns Average load time in milliseconds
   */
  private calculateAverageLoadTime(): number {
    if (this.history.length === 0) return 0;
    
    const totalLoadTime = this.history.reduce((sum, entry) => sum + entry.sessionData.loadTime, 0);
    return totalLoadTime / this.history.length;
  }

  /**
   * Get most visited URLs from history
   * @returns Array of most visited URLs with counts
   */
  private getMostVisitedUrls(): Array<{ url: string; count: number; lastVisited: number }> {
    const urlCounts = new Map<string, { count: number; lastVisited: number }>();
    
    for (const entry of this.history) {
      const existing = urlCounts.get(entry.url);
      if (existing) {
        existing.count++;
        existing.lastVisited = Math.max(existing.lastVisited, entry.timestamp);
      } else {
        urlCounts.set(entry.url, { count: 1, lastVisited: entry.timestamp });
      }
    }
    
    return Array.from(urlCounts.entries())
      .map(([url, data]) => ({ url, ...data }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }

  /**
   * Get usage statistics by day
   * @returns Object with date strings as keys and counts as values
   */
  private getUsageByDay(): Record<string, number> {
    const usageByDay: Record<string, number> = {};
    
    for (const entry of this.history) {
      const date = new Date(entry.timestamp).toISOString().split('T')[0];
      usageByDay[date] = (usageByDay[date] || 0) + 1;
    }
    
    return usageByDay;
  }
}

// Create and export a singleton instance
export const historyService = new HistoryService();