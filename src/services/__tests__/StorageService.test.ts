import AsyncStorage from '@react-native-async-storage/async-storage';
import { StorageService, STORAGE_KEYS, defaultConfig } from '../StorageService';
import { AppConfig } from '../../utils/types';
import { PROXY_PRESETS } from '../../utils/constants';

// Mock AsyncStorage
const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;

describe('StorageService', () => {
  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
  });

  describe('saveConfig', () => {
    it('should save valid configuration successfully', async () => {
      const config: AppConfig = {
        url: 'https://example.com',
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

      mockAsyncStorage.setItem.mockResolvedValue();

      await StorageService.saveConfig(config);

      expect(mockAsyncStorage.setItem).toHaveBeenCalledTimes(2);
      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
        STORAGE_KEYS.APP_CONFIG,
        expect.stringContaining('"url":"https://example.com"')
      );
      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
        STORAGE_KEYS.CONFIG_VERSION,
        '2'
      );
    });

    it('should reject invalid configuration', async () => {
      const invalidConfig = {
        url: 'invalid-url',
        viewCount: 25, // Out of range (max is 20)
        proxyConfigs: [], // Wrong length
        theme: 'invalid-theme',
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

      await expect(StorageService.saveConfig(invalidConfig)).rejects.toThrow(
        'Invalid configuration'
      );

      expect(mockAsyncStorage.setItem).not.toHaveBeenCalled();
    });

    it('should handle AsyncStorage errors', async () => {
      const config: AppConfig = {
        url: 'https://example.com',
        viewCount: 1,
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

      mockAsyncStorage.setItem.mockRejectedValue(new Error('Storage full'));

      await expect(StorageService.saveConfig(config)).rejects.toThrow(
        'Storage save failed'
      );
    });
  });

  describe('loadConfig', () => {
    it('should load valid configuration successfully', async () => {
      const savedConfig: AppConfig = {
        url: 'https://test.com',
        viewCount: 3,
        proxyConfigs: Array(20).fill(null).map(() => ({ type: 'custom', value: 'http://proxy.example.com:8080' })),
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
          enableWebViewPooling: true,
        },
        lastUpdated: new Date(),
      };

      mockAsyncStorage.getItem
        .mockResolvedValueOnce(JSON.stringify(savedConfig))
        .mockResolvedValueOnce('2');

      const result = await StorageService.loadConfig();

      expect(result).toEqual(expect.objectContaining({
        url: 'https://test.com',
        viewCount: 3,
        theme: 'dark',
        displayMode: 'desktop',
      }));
      expect(mockAsyncStorage.getItem).toHaveBeenCalledWith(STORAGE_KEYS.APP_CONFIG);
      expect(mockAsyncStorage.getItem).toHaveBeenCalledWith(STORAGE_KEYS.CONFIG_VERSION);
    });

    it('should return default config when no stored config exists', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);

      const result = await StorageService.loadConfig();

      expect(result).toEqual(defaultConfig);
    });

    it('should return default config when stored config is invalid', async () => {
      const invalidConfig = {
        url: 'invalid-url',
        viewCount: 'not-a-number',
        proxyConfigs: 'not-an-array',
      };

      mockAsyncStorage.getItem
        .mockResolvedValueOnce(JSON.stringify(invalidConfig))
        .mockResolvedValueOnce('2');

      const result = await StorageService.loadConfig();

      expect(result).toEqual(defaultConfig);
    });

    it('should handle AsyncStorage errors gracefully', async () => {
      mockAsyncStorage.getItem.mockRejectedValue(new Error('Storage error'));

      const result = await StorageService.loadConfig();

      expect(result).toEqual(defaultConfig);
    });

    it('should handle JSON parsing errors', async () => {
      mockAsyncStorage.getItem
        .mockResolvedValueOnce('invalid-json')
        .mockResolvedValueOnce('2');

      const result = await StorageService.loadConfig();

      expect(result).toEqual(defaultConfig);
    });
  });

  describe('clearConfig', () => {
    it('should clear configuration successfully', async () => {
      mockAsyncStorage.removeItem.mockResolvedValue();

      await StorageService.clearConfig();

      expect(mockAsyncStorage.removeItem).toHaveBeenCalledTimes(2);
      expect(mockAsyncStorage.removeItem).toHaveBeenCalledWith(STORAGE_KEYS.APP_CONFIG);
      expect(mockAsyncStorage.removeItem).toHaveBeenCalledWith(STORAGE_KEYS.CONFIG_VERSION);
    });

    it('should handle AsyncStorage errors', async () => {
      mockAsyncStorage.removeItem.mockRejectedValue(new Error('Storage error'));

      await expect(StorageService.clearConfig()).rejects.toThrow(
        'Storage clear failed'
      );
    });
  });

  describe('hasConfig', () => {
    it('should return true when config exists', async () => {
      mockAsyncStorage.getItem.mockResolvedValue('{"url":"test"}');

      const result = await StorageService.hasConfig();

      expect(result).toBe(true);
      expect(mockAsyncStorage.getItem).toHaveBeenCalledWith(STORAGE_KEYS.APP_CONFIG);
    });

    it('should return false when config does not exist', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);

      const result = await StorageService.hasConfig();

      expect(result).toBe(false);
    });

    it('should return false on AsyncStorage errors', async () => {
      mockAsyncStorage.getItem.mockRejectedValue(new Error('Storage error'));

      const result = await StorageService.hasConfig();

      expect(result).toBe(false);
    });
  });

  describe('getStorageInfo', () => {
    it('should return storage info when config exists', async () => {
      const config: AppConfig = {
        url: 'https://test.com',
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
        lastUpdated: new Date('2023-01-01'),
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(config));

      const result = await StorageService.getStorageInfo();

      expect(result.hasConfig).toBe(true);
      expect(result.configSize).toBeGreaterThan(0);
      expect(result.lastUpdated).toEqual(new Date('2023-01-01'));
    });

    it('should return empty info when no config exists', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);

      const result = await StorageService.getStorageInfo();

      expect(result).toEqual({
        hasConfig: false,
        configSize: 0,
        lastUpdated: null,
      });
    });

    it('should handle AsyncStorage errors', async () => {
      mockAsyncStorage.getItem.mockRejectedValue(new Error('Storage error'));

      const result = await StorageService.getStorageInfo();

      expect(result).toEqual({
        hasConfig: false,
        configSize: 0,
        lastUpdated: null,
      });
    });
  });

  describe('handleStorageError', () => {
    it('should return default config for load operations', () => {
      const error = new Error('Test error');
      
      const result = StorageService.handleStorageError(error, 'load');

      expect(result).toEqual(defaultConfig);
    });

    it('should throw error for save operations', () => {
      const error = new Error('Test error');

      expect(() => StorageService.handleStorageError(error, 'save')).toThrow(
        'Storage save failed: Test error'
      );
    });

    it('should handle unknown error types', () => {
      const error = 'Unknown error';

      expect(() => StorageService.handleStorageError(error, 'save')).toThrow(
        'Storage save failed: Unknown error'
      );
    });
  });

  describe('Proxy Presets Management', () => {
    describe('saveProxyPresets', () => {
      it('should save custom proxy presets successfully', async () => {
        const customPresets = [
          {
            id: 'custom-1',
            name: 'Custom Proxy 1',
            value: 'custom1.example.com:8080',
            description: 'Custom proxy server 1',
            isCustom: true as const,
          },
        ];

        mockAsyncStorage.setItem.mockResolvedValue();

        await StorageService.saveProxyPresets(customPresets);

        expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
          STORAGE_KEYS.PROXY_PRESETS,
          expect.stringContaining('"custom-1"')
        );
      });

      it('should handle save errors', async () => {
        mockAsyncStorage.setItem.mockRejectedValue(new Error('Storage error'));

        await expect(StorageService.saveProxyPresets([])).rejects.toThrow(
          'Proxy presets save failed'
        );
      });
    });

    describe('loadProxyPresets', () => {
      it('should load existing proxy presets', async () => {
        const storedPresets = {
          presets: PROXY_PRESETS,
          customPresets: [
            {
              id: 'custom-1',
              name: 'Custom Proxy 1',
              value: 'custom1.example.com:8080',
              description: 'Custom proxy server 1',
              isCustom: true,
            },
          ],
          lastUpdated: new Date(),
        };

        mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(storedPresets));

        const result = await StorageService.loadProxyPresets();

        expect(result.presets).toEqual(PROXY_PRESETS);
        expect(result.customPresets).toHaveLength(1);
        expect(result.customPresets[0].id).toBe('custom-1');
      });

      it('should return default presets when none exist', async () => {
        mockAsyncStorage.getItem.mockResolvedValue(null);
        mockAsyncStorage.setItem.mockResolvedValue();

        const result = await StorageService.loadProxyPresets();

        expect(result.presets).toEqual(PROXY_PRESETS);
        expect(result.customPresets).toEqual([]);
        expect(mockAsyncStorage.setItem).toHaveBeenCalled();
      });

      it('should handle load errors gracefully', async () => {
        mockAsyncStorage.getItem.mockRejectedValue(new Error('Storage error'));

        const result = await StorageService.loadProxyPresets();

        expect(result.presets).toEqual(PROXY_PRESETS);
        expect(result.customPresets).toEqual([]);
      });
    });

    describe('addCustomProxyPreset', () => {
      it('should add new custom proxy preset', async () => {
        const existingPresets = {
          presets: PROXY_PRESETS,
          customPresets: [],
          lastUpdated: new Date(),
        };

        mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(existingPresets));
        mockAsyncStorage.setItem.mockResolvedValue();

        const newPreset = {
          id: 'custom-new',
          name: 'New Custom Proxy',
          value: 'new.example.com:8080',
          description: 'New custom proxy server',
        };

        await StorageService.addCustomProxyPreset(newPreset);

        expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
          STORAGE_KEYS.PROXY_PRESETS,
          expect.stringContaining('"custom-new"')
        );
      });

      it('should update existing custom proxy preset', async () => {
        const existingPresets = {
          presets: PROXY_PRESETS,
          customPresets: [
            {
              id: 'custom-existing',
              name: 'Old Name',
              value: 'old.example.com:8080',
              description: 'Old description',
              isCustom: true as const,
            },
          ],
          lastUpdated: new Date(),
        };

        mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(existingPresets));
        mockAsyncStorage.setItem.mockResolvedValue();

        const updatedPreset = {
          id: 'custom-existing',
          name: 'Updated Name',
          value: 'updated.example.com:8080',
          description: 'Updated description',
        };

        await StorageService.addCustomProxyPreset(updatedPreset);

        expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
          STORAGE_KEYS.PROXY_PRESETS,
          expect.stringContaining('"Updated Name"')
        );
      });
    });

    describe('removeCustomProxyPreset', () => {
      it('should remove custom proxy preset', async () => {
        const existingPresets = {
          presets: PROXY_PRESETS,
          customPresets: [
            {
              id: 'custom-to-remove',
              name: 'To Remove',
              value: 'remove.example.com:8080',
              description: 'Preset to remove',
              isCustom: true as const,
            },
          ],
          lastUpdated: new Date(),
        };

        mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(existingPresets));
        mockAsyncStorage.setItem.mockResolvedValue();

        await StorageService.removeCustomProxyPreset('custom-to-remove');

        expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
          STORAGE_KEYS.PROXY_PRESETS,
          expect.not.stringContaining('"custom-to-remove"')
        );
      });
    });

    describe('getAllProxyPresets', () => {
      it('should return all presets (built-in + custom)', async () => {
        const storedPresets = {
          presets: PROXY_PRESETS,
          customPresets: [
            {
              id: 'custom-1',
              name: 'Custom Proxy 1',
              value: 'custom1.example.com:8080',
              description: 'Custom proxy server 1',
              isCustom: true as const,
            },
          ],
          lastUpdated: new Date(),
        };

        mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(storedPresets));

        const result = await StorageService.getAllProxyPresets();

        expect(result).toHaveLength(PROXY_PRESETS.length + 1);
        expect(result.slice(0, PROXY_PRESETS.length)).toEqual(PROXY_PRESETS);
        expect(result[PROXY_PRESETS.length].id).toBe('custom-1');
      });

      it('should return only built-in presets on error', async () => {
        mockAsyncStorage.getItem.mockRejectedValue(new Error('Storage error'));

        const result = await StorageService.getAllProxyPresets();

        expect(result).toEqual(PROXY_PRESETS);
      });
    });
  });

  describe('Individual Settings Management', () => {
    describe('saveAutoReloadSettings', () => {
      it('should save auto-reload settings', async () => {
        const autoReloadConfig = {
          enabled: true,
          interval: 5,
          remainingTime: 300,
        };

        mockAsyncStorage.setItem.mockResolvedValue();

        await StorageService.saveAutoReloadSettings(autoReloadConfig);

        expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
          STORAGE_KEYS.AUTO_RELOAD_SETTINGS,
          expect.stringContaining('"interval":5')
        );
      });
    });

    describe('loadAutoReloadSettings', () => {
      it('should load auto-reload settings', async () => {
        const storedSettings = {
          data: {
            enabled: false,
            interval: 7,
            remainingTime: 420,
          },
          lastUpdated: new Date(),
        };

        mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(storedSettings));

        const result = await StorageService.loadAutoReloadSettings();

        expect(result.enabled).toBe(false);
        expect(result.interval).toBe(7);
        expect(result.remainingTime).toBe(420);
      });

      it('should return default settings when none exist', async () => {
        mockAsyncStorage.getItem.mockResolvedValue(null);

        const result = await StorageService.loadAutoReloadSettings();

        expect(result.enabled).toBe(true);
        expect(result.interval).toBe(3);
        expect(result.remainingTime).toBe(180);
      });
    });

    describe('saveDisplayMode', () => {
      it('should save display mode', async () => {
        mockAsyncStorage.setItem.mockResolvedValue();

        await StorageService.saveDisplayMode('desktop');

        expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
          STORAGE_KEYS.DISPLAY_MODE,
          expect.stringContaining('"desktop"')
        );
      });
    });

    describe('loadDisplayMode', () => {
      it('should load display mode', async () => {
        const storedMode = {
          data: 'desktop',
          lastUpdated: new Date(),
        };

        mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(storedMode));

        const result = await StorageService.loadDisplayMode();

        expect(result).toBe('desktop');
      });

      it('should return default mode when none exists', async () => {
        mockAsyncStorage.getItem.mockResolvedValue(null);

        const result = await StorageService.loadDisplayMode();

        expect(result).toBe('mobile');
      });
    });

    describe('savePerformanceSettings', () => {
      it('should save performance settings', async () => {
        const performanceSettings = {
          maxActiveViews: 15,
          memoryThreshold: 1024,
          enableLazyLoading: false,
          enableWebViewPooling: true,
        };

        mockAsyncStorage.setItem.mockResolvedValue();

        await StorageService.savePerformanceSettings(performanceSettings);

        expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
          STORAGE_KEYS.PERFORMANCE_SETTINGS,
          expect.stringContaining('"maxActiveViews":15')
        );
      });
    });

    describe('loadPerformanceSettings', () => {
      it('should load performance settings', async () => {
        const storedSettings = {
          data: {
            maxActiveViews: 12,
            memoryThreshold: 768,
            enableLazyLoading: false,
            enableWebViewPooling: false,
          },
          lastUpdated: new Date(),
        };

        mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(storedSettings));

        const result = await StorageService.loadPerformanceSettings();

        expect(result.maxActiveViews).toBe(12);
        expect(result.memoryThreshold).toBe(768);
        expect(result.enableLazyLoading).toBe(false);
        expect(result.enableWebViewPooling).toBe(false);
      });

      it('should return default settings when none exist', async () => {
        mockAsyncStorage.getItem.mockResolvedValue(null);

        const result = await StorageService.loadPerformanceSettings();

        expect(result.maxActiveViews).toBe(10);
        expect(result.memoryThreshold).toBe(512);
        expect(result.enableLazyLoading).toBe(true);
        expect(result.enableWebViewPooling).toBe(true);
      });
    });
  });

  describe('validateProxyConfig', () => {
    it('should validate preset proxy configuration', async () => {
      const proxyConfig = {
        type: 'preset' as const,
        value: 'proxy1.example.com:8080',
        presetId: 'us-east',
      };

      // Mock the getAllProxyPresets to return presets including the one we're testing
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify({
        presets: PROXY_PRESETS,
        customPresets: [],
        lastUpdated: new Date(),
      }));

      const result = await StorageService.validateProxyConfig(proxyConfig);

      expect(result.isValid).toBe(true);
    });

    it('should reject preset proxy with non-existent presetId', async () => {
      const proxyConfig = {
        type: 'preset' as const,
        value: 'proxy1.example.com:8080',
        presetId: 'non-existent',
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify({
        presets: PROXY_PRESETS,
        customPresets: [],
        lastUpdated: new Date(),
      }));

      const result = await StorageService.validateProxyConfig(proxyConfig);

      expect(result.isValid).toBe(false);
      expect(result.error).toContain('does not exist');
    });

    it('should validate custom proxy configuration', async () => {
      const proxyConfig = {
        type: 'custom' as const,
        value: 'http://valid-proxy.com:8080',
      };

      const result = await StorageService.validateProxyConfig(proxyConfig);

      expect(result.isValid).toBe(true);
    });

    it('should allow empty custom proxy configuration', async () => {
      const proxyConfig = {
        type: 'custom' as const,
        value: '',
      };

      const result = await StorageService.validateProxyConfig(proxyConfig);

      expect(result.isValid).toBe(true);
    });

    it('should reject invalid proxy configuration object', async () => {
      const result = await StorageService.validateProxyConfig(null as any);

      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Proxy configuration must be an object');
    });
  });
});