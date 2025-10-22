/**
 * Integration tests for StorageService with AppContext
 * These tests verify that the StorageService works correctly with the application context
 */

import { StorageService, defaultConfig } from '../StorageService';
import { createConfigFromState, safeLoadConfig, safeSaveConfig } from '../../context/StateHelpers';
import { AppConfig, AppState } from '../../utils/types';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(),
  getItem: jest.fn(),
  removeItem: jest.fn(),
}));

describe('StorageService Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Configuration Creation and Validation', () => {
    it('should create valid configuration from app state', () => {
      const appState: AppState = {
        url: 'https://test.com',
        viewCount: 3,
        proxyConfigs: Array(20).fill(null).map(() => ({ type: 'custom', value: 'proxy.example.com' })),
        isLoading: Array(20).fill(false),
        errors: Array(20).fill(''),
        autoReload: {
          enabled: true,
          interval: 5,
          remainingTime: 300,
        },
        displayMode: 'desktop',
        performanceSettings: {
          maxActiveViews: 8,
          memoryThreshold: 256,
          enableLazyLoading: false,
          enableWebViewPooling: false,
        },
        performanceState: {
          memoryUsage: 0,
          activeWebViews: 0,
          loadTimes: [],
          networkRequests: 0,
          renderTime: 0,
          autoReloadEfficiency: 100,
        },
        activeWebViews: new Set([0, 1, 2]),
      };

      const config = createConfigFromState(appState);

      expect(config).toEqual({
        url: 'https://test.com',
        viewCount: 3,
        proxyConfigs: Array(20).fill(null).map(() => ({ type: 'custom', value: 'proxy.example.com' })),
        theme: 'dark',
        autoReload: {
          enabled: true,
          interval: 5,
          remainingTime: 300,
        },
        displayMode: 'desktop',
        performanceSettings: {
          maxActiveViews: 8,
          memoryThreshold: 256,
          enableLazyLoading: false,
          enableWebViewPooling: false,
        },
        lastUpdated: expect.any(Date),
      });
    });

    it('should validate configuration schema correctly', async () => {
      const validConfig: AppConfig = {
        url: 'https://example.com',
        viewCount: 5,
        proxyConfigs: Array(20).fill(null).map(() => ({ type: 'custom', value: '' })),
        theme: 'dark',
        autoReload: {
          enabled: true,
          interval: 3,
          remainingTime: 180,
        },
        displayMode: 'mobile',
        performanceSettings: {
          maxActiveViews: 10,
          memoryThreshold: 512,
          enableLazyLoading: true,
          enableWebViewPooling: true,
        },
        lastUpdated: new Date(),
      };

      // This should not throw an error
      await expect(StorageService.saveConfig(validConfig)).resolves.not.toThrow();
    });

    it('should reject invalid configurations', async () => {
      const invalidConfig = {
        url: 'not-a-url',
        viewCount: 25, // Out of range (max is 20)
        proxyConfigs: [], // Wrong length
        theme: 'invalid',
        autoReload: {
          enabled: true,
          interval: 3,
          remainingTime: 180,
        },
        displayMode: 'mobile',
        performanceSettings: {
          maxActiveViews: 10,
          memoryThreshold: 512,
          enableLazyLoading: true,
          enableWebViewPooling: true,
        },
        lastUpdated: null,
      } as AppConfig;

      await expect(StorageService.saveConfig(invalidConfig)).rejects.toThrow();
    });
  });

  describe('Safe Storage Operations', () => {
    it('should safely load configuration with fallback', async () => {
      const config = await safeLoadConfig();
      
      expect(config).toBeDefined();
      expect(config.url).toBeDefined();
      expect(config.viewCount).toBeGreaterThanOrEqual(1);
      expect(config.viewCount).toBeLessThanOrEqual(20);
      expect(Array.isArray(config.proxyConfigs)).toBe(true);
      expect(config.proxyConfigs).toHaveLength(20);
    });

    it('should safely save configuration', async () => {
      const config: AppConfig = {
        url: 'https://safe-test.com',
        viewCount: 2,
        proxyConfigs: Array(20).fill(null).map(() => ({ type: 'custom', value: '' })),
        theme: 'dark',
        autoReload: {
          enabled: true,
          interval: 3,
          remainingTime: 180,
        },
        displayMode: 'mobile',
        performanceSettings: {
          maxActiveViews: 10,
          memoryThreshold: 512,
          enableLazyLoading: true,
          enableWebViewPooling: true,
        },
        lastUpdated: new Date(),
      };

      const result = await safeSaveConfig(config);
      
      // Should return boolean indicating success/failure
      expect(typeof result).toBe('boolean');
    });
  });

  describe('Data Migration and Schema Evolution', () => {
    it('should handle configuration migration gracefully', async () => {
      // Simulate loading an old configuration format
      const AsyncStorage = require('@react-native-async-storage/async-storage');
      
      // Mock old format configuration
      const oldConfig = {
        url: 'https://old-format.com',
        viewCount: 2,
        // Missing proxyConfigs array
        theme: 'dark',
      };

      AsyncStorage.getItem
        .mockResolvedValueOnce(JSON.stringify(oldConfig))
        .mockResolvedValueOnce('0'); // Old version

      const config = await StorageService.loadConfig();

      // Should have migrated to new format with defaults
      expect(config.proxyConfigs).toHaveLength(20);
      expect(config.url).toBe('https://old-format.com');
      expect(config.viewCount).toBe(2);
    });

    it('should maintain data integrity during migration', async () => {
      const config = await StorageService.loadConfig();

      // Verify all required fields are present
      expect(config).toHaveProperty('url');
      expect(config).toHaveProperty('viewCount');
      expect(config).toHaveProperty('proxyConfigs');
      expect(config).toHaveProperty('theme');
      expect(config).toHaveProperty('lastUpdated');

      // Verify data types and constraints
      expect(typeof config.url).toBe('string');
      expect(typeof config.viewCount).toBe('number');
      expect(Array.isArray(config.proxyConfigs)).toBe(true);
      expect(config.viewCount).toBeGreaterThanOrEqual(1);
      expect(config.viewCount).toBeLessThanOrEqual(20);
      expect(config.proxyConfigs).toHaveLength(20);
    });
  });

  describe('Error Handling and Recovery', () => {
    it('should handle storage errors gracefully', async () => {
      const AsyncStorage = require('@react-native-async-storage/async-storage');
      AsyncStorage.getItem.mockRejectedValue(new Error('Storage unavailable'));

      // Should not throw, should return default config
      const config = await StorageService.loadConfig();
      expect(config).toEqual(defaultConfig);
    });

    it('should handle corrupted data gracefully', async () => {
      const AsyncStorage = require('@react-native-async-storage/async-storage');
      AsyncStorage.getItem
        .mockResolvedValueOnce('invalid-json-data')
        .mockResolvedValueOnce('1');

      // Should not throw, should return default config
      const config = await StorageService.loadConfig();
      expect(config).toEqual(defaultConfig);
    });

    it('should provide meaningful error messages', async () => {
      const invalidConfig = {
        url: '',
        viewCount: 0,
        proxyConfigs: null,
        theme: '',
        lastUpdated: null,
      } as any;

      try {
        await StorageService.saveConfig(invalidConfig);
        fail('Should have thrown an error');
      } catch (error) {
        expect((error as Error).message).toContain('Invalid configuration');
      }
    });
  });
});