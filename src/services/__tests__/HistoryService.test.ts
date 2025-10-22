import AsyncStorage from '@react-native-async-storage/async-storage';
import { HistoryService } from '../HistoryService';
import { HistoryEntry } from '../../utils/historyTypes';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

describe('HistoryService', () => {
  let historyService: HistoryService;
  const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;

  beforeEach(() => {
    jest.clearAllMocks();
    historyService = new HistoryService();
  });

  describe('addHistoryEntry', () => {
    it('should add a valid history entry', async () => {
      const entryData = {
        url: 'https://example.com',
        viewCount: 2,
        proxyConfigs: [
          { type: 'custom' as const, value: '' },
          { type: 'custom' as const, value: '' }
        ],
        displayMode: 'mobile' as const,
        autoReloadConfig: {
          enabled: true,
          interval: 3,
        },
        sessionData: {
          loadTime: 1500,
          success: true,
          errorCount: 0,
          duration: 5000,
        },
        metadata: {
          title: 'Example Site',
        },
      };

      mockAsyncStorage.setItem.mockResolvedValue();

      const result = await historyService.addHistoryEntry(entryData);

      expect(result).toMatchObject({
        url: 'https://example.com',
        viewCount: 2,
        displayMode: 'mobile',
      });
      expect(result.id).toBeDefined();
      expect(result.timestamp).toBeDefined();
      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
    });

    it('should reject invalid history entry', async () => {
      const invalidEntry = {
        url: 'invalid-url',
        viewCount: 25, // Invalid - exceeds max
        proxyConfigs: [],
        displayMode: 'invalid' as any,
        autoReloadConfig: {
          enabled: true,
          interval: 15, // Invalid - exceeds max
        },
        sessionData: {
          loadTime: -100, // Invalid - negative
          success: true,
          errorCount: 0,
          duration: 5000,
        },
        metadata: {},
      };

      await expect(historyService.addHistoryEntry(invalidEntry)).rejects.toThrow('Invalid history entry');
    });
  });

  describe('searchHistory', () => {
    beforeEach(async () => {
      // Add some test entries
      const entries = [
        {
          url: 'https://google.com',
          viewCount: 1,
          proxyConfigs: [{ type: 'custom' as const, value: '' }],
          displayMode: 'mobile' as const,
          autoReloadConfig: { enabled: true, interval: 3 },
          sessionData: { loadTime: 1000, success: true, errorCount: 0, duration: 3000 },
          metadata: { title: 'Google' },
        },
        {
          url: 'https://github.com',
          viewCount: 2,
          proxyConfigs: [{ type: 'custom' as const, value: '' }, { type: 'custom' as const, value: '' }],
          displayMode: 'desktop' as const,
          autoReloadConfig: { enabled: false, interval: 5 },
          sessionData: { loadTime: 2000, success: false, errorCount: 1, duration: 1000 },
          metadata: { title: 'GitHub' },
        },
      ];

      mockAsyncStorage.setItem.mockResolvedValue();
      
      for (const entry of entries) {
        await historyService.addHistoryEntry(entry);
      }
    });

    it('should search by URL', () => {
      const results = historyService.searchHistory('google');
      expect(results).toHaveLength(1);
      expect(results[0].url).toBe('https://google.com');
    });

    it('should search by title', () => {
      const results = historyService.searchHistory('GitHub');
      expect(results).toHaveLength(1);
      expect(results[0].url).toBe('https://github.com');
    });

    it('should filter by success only', () => {
      const results = historyService.searchHistory('', { successOnly: true });
      expect(results).toHaveLength(1);
      expect(results[0].url).toBe('https://google.com');
    });

    it('should sort by URL', () => {
      const results = historyService.searchHistory('', { sortBy: 'url', sortOrder: 'asc' });
      expect(results[0].url).toBe('https://github.com');
      expect(results[1].url).toBe('https://google.com');
    });
  });

  describe('getHistoryStats', () => {
    beforeEach(async () => {
      const entries = [
        {
          url: 'https://google.com',
          viewCount: 1,
          proxyConfigs: [{ type: 'custom' as const, value: '' }],
          displayMode: 'mobile' as const,
          autoReloadConfig: { enabled: true, interval: 3 },
          sessionData: { loadTime: 1000, success: true, errorCount: 0, duration: 3000 },
          metadata: { title: 'Google' },
        },
        {
          url: 'https://google.com',
          viewCount: 1,
          proxyConfigs: [{ type: 'custom' as const, value: '' }],
          displayMode: 'mobile' as const,
          autoReloadConfig: { enabled: true, interval: 3 },
          sessionData: { loadTime: 1500, success: true, errorCount: 0, duration: 2000 },
          metadata: { title: 'Google' },
        },
        {
          url: 'https://github.com',
          viewCount: 2,
          proxyConfigs: [{ type: 'custom' as const, value: '' }, { type: 'custom' as const, value: '' }],
          displayMode: 'desktop' as const,
          autoReloadConfig: { enabled: false, interval: 5 },
          sessionData: { loadTime: 2000, success: false, errorCount: 1, duration: 1000 },
          metadata: { title: 'GitHub' },
        },
      ];

      mockAsyncStorage.setItem.mockResolvedValue();
      
      for (const entry of entries) {
        await historyService.addHistoryEntry(entry);
      }
    });

    it('should calculate correct statistics', () => {
      const stats = historyService.getHistoryStats();
      
      expect(stats.totalEntries).toBe(3);
      expect(stats.successRate).toBeCloseTo(2/3); // 2 successful out of 3
      expect(stats.averageLoadTime).toBeCloseTo(1500); // (1000 + 1500 + 2000) / 3
      expect(stats.mostVisitedUrls).toHaveLength(2);
      expect(stats.mostVisitedUrls[0].url).toBe('https://google.com');
      expect(stats.mostVisitedUrls[0].count).toBe(2);
    });
  });

  describe('clearHistory', () => {
    beforeEach(async () => {
      const entry = {
        url: 'https://example.com',
        viewCount: 1,
        proxyConfigs: [{ type: 'custom' as const, value: '' }],
        displayMode: 'mobile' as const,
        autoReloadConfig: { enabled: true, interval: 3 },
        sessionData: { loadTime: 1000, success: true, errorCount: 0, duration: 3000 },
        metadata: {},
      };

      mockAsyncStorage.setItem.mockResolvedValue();
      await historyService.addHistoryEntry(entry);
    });

    it('should clear all history', async () => {
      expect(historyService.getHistoryCount()).toBe(1);
      
      await historyService.clearHistory({ all: true });
      
      expect(historyService.getHistoryCount()).toBe(0);
      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
    });

    it('should clear history older than specified days', async () => {
      // Add an old entry by manipulating the timestamp
      const oldEntry = {
        url: 'https://old.com',
        viewCount: 1,
        proxyConfigs: [{ type: 'custom' as const, value: '' }],
        displayMode: 'mobile' as const,
        autoReloadConfig: { enabled: true, interval: 3 },
        sessionData: { loadTime: 1000, success: true, errorCount: 0, duration: 3000 },
        metadata: {},
      };
      
      const addedEntry = await historyService.addHistoryEntry(oldEntry);
      
      // Manually set old timestamp
      const history = historyService.getHistory();
      const oldEntryInHistory = history.find(e => e.url === 'https://old.com');
      if (oldEntryInHistory) {
        (oldEntryInHistory as any).timestamp = Date.now() - (31 * 24 * 60 * 60 * 1000); // 31 days ago
      }

      expect(historyService.getHistoryCount()).toBe(2);
      
      await historyService.clearHistory({ olderThanDays: 30 });
      
      expect(historyService.getHistoryCount()).toBe(1);
      expect(historyService.getHistory()[0].url).toBe('https://example.com');
    });
  });

  describe('getRecentUrls', () => {
    beforeEach(async () => {
      const entries = [
        {
          url: 'https://recent1.com',
          viewCount: 1,
          proxyConfigs: [{ type: 'custom' as const, value: '' }],
          displayMode: 'mobile' as const,
          autoReloadConfig: { enabled: true, interval: 3 },
          sessionData: { loadTime: 1000, success: true, errorCount: 0, duration: 3000 },
          metadata: {},
        },
        {
          url: 'https://recent2.com',
          viewCount: 1,
          proxyConfigs: [{ type: 'custom' as const, value: '' }],
          displayMode: 'mobile' as const,
          autoReloadConfig: { enabled: true, interval: 3 },
          sessionData: { loadTime: 1000, success: true, errorCount: 0, duration: 3000 },
          metadata: {},
        },
        {
          url: 'https://failed.com',
          viewCount: 1,
          proxyConfigs: [{ type: 'custom' as const, value: '' }],
          displayMode: 'mobile' as const,
          autoReloadConfig: { enabled: true, interval: 3 },
          sessionData: { loadTime: 1000, success: false, errorCount: 1, duration: 1000 },
          metadata: {},
        },
      ];

      mockAsyncStorage.setItem.mockResolvedValue();
      
      for (const entry of entries) {
        await historyService.addHistoryEntry(entry);
      }
    });

    it('should return only successful URLs', () => {
      const recentUrls = historyService.getRecentUrls(5);
      expect(recentUrls).toHaveLength(2);
      expect(recentUrls).toContain('https://recent1.com');
      expect(recentUrls).toContain('https://recent2.com');
      expect(recentUrls).not.toContain('https://failed.com');
    });

    it('should limit results', () => {
      const recentUrls = historyService.getRecentUrls(1);
      expect(recentUrls).toHaveLength(1);
    });

    it('should remove duplicates while preserving order', async () => {
      // Add duplicate URL
      await historyService.addHistoryEntry({
        url: 'https://recent1.com',
        viewCount: 1,
        proxyConfigs: [{ type: 'custom' as const, value: '' }],
        displayMode: 'mobile' as const,
        autoReloadConfig: { enabled: true, interval: 3 },
        sessionData: { loadTime: 1000, success: true, errorCount: 0, duration: 3000 },
        metadata: {},
      });

      const recentUrls = historyService.getRecentUrls(5);
      expect(recentUrls).toHaveLength(2); // Still only 2 unique URLs
      expect(recentUrls[0]).toBe('https://recent1.com'); // Most recent first
    });
  });
});