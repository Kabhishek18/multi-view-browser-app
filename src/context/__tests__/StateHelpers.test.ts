import {
  setWebViewLoading,
  setWebViewError,
  clearAllErrors,
  clearWebViewError,
  getActiveWebViewIndices,
  isAnyWebViewLoading,
  hasAnyWebViewErrors,
  getProxyConfigForIndex,
  validateViewCount,
  initializeLoadingStates,
  initializeErrorStates,
  createConfigFromState,
  safeLoadConfig,
  safeSaveConfig,
  checkStorageHealth,
  resetStorageToDefaults,
} from '../StateHelpers';
import { AppState, AppConfig } from '../../utils/types';
import { StorageService } from '../../services';

// Mock StorageService
jest.mock('../../services', () => ({
  StorageService: {
    loadConfig: jest.fn(),
    saveConfig: jest.fn(),
    clearConfig: jest.fn(),
    getStorageInfo: jest.fn(),
    handleStorageError: jest.fn(),
  },
}));

const mockStorageService = StorageService as jest.Mocked<typeof StorageService>;

describe('StateHelpers', () => {
  const mockState: AppState = {
    url: 'https://example.com',
    viewCount: 3,
    proxyConfigs: Array(10).fill({ type: 'custom', value: 'proxy.example.com' }),
    isLoading: Array(10).fill(false),
    errors: Array(10).fill(''),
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
    performanceState: {
      memoryUsage: 0,
      activeWebViews: 0,
      loadTimes: [],
      networkRequests: 0,
      renderTime: 0,
      autoReloadEfficiency: 100,
    },
    activeWebViews: new Set<number>(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('WebView state management', () => {
    it('should set WebView loading state correctly', () => {
      const result = setWebViewLoading(mockState, 1, true);
      
      expect(result.isLoading[1]).toBe(true);
      expect(result.isLoading[0]).toBe(false);
      expect(result.isLoading[2]).toBe(false);
    });

    it('should set WebView error state correctly', () => {
      const errorMessage = 'Network error';
      const result = setWebViewError(mockState, 2, errorMessage);
      
      expect(result.errors[2]).toBe(errorMessage);
      expect(result.errors[0]).toBe('');
      expect(result.errors[1]).toBe('');
    });

    it('should clear all errors', () => {
      const stateWithErrors = {
        ...mockState,
        errors: ['error1', 'error2', 'error3', '', '', '', '', '', '', ''],
      };
      
      const result = clearAllErrors(stateWithErrors);
      
      expect(result.errors).toEqual(Array(10).fill(''));
    });

    it('should clear specific WebView error', () => {
      const stateWithErrors = {
        ...mockState,
        errors: ['error1', 'error2', 'error3', '', '', '', '', '', '', ''],
      };
      
      const result = clearWebViewError(stateWithErrors, 1);
      
      expect(result.errors[1]).toBe('');
      expect(result.errors[0]).toBe('error1');
      expect(result.errors[2]).toBe('error3');
    });
  });

  describe('WebView utility functions', () => {
    it('should get active WebView indices correctly', () => {
      expect(getActiveWebViewIndices(1)).toEqual([0]);
      expect(getActiveWebViewIndices(3)).toEqual([0, 1, 2]);
      expect(getActiveWebViewIndices(5)).toEqual([0, 1, 2, 3, 4]);
      expect(getActiveWebViewIndices(10)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    });

    it('should handle view count exceeding maximum', () => {
      expect(getActiveWebViewIndices(15)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    });

    it('should detect if any WebView is loading', () => {
      const loadingState = {
        ...mockState,
        viewCount: 3,
        isLoading: [true, false, false, false, false, false, false, false, false, false],
      };
      
      expect(isAnyWebViewLoading(loadingState)).toBe(true);
      expect(isAnyWebViewLoading(mockState)).toBe(false);
    });

    it('should detect if any WebView has errors', () => {
      const errorState = {
        ...mockState,
        viewCount: 3,
        errors: ['', 'Network error', '', '', '', '', '', '', '', ''],
      };
      
      expect(hasAnyWebViewErrors(errorState)).toBe(true);
      expect(hasAnyWebViewErrors(mockState)).toBe(false);
    });

    it('should get proxy config for specific index', () => {
      const stateWithProxies = {
        ...mockState,
        proxyConfigs: [
          { type: 'custom' as const, value: 'proxy1' },
          { type: 'custom' as const, value: 'proxy2' },
          { type: 'custom' as const, value: 'proxy3' },
          { type: 'custom' as const, value: '' },
          { type: 'custom' as const, value: '' },
          { type: 'custom' as const, value: '' },
          { type: 'custom' as const, value: '' },
          { type: 'custom' as const, value: '' },
          { type: 'custom' as const, value: '' },
          { type: 'custom' as const, value: '' }
        ],
      };
      
      expect(getProxyConfigForIndex(stateWithProxies, 0)).toBe('proxy1');
      expect(getProxyConfigForIndex(stateWithProxies, 1)).toBe('proxy2');
      expect(getProxyConfigForIndex(stateWithProxies, 3)).toBe('');
      expect(getProxyConfigForIndex(stateWithProxies, 15)).toBe('');
    });
  });

  describe('View count validation', () => {
    it('should validate view count within range', () => {
      expect(validateViewCount(5)).toBe(5);
      expect(validateViewCount(1)).toBe(1);
      expect(validateViewCount(10)).toBe(10);
    });

    it('should clamp view count to valid range', () => {
      expect(validateViewCount(0)).toBe(1);
      expect(validateViewCount(-5)).toBe(1);
      expect(validateViewCount(15)).toBe(10);
      expect(validateViewCount(100)).toBe(10);
    });

    it('should handle decimal values', () => {
      expect(validateViewCount(3.7)).toBe(3);
      expect(validateViewCount(8.2)).toBe(8);
    });
  });

  describe('State initialization', () => {
    it('should initialize loading states correctly', () => {
      const loadingStates = initializeLoadingStates(5);
      
      expect(loadingStates).toHaveLength(10);
      expect(loadingStates.every(state => state === false)).toBe(true);
    });

    it('should initialize error states correctly', () => {
      const errorStates = initializeErrorStates();
      
      expect(errorStates).toHaveLength(10);
      expect(errorStates.every(error => error === '')).toBe(true);
    });
  });

  describe('Configuration management', () => {
    it('should create config from state correctly', () => {
      const config = createConfigFromState(mockState);
      
      expect(config).toEqual({
        url: mockState.url,
        viewCount: mockState.viewCount,
        proxyConfigs: mockState.proxyConfigs,
        theme: 'dark',
        lastUpdated: expect.any(Date),
      });
    });

    it('should safely load config successfully', async () => {
      const mockConfig: AppConfig = {
        url: 'https://test.com',
        viewCount: 2,
        proxyConfigs: Array(10).fill({ type: 'custom', value: '' }),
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
      
      mockStorageService.loadConfig.mockResolvedValue(mockConfig);
      
      const result = await safeLoadConfig();
      
      expect(result).toEqual(mockConfig);
      expect(mockStorageService.loadConfig).toHaveBeenCalled();
    });

    it('should handle load config errors gracefully', async () => {
      const error = new Error('Storage error');
      const fallbackConfig: AppConfig = {
        url: 'https://fallback.com',
        viewCount: 1,
        proxyConfigs: Array(10).fill({ type: 'custom', value: '' }),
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
        lastUpdated: null,
      };
      
      mockStorageService.loadConfig.mockRejectedValue(error);
      mockStorageService.handleStorageError.mockReturnValue(fallbackConfig);
      
      const result = await safeLoadConfig();
      
      expect(result).toEqual(fallbackConfig);
      expect(mockStorageService.handleStorageError).toHaveBeenCalledWith(error, 'load');
    });

    it('should safely save config successfully', async () => {
      const config: AppConfig = {
        url: 'https://test.com',
        viewCount: 2,
        proxyConfigs: Array(10).fill({ type: 'custom', value: '' }),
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
      
      mockStorageService.saveConfig.mockResolvedValue();
      
      const result = await safeSaveConfig(config);
      
      expect(result).toBe(true);
      expect(mockStorageService.saveConfig).toHaveBeenCalledWith(config);
    });

    it('should handle save config errors gracefully', async () => {
      const config: AppConfig = {
        url: 'https://test.com',
        viewCount: 2,
        proxyConfigs: Array(10).fill({ type: 'custom', value: '' }),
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
      
      mockStorageService.saveConfig.mockRejectedValue(new Error('Storage full'));
      
      const result = await safeSaveConfig(config);
      
      expect(result).toBe(false);
    });
  });

  describe('Storage health management', () => {
    it('should check storage health successfully', async () => {
      const mockStorageInfo = {
        hasConfig: true,
        configSize: 1024,
        lastUpdated: new Date(),
      };
      
      mockStorageService.getStorageInfo.mockResolvedValue(mockStorageInfo);
      
      const result = await checkStorageHealth();
      
      expect(result).toEqual({
        isAvailable: true,
        hasConfig: true,
        lastUpdated: mockStorageInfo.lastUpdated,
      });
    });

    it('should handle storage health check errors', async () => {
      mockStorageService.getStorageInfo.mockRejectedValue(new Error('Storage unavailable'));
      
      const result = await checkStorageHealth();
      
      expect(result).toEqual({
        isAvailable: false,
        hasConfig: false,
        lastUpdated: null,
      });
    });

    it('should reset storage to defaults successfully', async () => {
      mockStorageService.clearConfig.mockResolvedValue();
      
      const result = await resetStorageToDefaults();
      
      expect(result).toBe(true);
      expect(mockStorageService.clearConfig).toHaveBeenCalled();
    });

    it('should handle storage reset errors', async () => {
      mockStorageService.clearConfig.mockRejectedValue(new Error('Clear failed'));
      
      const result = await resetStorageToDefaults();
      
      expect(result).toBe(false);
    });
  });
});