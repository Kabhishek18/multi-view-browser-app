import React from 'react';
import { renderHook, act } from '@testing-library/react-native';
import { 
  AppProvider, 
  useAppContext, 
  useAppState, 
  useURLManagement, 
  useViewCountManagement, 
  useProxyManagement, 
  useAutoReloadManagement,
  useDisplayModeManagement,
  usePerformanceManagement,
  useSettingsManagement 
} from '../AppContext';
import { StorageService } from '../../services';
import { AppConfig } from '../../utils/types';

// Mock StorageService
jest.mock('../../services', () => ({
  StorageService: {
    loadConfig: jest.fn(),
    saveConfig: jest.fn(),
  },
  defaultConfig: {
    url: 'https://www.example.com',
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
    },
    lastUpdated: null,
  },
}));

const mockStorageService = StorageService as jest.Mocked<typeof StorageService>;

// Test wrapper component
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AppProvider>{children}</AppProvider>
);

describe('AppContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Mock successful storage operations by default
    mockStorageService.loadConfig.mockResolvedValue({
      url: 'https://www.example.com',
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
      lastUpdated: null,
    });
    mockStorageService.saveConfig.mockResolvedValue();
  });

  describe('useAppContext', () => {
    it('should throw error when used outside provider', () => {
      expect(() => {
        renderHook(() => useAppContext());
      }).toThrow('useAppContext must be used within an AppProvider');
    });

    it('should provide context when used within provider', async () => {
      const { result } = renderHook(() => useAppContext(), {
        wrapper: TestWrapper,
      });

      // Wait for initialization to complete
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      expect(result.current).toBeDefined();
      expect(result.current.state).toBeDefined();
      expect(typeof result.current.updateURL).toBe('function');
      expect(typeof result.current.updateViewCount).toBe('function');
      expect(typeof result.current.updateProxyConfig).toBe('function');
    });
  });

  describe('State management actions', () => {
    it('should update URL correctly', async () => {
      const { result } = renderHook(() => useAppContext(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      act(() => {
        result.current.updateURL('https://new-url.com');
      });

      expect(result.current.state.url).toBe('https://new-url.com');
    });

    it('should update view count correctly', async () => {
      const { result } = renderHook(() => useAppContext(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      act(() => {
        result.current.updateViewCount(5);
      });

      expect(result.current.state.viewCount).toBe(5);
      // Should reset loading and error states
      expect(result.current.state.isLoading).toEqual(Array(20).fill(false));
      expect(result.current.state.errors).toEqual(Array(20).fill(''));
    });

    it('should clamp view count to valid range', async () => {
      const { result } = renderHook(() => useAppContext(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      act(() => {
        result.current.updateViewCount(25);
      });

      expect(result.current.state.viewCount).toBe(20);

      act(() => {
        result.current.updateViewCount(-5);
      });

      expect(result.current.state.viewCount).toBe(1);
    });

    it('should update proxy config correctly', async () => {
      const { result } = renderHook(() => useAppContext(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      act(() => {
        result.current.updateProxyConfig(2, { type: 'custom', value: 'http://proxy.example.com:8080' });
      });

      expect(result.current.state.proxyConfigs[2]).toEqual({ type: 'custom', value: 'http://proxy.example.com:8080' });
      expect(result.current.state.proxyConfigs[0]).toEqual({ type: 'custom', value: '' });
      expect(result.current.state.proxyConfigs[1]).toEqual({ type: 'custom', value: '' });
    });

    it('should handle load URL action', async () => {
      const { result } = renderHook(() => useAppContext(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      // Set view count first
      act(() => {
        result.current.updateViewCount(3);
      });

      act(() => {
        result.current.loadURL();
      });

      // Should set loading states for active views
      expect(result.current.state.isLoading.slice(0, 3)).toEqual([true, true, true]);
      expect(result.current.state.isLoading.slice(3)).toEqual(Array(17).fill(false));
      // Should clear errors
      expect(result.current.state.errors).toEqual(Array(20).fill(''));
    });
  });

  describe('WebView event handlers', () => {
    it('should handle WebView load start', async () => {
      const { result } = renderHook(() => useAppContext(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      act(() => {
        result.current.onWebViewLoadStart(1);
      });

      expect(result.current.state.isLoading[1]).toBe(true);
      expect(result.current.state.errors[1]).toBe('');
    });

    it('should handle WebView load end', async () => {
      const { result } = renderHook(() => useAppContext(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      // Set loading state first
      act(() => {
        result.current.onWebViewLoadStart(1);
      });

      act(() => {
        result.current.onWebViewLoadEnd(1);
      });

      expect(result.current.state.isLoading[1]).toBe(false);
    });

    it('should handle WebView error', async () => {
      const { result } = renderHook(() => useAppContext(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      const errorMessage = 'Network error';

      act(() => {
        result.current.onWebViewError(2, errorMessage);
      });

      expect(result.current.state.isLoading[2]).toBe(false);
      expect(result.current.state.errors[2]).toBe(errorMessage);
    });
  });

  describe('Settings management', () => {
    it('should save settings successfully', async () => {
      const { result } = renderHook(() => useAppContext(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      // Update some state first
      act(() => {
        result.current.updateURL('https://test.com');
        result.current.updateViewCount(3);
      });

      await act(async () => {
        await result.current.saveSettings();
      });

      expect(mockStorageService.saveConfig).toHaveBeenCalledWith({
        url: 'https://test.com',
        viewCount: 3,
        proxyConfigs: Array(20).fill(null).map(() => ({ type: 'custom', value: '' })),
        theme: 'dark',
        autoReload: expect.objectContaining({
          enabled: expect.any(Boolean),
          interval: expect.any(Number),
          remainingTime: expect.any(Number),
        }),
        displayMode: expect.any(String),
        performanceSettings: expect.objectContaining({
          maxActiveViews: expect.any(Number),
          memoryThreshold: expect.any(Number),
          enableLazyLoading: expect.any(Boolean),
        }),
        lastUpdated: expect.any(Date),
      });
    });

    it('should handle save settings error', async () => {
      mockStorageService.saveConfig.mockRejectedValue(new Error('Storage full'));

      const { result } = renderHook(() => useAppContext(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      await expect(act(async () => {
        await result.current.saveSettings();
      })).rejects.toThrow('Storage full');
    });

    it('should load settings on initialization', async () => {
      const mockConfig: AppConfig = {
        url: 'https://loaded.com',
        viewCount: 4,
        proxyConfigs: Array(20).fill(null).map(() => ({ type: 'custom', value: 'loaded-proxy' })),
        theme: 'dark',
        autoReload: {
          enabled: false,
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
        lastUpdated: new Date(),
      };

      mockStorageService.loadConfig.mockResolvedValue(mockConfig);

      const { result } = renderHook(() => useAppContext(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      expect(result.current.state.url).toBe('https://loaded.com');
      expect(result.current.state.viewCount).toBe(4);
      expect(result.current.state.proxyConfigs[0]).toEqual({ type: 'custom', value: 'loaded-proxy' });
      expect(result.current.state.displayMode).toBe('desktop');
      expect(result.current.state.autoReload.enabled).toBe(false);
    });

    it('should handle load settings error gracefully', async () => {
      mockStorageService.loadConfig.mockRejectedValue(new Error('Storage error'));

      const { result } = renderHook(() => useAppContext(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      // Should still initialize with default values
      expect(result.current.state).toBeDefined();
      expect(result.current.state.url).toBeDefined();
    });
  });

  describe('Specialized hooks', () => {
    it('should provide app state through useAppState', async () => {
      const { result } = renderHook(() => useAppState(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      expect(result.current).toBeDefined();
      expect(result.current.url).toBeDefined();
      expect(result.current.viewCount).toBeDefined();
      expect(result.current.proxyConfigs).toBeDefined();
    });

    it('should provide URL management through useURLManagement', async () => {
      const { result } = renderHook(() => useURLManagement(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      expect(result.current.url).toBeDefined();
      expect(typeof result.current.updateURL).toBe('function');
      expect(typeof result.current.loadURL).toBe('function');
      expect(result.current.isLoading).toBeDefined();
      expect(result.current.errors).toBeDefined();
    });

    it('should provide view count management through useViewCountManagement', async () => {
      const { result } = renderHook(() => useViewCountManagement(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      expect(result.current.viewCount).toBeDefined();
      expect(typeof result.current.updateViewCount).toBe('function');
    });

    it('should provide proxy management through useProxyManagement', async () => {
      const { result } = renderHook(() => useProxyManagement(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      expect(result.current.proxyConfigs).toBeDefined();
      expect(typeof result.current.updateProxyConfig).toBe('function');
    });

    it('should provide auto-reload management through useAutoReloadManagement', async () => {
      const { result } = renderHook(() => useAutoReloadManagement(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      expect(result.current.autoReload).toBeDefined();
      expect(typeof result.current.updateAutoReload).toBe('function');
      expect(typeof result.current.triggerReload).toBe('function');
    });

    it('should provide display mode management through useDisplayModeManagement', async () => {
      const { result } = renderHook(() => useDisplayModeManagement(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      expect(result.current.displayMode).toBeDefined();
      expect(typeof result.current.updateDisplayMode).toBe('function');
    });

    it('should provide performance management through usePerformanceManagement', async () => {
      const { result } = renderHook(() => usePerformanceManagement(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      expect(result.current.performanceSettings).toBeDefined();
      expect(result.current.performanceState).toBeDefined();
      expect(result.current.activeWebViews).toBeDefined();
      expect(typeof result.current.updatePerformanceSettings).toBe('function');
      expect(typeof result.current.updatePerformanceMetrics).toBe('function');
      expect(typeof result.current.optimizePerformance).toBe('function');
    });

    it('should provide settings management through useSettingsManagement', async () => {
      const { result } = renderHook(() => useSettingsManagement(), {
        wrapper: TestWrapper,
      });

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      expect(typeof result.current.saveSettings).toBe('function');
      expect(typeof result.current.loadSettings).toBe('function');
    });
  });
});