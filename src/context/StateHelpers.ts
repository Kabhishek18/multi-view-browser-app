import { AppState } from '../utils/types';

/**
 * Helper functions for state management operations
 */

// WebView loading state management
export const setWebViewLoading = (
  state: AppState,
  index: number,
  isLoading: boolean
): AppState => {
  const newLoadingStates = [...state.isLoading];
  newLoadingStates[index] = isLoading;
  return {
    ...state,
    isLoading: newLoadingStates,
  };
};

// WebView error state management
export const setWebViewError = (
  state: AppState,
  index: number,
  error: string
): AppState => {
  const newErrors = [...state.errors];
  newErrors[index] = error;
  return {
    ...state,
    errors: newErrors,
  };
};

// Clear all errors
export const clearAllErrors = (state: AppState): AppState => ({
  ...state,
  errors: Array(20).fill(''),
});

// Clear specific WebView error
export const clearWebViewError = (state: AppState, index: number): AppState => {
  const newErrors = [...state.errors];
  newErrors[index] = '';
  return {
    ...state,
    errors: newErrors,
  };
};

// Get active WebView indices based on view count
export const getActiveWebViewIndices = (viewCount: number): number[] => {
  return Array.from({ length: Math.min(viewCount, 20) }, (_, i) => i);
};

// Check if any WebView is currently loading
export const isAnyWebViewLoading = (state: AppState): boolean => {
  return getActiveWebViewIndices(state.viewCount).some(index => state.isLoading[index]);
};

// Check if any WebView has errors
export const hasAnyWebViewErrors = (state: AppState): boolean => {
  return getActiveWebViewIndices(state.viewCount).some(index => state.errors[index] !== '');
};

// Get proxy config for specific WebView index
export const getProxyConfigForIndex = (state: AppState, index: number): string => {
  const proxyConfig = state.proxyConfigs[index];
  return proxyConfig ? proxyConfig.value : '';
};

// Validate view count range
export const validateViewCount = (count: number): number => {
  return Math.max(1, Math.min(20, Math.floor(count)));
};

// Initialize loading states for view count
export const initializeLoadingStates = (viewCount: number): boolean[] => {
  const validatedCount = validateViewCount(viewCount);
  return Array(20).fill(false).map((_, index) => index < validatedCount ? false : false);
};

// Initialize error states
export const initializeErrorStates = (): string[] => {
  return Array(20).fill('');
};

// Storage-related helper functions
import { StorageService } from '../services';
import { AppConfig } from '../utils/types';

/**
 * Create configuration object from current state
 */
export const createConfigFromState = (state: AppState): AppConfig => ({
  url: state.url,
  viewCount: state.viewCount,
  proxyConfigs: state.proxyConfigs,
  theme: 'dark',
  autoReload: state.autoReload,
  displayMode: state.displayMode,
  performanceSettings: state.performanceSettings,
  privacySettings: state.privacySettings,
  debugSettings: state.debugSettings,
  lastUpdated: new Date(),
});

/**
 * Safely load configuration with error handling
 */
export const safeLoadConfig = async (): Promise<AppConfig> => {
  try {
    return await StorageService.loadConfig();
  } catch (error) {
    console.error('Failed to load configuration safely:', error);
    return StorageService.handleStorageError(error, 'load');
  }
};

/**
 * Safely save configuration with error handling
 */
export const safeSaveConfig = async (config: AppConfig): Promise<boolean> => {
  try {
    await StorageService.saveConfig(config);
    return true;
  } catch (error) {
    console.error('Failed to save configuration safely:', error);
    return false;
  }
};

/**
 * Check if storage is available and working
 */
export const checkStorageHealth = async (): Promise<{
  isAvailable: boolean;
  hasConfig: boolean;
  lastUpdated: Date | null;
}> => {
  try {
    const storageInfo = await StorageService.getStorageInfo();
    return {
      isAvailable: true,
      hasConfig: storageInfo.hasConfig,
      lastUpdated: storageInfo.lastUpdated,
    };
  } catch (error) {
    console.error('Storage health check failed:', error);
    return {
      isAvailable: false,
      hasConfig: false,
      lastUpdated: null,
    };
  }
};

/**
 * Reset storage to defaults
 */
export const resetStorageToDefaults = async (): Promise<boolean> => {
  try {
    await StorageService.clearConfig();
    return true;
  } catch (error) {
    console.error('Failed to reset storage:', error);
    return false;
  }
};