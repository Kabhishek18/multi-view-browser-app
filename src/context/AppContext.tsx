import React, { createContext, useContext, useReducer, useEffect, ReactNode, useRef } from 'react';
import { AppState, AppContextType, AppConfig, ProxyConfig, AutoReloadConfig, PerformanceSettings, PerformanceState, NavigationState, TabName, TabBadgeConfig, NavigationContextType, PrivacySettings, DebugSettings } from '../utils/types';
import { 
  StorageService, 
  defaultConfig, 
  AutoReloadService, 
  AutoReloadCallbacks,
  PerformanceManager,
  createPerformanceManager,
  EnhancedPerformanceService,
  createEnhancedPerformanceService,
  webViewPool,
  PerformanceAlert,
  PerformanceOptimization,
  PerformanceRecommendation,
  NavigationStateService,
  navigationStateService,
  HistoryService,
  historyService
} from '../services';

// Initial performance state
const initialPerformanceState: PerformanceState = {
  memoryUsage: 0,
  activeWebViews: 0,
  loadTimes: [],
  networkRequests: 0,
  renderTime: 0,
  autoReloadEfficiency: 100,
};

// Initial navigation state
const initialNavigationState: NavigationState = {
  activeTab: 'Home',
  tabHistory: ['Home'],
  lastActiveTime: {
    Home: Date.now(),
    History: 0,
    Performance: 0,
    Settings: 0,
  },
  tabStates: {
    Home: {},
    History: {},
    Performance: {},
    Settings: {},
  },
};

// Initial state
const initialState: AppState = {
  url: defaultConfig.url,
  viewCount: defaultConfig.viewCount,
  proxyConfigs: defaultConfig.proxyConfigs,
  isLoading: Array(20).fill(false),
  errors: Array(20).fill(''),
  autoReload: defaultConfig.autoReload,
  displayMode: defaultConfig.displayMode,
  performanceSettings: defaultConfig.performanceSettings,
  performanceState: initialPerformanceState,
  activeWebViews: new Set<number>(),
  navigationState: initialNavigationState,
  privacySettings: defaultConfig.privacySettings,
  debugSettings: defaultConfig.debugSettings,
};

// Action types
type AppAction =
  | { type: 'UPDATE_URL'; payload: string }
  | { type: 'UPDATE_VIEW_COUNT'; payload: number }
  | { type: 'UPDATE_PROXY_CONFIG'; payload: { index: number; config: ProxyConfig } }
  | { type: 'UPDATE_AUTO_RELOAD'; payload: Partial<AutoReloadConfig> }
  | { type: 'UPDATE_DISPLAY_MODE'; payload: 'mobile' | 'desktop' }
  | { type: 'UPDATE_PERFORMANCE_SETTINGS'; payload: Partial<PerformanceSettings> }
  | { type: 'UPDATE_PRIVACY_SETTINGS'; payload: Partial<PrivacySettings> }
  | { type: 'UPDATE_DEBUG_SETTINGS'; payload: Partial<DebugSettings> }
  | { type: 'UPDATE_PERFORMANCE_METRICS'; payload: Partial<PerformanceState> }
  | { type: 'SET_LOADING'; payload: { index: number; isLoading: boolean } }
  | { type: 'SET_ERROR'; payload: { index: number; error: string } }
  | { type: 'LOAD_URL_START' }
  | { type: 'LOAD_URL_END' }
  | { type: 'TRIGGER_RELOAD' }
  | { type: 'RESTORE_STATE'; payload: Partial<AppState> }
  | { type: 'RESET_ERRORS' }
  | { type: 'WEBVIEW_LOAD_START'; payload: { index: number } }
  | { type: 'WEBVIEW_LOAD_END'; payload: { index: number } }
  | { type: 'WEBVIEW_ERROR'; payload: { index: number; error: string } }
  | { type: 'SET_ACTIVE_WEBVIEW'; payload: { index: number; active: boolean } }
  | { type: 'OPTIMIZE_PERFORMANCE' }
  | { type: 'AUTO_RELOAD_TICK' }
  | { type: 'AUTO_RELOAD_COUNTDOWN'; payload: number }
  | { type: 'AUTO_RELOAD_PAUSE'; payload: string }
  | { type: 'AUTO_RELOAD_RESUME' }
  | { type: 'STAGGERED_RELOAD'; payload: number }
  | { type: 'UPDATE_NAVIGATION_STATE'; payload: NavigationState }
  | { type: 'UPDATE_ACTIVE_TAB'; payload: TabName }
  | { type: 'UPDATE_TAB_STATE'; payload: { tab: TabName; state: any } }
  | { type: 'RESET_NAVIGATION_STATE' };

// Reducer function
const appReducer = (state: AppState, action: AppAction): AppState => {
  switch (action.type) {
    case 'UPDATE_URL':
      return {
        ...state,
        url: action.payload,
      };

    case 'UPDATE_VIEW_COUNT':
      const newViewCount = Math.max(1, Math.min(20, action.payload));
      // Ensure proxyConfigs array is properly sized
      const updatedProxyConfigs = [...state.proxyConfigs];
      while (updatedProxyConfigs.length < 20) {
        updatedProxyConfigs.push({ type: 'custom', value: '' });
      }
      
      return {
        ...state,
        viewCount: newViewCount,
        proxyConfigs: updatedProxyConfigs,
        // Reset loading and error states when view count changes
        isLoading: Array(20).fill(false),
        errors: Array(20).fill(''),
        // Update active WebViews set
        activeWebViews: new Set(Array.from({ length: newViewCount }, (_, i) => i)),
      };

    case 'UPDATE_PROXY_CONFIG':
      const newProxyConfigs = [...state.proxyConfigs];
      newProxyConfigs[action.payload.index] = action.payload.config;
      return {
        ...state,
        proxyConfigs: newProxyConfigs,
      };

    case 'UPDATE_AUTO_RELOAD':
      return {
        ...state,
        autoReload: {
          ...state.autoReload,
          ...action.payload,
        },
      };

    case 'UPDATE_DISPLAY_MODE':
      return {
        ...state,
        displayMode: action.payload,
      };

    case 'UPDATE_PERFORMANCE_SETTINGS':
      return {
        ...state,
        performanceSettings: {
          ...state.performanceSettings,
          ...action.payload,
        },
      };

    case 'UPDATE_PRIVACY_SETTINGS':
      return {
        ...state,
        privacySettings: {
          ...state.privacySettings,
          ...action.payload,
        },
      };

    case 'UPDATE_DEBUG_SETTINGS':
      return {
        ...state,
        debugSettings: {
          ...state.debugSettings,
          ...action.payload,
        },
      };

    case 'UPDATE_PERFORMANCE_METRICS':
      return {
        ...state,
        performanceState: {
          ...state.performanceState,
          ...action.payload,
        },
      };

    case 'SET_LOADING':
      const newLoadingStates = [...state.isLoading];
      newLoadingStates[action.payload.index] = action.payload.isLoading;
      return {
        ...state,
        isLoading: newLoadingStates,
      };

    case 'SET_ERROR':
      const newErrors = [...state.errors];
      newErrors[action.payload.index] = action.payload.error;
      return {
        ...state,
        errors: newErrors,
      };

    case 'LOAD_URL_START':
      return {
        ...state,
        isLoading: Array(state.viewCount).fill(true).concat(Array(20 - state.viewCount).fill(false)),
        errors: Array(20).fill(''),
      };

    case 'LOAD_URL_END':
      return {
        ...state,
        isLoading: Array(20).fill(false),
      };

    case 'TRIGGER_RELOAD':
      // Reset auto-reload timer and trigger reload
      return {
        ...state,
        autoReload: {
          ...state.autoReload,
          remainingTime: state.autoReload.interval * 60,
        },
        isLoading: Array(state.viewCount).fill(true).concat(Array(20 - state.viewCount).fill(false)),
        errors: Array(20).fill(''),
      };

    case 'RESTORE_STATE':
      const restoredState = {
        ...state,
        ...action.payload,
        // Ensure arrays are properly sized
        isLoading: Array(20).fill(false),
        errors: Array(20).fill(''),
        // Ensure activeWebViews is a Set
        activeWebViews: action.payload.activeWebViews instanceof Set 
          ? action.payload.activeWebViews 
          : new Set(Array.from({ length: action.payload.viewCount || state.viewCount }, (_, i) => i)),
        // Ensure navigationState is properly restored
        navigationState: action.payload.navigationState || state.navigationState,
      };
      return restoredState;

    case 'RESET_ERRORS':
      return {
        ...state,
        errors: Array(20).fill(''),
      };

    case 'WEBVIEW_LOAD_START':
      const newLoadingStart = [...state.isLoading];
      newLoadingStart[action.payload.index] = true;
      const newErrorsStart = [...state.errors];
      newErrorsStart[action.payload.index] = '';
      return {
        ...state,
        isLoading: newLoadingStart,
        errors: newErrorsStart,
      };

    case 'WEBVIEW_LOAD_END':
      const newLoadingEnd = [...state.isLoading];
      newLoadingEnd[action.payload.index] = false;
      return {
        ...state,
        isLoading: newLoadingEnd,
      };

    case 'WEBVIEW_ERROR':
      const newLoadingError = [...state.isLoading];
      newLoadingError[action.payload.index] = false;
      const newErrorsError = [...state.errors];
      newErrorsError[action.payload.index] = action.payload.error;
      return {
        ...state,
        isLoading: newLoadingError,
        errors: newErrorsError,
      };

    case 'SET_ACTIVE_WEBVIEW':
      const newActiveWebViews = new Set(state.activeWebViews);
      if (action.payload.active) {
        newActiveWebViews.add(action.payload.index);
      } else {
        newActiveWebViews.delete(action.payload.index);
      }
      return {
        ...state,
        activeWebViews: newActiveWebViews,
        performanceState: {
          ...state.performanceState,
          activeWebViews: newActiveWebViews.size,
        },
      };

    case 'OPTIMIZE_PERFORMANCE':
      // Implement performance optimization logic
      const maxActiveViews = state.performanceSettings.maxActiveViews;
      const currentActiveViews = state.activeWebViews.size;
      
      if (currentActiveViews > maxActiveViews) {
        // Reduce active WebViews to stay within limits
        const activeArray = Array.from(state.activeWebViews);
        const optimizedActiveViews = new Set(activeArray.slice(0, maxActiveViews));
        
        return {
          ...state,
          activeWebViews: optimizedActiveViews,
          performanceState: {
            ...state.performanceState,
            activeWebViews: optimizedActiveViews.size,
          },
        };
      }
      return state;

    case 'AUTO_RELOAD_TICK':
      // Decrement auto-reload timer (kept for backward compatibility)
      const newRemainingTime = Math.max(0, state.autoReload.remainingTime - 1);
      return {
        ...state,
        autoReload: {
          ...state.autoReload,
          remainingTime: newRemainingTime,
        },
      };

    case 'AUTO_RELOAD_COUNTDOWN':
      // Update countdown from AutoReloadService
      return {
        ...state,
        autoReload: {
          ...state.autoReload,
          remainingTime: action.payload,
        },
      };

    case 'AUTO_RELOAD_PAUSE':
      // Handle auto-reload pause due to performance
      console.log('Auto-reload paused:', action.payload);
      return state;

    case 'AUTO_RELOAD_RESUME':
      // Handle auto-reload resume after performance issue resolved
      console.log('Auto-reload resumed');
      return state;

    case 'STAGGERED_RELOAD':
      // Handle individual WebView reload in staggered sequence
      const staggeredLoadingStates = [...state.isLoading];
      staggeredLoadingStates[action.payload] = true;
      const staggeredErrors = [...state.errors];
      staggeredErrors[action.payload] = '';
      return {
        ...state,
        isLoading: staggeredLoadingStates,
        errors: staggeredErrors,
      };

    case 'UPDATE_NAVIGATION_STATE':
      return {
        ...state,
        navigationState: action.payload,
      };

    case 'UPDATE_ACTIVE_TAB':
      return {
        ...state,
        navigationState: {
          ...state.navigationState,
          activeTab: action.payload,
          lastActiveTime: {
            ...state.navigationState.lastActiveTime,
            [action.payload]: Date.now(),
          },
          tabHistory: [
            action.payload,
            ...state.navigationState.tabHistory.filter(t => t !== action.payload)
          ].slice(0, 10),
        },
      };

    case 'UPDATE_TAB_STATE':
      const currentTabState = state.navigationState.tabStates[action.payload.tab] || {};
      return {
        ...state,
        navigationState: {
          ...state.navigationState,
          tabStates: {
            ...state.navigationState.tabStates,
            [action.payload.tab]: {
              ...currentTabState,
              ...action.payload.state,
            },
          },
        },
      };

    case 'RESET_NAVIGATION_STATE':
      return {
        ...state,
        navigationState: initialNavigationState,
      };

    default:
      return state;
  }
};

// Create context
const AppContext = createContext<AppContextType | undefined>(undefined);

// Provider component
interface AppProviderProps {
  children: ReactNode;
}

export const AppProvider: React.FC<AppProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const [isInitializing, setIsInitializing] = React.useState(true);
  const autoReloadServiceRef = useRef<AutoReloadService | null>(null);
  const performanceManagerRef = useRef<EnhancedPerformanceService | null>(null);
  const navigationServiceRef = useRef<NavigationStateService>(navigationStateService);
  const historyServiceRef = useRef<HistoryService>(historyService);
  const currentLoadingSessionRef = useRef<{
    startTime: number;
    historyEntry: any;
    webViewResults: Map<number, { success: boolean; error?: string; loadTime: number }>;
  } | null>(null);

  // Initialize AutoReloadService callbacks
  const autoReloadCallbacks: AutoReloadCallbacks = {
    onReloadTrigger: (webViewIndices: number[]) => {
      // Trigger reload for all specified WebViews
      dispatch({ type: 'TRIGGER_RELOAD' });
    },
    onCountdownTick: (remainingTime: number) => {
      // Update countdown display
      dispatch({ type: 'AUTO_RELOAD_COUNTDOWN', payload: remainingTime });
    },
    onPerformancePause: (reason: string) => {
      // Handle performance-related pause
      dispatch({ type: 'AUTO_RELOAD_PAUSE', payload: reason });
    },
    onPerformanceResume: () => {
      // Handle resume after performance issue resolved
      dispatch({ type: 'AUTO_RELOAD_RESUME' });
    },
    onStaggeredReload: (webViewIndex: number) => {
      // Handle individual WebView reload in staggered sequence
      dispatch({ type: 'STAGGERED_RELOAD', payload: webViewIndex });
    },
  };

  // Initialize services after app initialization is complete
  React.useEffect(() => {
    // Only initialize services if app initialization is complete
    if (isInitializing) {
      return;
    }

    console.log('Initializing AppContext services...');

    if (!autoReloadServiceRef.current) {
      autoReloadServiceRef.current = new AutoReloadService({}, autoReloadCallbacks);
      console.log('AutoReloadService initialized in AppContext');
    }

    if (!performanceManagerRef.current) {
      try {
        performanceManagerRef.current = createEnhancedPerformanceService(
          webViewPool,
          {
            memoryThreshold: state.performanceSettings.memoryThreshold,
            enableAutoOptimization: true,
            enableGracefulDegradation: true,
          },
          {
            onPerformanceUpdate: (performanceState: PerformanceState) => {
              dispatch({ type: 'UPDATE_PERFORMANCE_METRICS', payload: performanceState });
            },
            onAlert: (alert: PerformanceAlert) => {
              console.warn('Performance Alert:', alert.message);
              // Could dispatch an action to show alerts in UI
            },
            onOptimization: (optimization: PerformanceOptimization) => {
              console.log('Performance Optimization:', optimization.action, optimization.reason);
              // Could dispatch an action to show optimizations in UI
              if (optimization.action === 'reduce_views' && optimization.applied) {
                // Automatically reduce view count if optimization was applied
                const newViewCount = Math.max(1, Math.min(10, state.viewCount));
                if (newViewCount !== state.viewCount) {
                  dispatch({ type: 'UPDATE_VIEW_COUNT', payload: newViewCount });
                }
              }
            },
            onGracefulDegradation: (reason: string, actions: string[]) => {
              console.warn('Graceful Degradation Triggered:', reason);
              console.log('Actions taken:', actions);
              // Trigger performance optimization in state
              dispatch({ type: 'OPTIMIZE_PERFORMANCE' });
            },
          }
        );

        // Start real-time monitoring
        performanceManagerRef.current.startRealTimeMonitoring();
        console.log('Enhanced PerformanceService initialized in AppContext');
      } catch (error) {
        console.error('Failed to initialize enhanced performance service:', error);
        // Continue without enhanced performance monitoring
      }
    }

    // Set up navigation state listener (navigation service should already be initialized)
    const unsubscribeNavigation = navigationServiceRef.current.addListener((navigationState) => {
      dispatch({ type: 'UPDATE_NAVIGATION_STATE', payload: navigationState });
    });

    // History service should already be initialized during splash screen
    // Just connect it to navigation service for badge updates
    navigationServiceRef.current.setHistoryService(historyServiceRef.current);
    
    // Connect performance service to navigation service for badge updates
    if (performanceManagerRef.current) {
      navigationServiceRef.current.setPerformanceService(performanceManagerRef.current);
    }

    console.log('AppContext services initialization completed');

    return () => {
      if (autoReloadServiceRef.current) {
        autoReloadServiceRef.current.destroy();
        autoReloadServiceRef.current = null;
      }
      if (performanceManagerRef.current) {
        performanceManagerRef.current.destroy();
        performanceManagerRef.current = null;
      }
      unsubscribeNavigation();
    };
  }, [isInitializing]); // Depend on isInitializing to ensure services are only initialized after app init

  // Load settings using StorageService
  const loadSettings = async (): Promise<void> => {
    try {
      console.log('Loading settings in AppContext...');
      const config = await StorageService.loadConfig();
      
      // Navigation state should already be loaded during splash screen initialization
      // Just get the current state
      const currentNavigationState = navigationServiceRef.current.getNavigationState();
      
      // Validate loaded configuration
      if (!config || typeof config !== 'object') {
        throw new Error('Invalid configuration structure');
      }
      
      // Restore state from loaded configuration
      const restoredState: Partial<AppState> = {
        url: config.url,
        viewCount: config.viewCount,
        proxyConfigs: config.proxyConfigs,
        autoReload: config.autoReload,
        displayMode: config.displayMode,
        performanceSettings: config.performanceSettings,
        privacySettings: config.privacySettings,
        debugSettings: config.debugSettings,
        activeWebViews: new Set(Array.from({ length: config.viewCount }, (_, i) => i)),
        navigationState: currentNavigationState,
      };

      dispatch({ type: 'RESTORE_STATE', payload: restoredState });
      console.log('Settings loaded successfully in AppContext');
    } catch (error) {
      console.warn('Failed to load settings in AppContext:', error);
      
      // Check if this is a data corruption issue
      if (error instanceof Error && (
        error.message.includes('Invalid') || 
        error.message.includes('corrupt') || 
        error.message.includes('parse')
      )) {
        await handleDataCorruption(error);
      } else {
        // StorageService already handles fallbacks, but we can add additional error handling here
        console.log('Using fallback configuration due to loading error');
      }
    }
  };

  // Handle migrated navigation state from DataMigrationService
  const handleMigratedNavigationState = async (migratedNavigationState?: NavigationState): Promise<void> => {
    try {
      if (migratedNavigationState) {
        console.log('Applying migrated navigation state...');
        
        // Update the navigation service with migrated state
        navigationServiceRef.current.state = migratedNavigationState;
        await navigationServiceRef.current.saveNavigationState();
        
        // Update the app state
        dispatch({ type: 'UPDATE_NAVIGATION_STATE', payload: migratedNavigationState });
        
        console.log('Migrated navigation state applied successfully');
      }
    } catch (error) {
      console.warn('Failed to apply migrated navigation state:', error);
      // Continue with default navigation state
    }
  };

  // Handle data corruption recovery
  const handleDataCorruption = async (error: Error): Promise<void> => {
    try {
      console.warn('Data corruption detected, attempting recovery...', error.message);
      
      // Import DataMigrationService for recovery operations
      const { DataMigrationService } = await import('../services/DataMigrationService');
      
      // Try to restore from a recent backup
      const backups = await DataMigrationService.listMigrationBackups();
      if (backups.length > 0) {
        console.log('Found migration backups, attempting restore...');
        const latestBackup = backups[0];
        const restoreResult = await DataMigrationService.restoreFromBackup(latestBackup.key);
        
        if (restoreResult.success) {
          console.log('Successfully restored from backup, reloading settings...');
          await loadSettings();
          return;
        } else {
          console.warn('Backup restore failed:', restoreResult.error);
        }
      }
      
      // If backup restore fails, reset to defaults
      console.log('No backups available or restore failed, resetting to defaults...');
      await this.resetToDefaults();
      
    } catch (recoveryError) {
      console.error('Data corruption recovery failed:', recoveryError);
      // Last resort: reset to absolute defaults
      await this.resetToDefaults();
    }
  };

  // Reset app to default state
  const resetToDefaults = async (): Promise<void> => {
    try {
      console.log('Resetting app to default state...');
      
      // Clear corrupted storage
      await StorageService.clearConfig();
      
      // Reset navigation state
      navigationServiceRef.current.resetTabState();
      
      // Reset app state to initial values
      dispatch({ type: 'RESTORE_STATE', payload: initialState });
      
      // Save clean default configuration
      await StorageService.saveConfig(defaultConfig);
      
      console.log('App reset to defaults completed');
      
    } catch (error) {
      console.error('Failed to reset to defaults:', error);
      // If even this fails, just continue with in-memory defaults
    }
  };

  // Save settings using StorageService
  const saveSettings = async (): Promise<void> => {
    try {
      const config: AppConfig = {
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
      };

      await StorageService.saveConfig(config);
    } catch (error) {
      console.warn('Failed to save settings:', error);
      // StorageService handles error details, we just log the high-level failure
      throw error; // Re-throw to allow UI to handle the error
    }
  };

  // Auto-reload service management effect
  useEffect(() => {
    if (autoReloadServiceRef.current) {
      const activeWebViewIndices = Array.from(state.activeWebViews);
      autoReloadServiceRef.current.updateConfig(state.autoReload, activeWebViewIndices);
    }
  }, [state.autoReload.enabled, state.autoReload.interval, state.activeWebViews]);

  // Performance monitoring effect for auto-reload service
  useEffect(() => {
    if (autoReloadServiceRef.current) {
      autoReloadServiceRef.current.checkPerformanceAndAdjust(state.performanceState);
    }
  }, [state.performanceState.memoryUsage, state.performanceState.activeWebViews]);

  // Load settings on component mount
  useEffect(() => {
    const initializeApp = async () => {
      try {
        await loadSettings();
      } catch (error) {
        console.error('App initialization failed:', error);
      } finally {
        setIsInitializing(false);
      }
    };

    initializeApp();
  }, []);



  // Show loading screen during initialization
  if (isInitializing) {
    return null; // Let the App component handle the loading screen
  }

  // Context value with state management functions
  const contextValue: AppContextType = {
    state,
    
    // Navigation methods
    navigationState: state.navigationState,
    updateActiveTab: (tab: TabName) => {
      const previousTab = state.navigationState.activeTab;
      const timeSpent = Date.now() - (state.navigationState.lastActiveTime[previousTab] || Date.now());
      
      // Track tab usage for previous tab (switching away)
      if (performanceManagerRef.current && 'trackTabUsage' in performanceManagerRef.current) {
        (performanceManagerRef.current as EnhancedPerformanceService).trackTabUsage(
          previousTab, 
          'switch_from', 
          { timeSpent }
        );
        
        // Track tab usage for new tab (switching to)
        (performanceManagerRef.current as EnhancedPerformanceService).trackTabUsage(
          tab, 
          'switch_to'
        );
      }
      
      navigationServiceRef.current.updateActiveTab(tab);
    },
    getTabBadge: (tab: TabName) => {
      return navigationServiceRef.current.getTabBadge(tab);
    },
    resetTabState: () => {
      navigationServiceRef.current.resetTabState();
    },
    updateTabState: (tab: TabName, tabState: any) => {
      navigationServiceRef.current.updateTabState(tab, tabState);
    },
    
    updateURL: (url: string) => {
      dispatch({ type: 'UPDATE_URL', payload: url });
    },

    updateViewCount: (count: number) => {
      dispatch({ type: 'UPDATE_VIEW_COUNT', payload: count });
    },

    updateProxyConfig: (index: number, config: ProxyConfig) => {
      dispatch({ type: 'UPDATE_PROXY_CONFIG', payload: { index, config } });
    },

    updateAutoReload: (config: Partial<AutoReloadConfig>) => {
      dispatch({ type: 'UPDATE_AUTO_RELOAD', payload: config });
    },

    updateDisplayMode: (mode: 'mobile' | 'desktop') => {
      dispatch({ type: 'UPDATE_DISPLAY_MODE', payload: mode });
    },

    updatePerformanceSettings: (settings: Partial<PerformanceSettings>) => {
      dispatch({ type: 'UPDATE_PERFORMANCE_SETTINGS', payload: settings });
    },

    updatePrivacySettings: (settings: Partial<PrivacySettings>) => {
      dispatch({ type: 'UPDATE_PRIVACY_SETTINGS', payload: settings });
    },

    updateDebugSettings: (settings: Partial<DebugSettings>) => {
      dispatch({ type: 'UPDATE_DEBUG_SETTINGS', payload: settings });
    },

    loadURL: () => {
      dispatch({ type: 'RESET_ERRORS' });
      dispatch({ type: 'LOAD_URL_START' });
      
      // Track the URL loading attempt in history
      const startTime = Date.now();
      const historyEntry = {
        url: state.url,
        viewCount: state.viewCount,
        proxyConfigs: state.proxyConfigs,
        displayMode: state.displayMode,
        autoReloadConfig: {
          enabled: state.autoReload.enabled,
          interval: state.autoReload.interval,
        },
        sessionData: {
          loadTime: 0, // Will be updated when loading completes
          success: false, // Will be updated based on results
          errorCount: 0, // Will be updated based on errors
          duration: 0, // Will be updated when session ends
        },
        metadata: {
          title: undefined,
          favicon: undefined,
          description: undefined,
        },
      };

      // Store the start time for this loading session
      currentLoadingSessionRef.current = {
        startTime,
        historyEntry,
        webViewResults: new Map<number, { success: boolean; error?: string; loadTime: number }>(),
      };
      
      // Note: Actual WebView loading will be handled by WebView components
      // This just manages the loading state and prepares history tracking
    },

    triggerReload: () => {
      const activeWebViewIndices = Array.from(state.activeWebViews);
      if (autoReloadServiceRef.current) {
        autoReloadServiceRef.current.triggerManualReload(activeWebViewIndices);
      } else {
        dispatch({ type: 'TRIGGER_RELOAD' });
      }
    },

    onWebViewLoadStart: (index: number) => {
      dispatch({ type: 'WEBVIEW_LOAD_START', payload: { index } });
      dispatch({ type: 'SET_ACTIVE_WEBVIEW', payload: { index, active: true } });
      
      // Track load start time for this WebView
      const session = currentLoadingSessionRef.current;
      if (session) {
        session.webViewResults.set(index, {
          success: false,
          loadTime: Date.now() - session.startTime,
        });
      }
    },

    onWebViewLoadEnd: (index: number) => {
      dispatch({ type: 'WEBVIEW_LOAD_END', payload: { index } });
      
      // Update WebView result as successful
      const session = currentLoadingSessionRef.current;
      if (session) {
        const result = session.webViewResults.get(index);
        if (result) {
          result.success = true;
          result.loadTime = Date.now() - session.startTime;
        }
        
        // Check if all WebViews have finished loading
        const activeWebViewCount = state.viewCount;
        const completedResults = Array.from(session.webViewResults.values()).filter((r: any) => r.success || r.error);
        
        if (completedResults.length >= activeWebViewCount) {
          // All WebViews have finished, add to history
          const successCount = completedResults.filter((r: any) => r.success).length;
          const errorCount = completedResults.filter((r: any) => r.error).length;
          const avgLoadTime = completedResults.reduce((sum: number, r: any) => sum + r.loadTime, 0) / completedResults.length;
          
          const finalHistoryEntry = {
            ...session.historyEntry,
            sessionData: {
              loadTime: avgLoadTime,
              success: successCount > 0,
              errorCount: errorCount,
              duration: Date.now() - session.startTime,
            },
          };
          
          // Add to history asynchronously
          historyServiceRef.current.addHistoryEntry(finalHistoryEntry).catch(error => {
            console.warn('Failed to add history entry:', error);
          });
          
          // Clear the session
          currentLoadingSessionRef.current = null;
        }
      }
    },

    onWebViewError: (index: number, error: string) => {
      dispatch({ type: 'WEBVIEW_ERROR', payload: { index, error } });
      dispatch({ type: 'SET_ACTIVE_WEBVIEW', payload: { index, active: false } });
      
      // Update WebView result as failed
      const session = currentLoadingSessionRef.current;
      if (session) {
        const result = session.webViewResults.get(index) || { success: false, loadTime: 0 };
        result.error = error;
        result.loadTime = Date.now() - session.startTime;
        session.webViewResults.set(index, result);
        
        // Check if all WebViews have finished loading
        const activeWebViewCount = state.viewCount;
        const completedResults = Array.from(session.webViewResults.values()).filter((r: any) => r.success || r.error);
        
        if (completedResults.length >= activeWebViewCount) {
          // All WebViews have finished, add to history
          const successCount = completedResults.filter((r: any) => r.success).length;
          const errorCount = completedResults.filter((r: any) => r.error).length;
          const avgLoadTime = completedResults.reduce((sum: number, r: any) => sum + r.loadTime, 0) / completedResults.length;
          
          const finalHistoryEntry = {
            ...session.historyEntry,
            sessionData: {
              loadTime: avgLoadTime,
              success: successCount > 0,
              errorCount: errorCount,
              duration: Date.now() - session.startTime,
            },
          };
          
          // Add to history asynchronously
          historyServiceRef.current.addHistoryEntry(finalHistoryEntry).catch(error => {
            console.warn('Failed to add history entry:', error);
          });
          
          // Clear the session
          currentLoadingSessionRef.current = null;
        }
      }
    },

    optimizePerformance: () => {
      dispatch({ type: 'OPTIMIZE_PERFORMANCE' });
    },

    updatePerformanceMetrics: (metrics: Partial<PerformanceState>) => {
      dispatch({ type: 'UPDATE_PERFORMANCE_METRICS', payload: metrics });
    },

    getAutoReloadTimerState: () => {
      return autoReloadServiceRef.current?.getTimerState() || null;
    },

    getPerformanceManager: () => {
      return performanceManagerRef.current;
    },

    updateWebViewMetrics: (id: string, metrics: any) => {
      if (performanceManagerRef.current) {
        performanceManagerRef.current.updateWebViewMetrics(id, metrics);
      }
    },

    removeWebViewMetrics: (id: string) => {
      if (performanceManagerRef.current) {
        performanceManagerRef.current.removeWebViewMetrics(id);
      }
    },

    forcePerformanceOptimization: (reason?: string) => {
      if (performanceManagerRef.current) {
        performanceManagerRef.current.forceOptimization(reason);
      }
    },

    // Enhanced performance methods
    trackTabUsage: (tab: string, action: string, metadata?: any) => {
      if (performanceManagerRef.current && 'trackTabUsage' in performanceManagerRef.current) {
        (performanceManagerRef.current as EnhancedPerformanceService).trackTabUsage(tab, action, metadata);
      }
    },

    getPerformanceRecommendations: () => {
      if (performanceManagerRef.current && 'getRecommendations' in performanceManagerRef.current) {
        return (performanceManagerRef.current as EnhancedPerformanceService).getRecommendations();
      }
      return [];
    },

    applyPerformanceRecommendation: (recommendationId: string) => {
      if (performanceManagerRef.current && 'applyRecommendation' in performanceManagerRef.current) {
        return (performanceManagerRef.current as EnhancedPerformanceService).applyRecommendation(recommendationId);
      }
      return false;
    },

    getRealTimeMetrics: () => {
      if (performanceManagerRef.current && 'getRealTimeMetrics' in performanceManagerRef.current) {
        return (performanceManagerRef.current as EnhancedPerformanceService).getRealTimeMetrics();
      }
      return null;
    },

    getTabUsagePatterns: () => {
      if (performanceManagerRef.current && 'getTabUsagePatterns' in performanceManagerRef.current) {
        return (performanceManagerRef.current as EnhancedPerformanceService).getTabUsagePatterns();
      }
      return null;
    },

    getMetricsHistory: (timeRange?: '1h' | '6h' | '24h' | '7d') => {
      if (performanceManagerRef.current && 'getMetricsHistory' in performanceManagerRef.current) {
        return (performanceManagerRef.current as EnhancedPerformanceService).getMetricsHistory(timeRange);
      }
      return [];
    },

    addPerformanceAlertCallback: (callback: (alert: PerformanceAlert) => void) => {
      if (performanceManagerRef.current && 'addAlertCallback' in performanceManagerRef.current) {
        return (performanceManagerRef.current as EnhancedPerformanceService).addAlertCallback(callback);
      }
      return () => {};
    },

    addPerformanceRecommendationCallback: (callback: (recommendation: PerformanceRecommendation) => void) => {
      if (performanceManagerRef.current && 'addRecommendationCallback' in performanceManagerRef.current) {
        return (performanceManagerRef.current as EnhancedPerformanceService).addRecommendationCallback(callback);
      }
      return () => {};
    },

    // History management methods
    getHistoryService: () => {
      return historyServiceRef.current;
    },

    addToHistory: async (entry: any) => {
      return await historyServiceRef.current.addHistoryEntry(entry);
    },

    getHistory: () => {
      return historyServiceRef.current.getHistory();
    },

    searchHistory: (query: string, filters?: any) => {
      return historyServiceRef.current.searchHistory(query, filters);
    },

    getHistoryStats: () => {
      return historyServiceRef.current.getHistoryStats();
    },

    clearHistory: async (options?: any) => {
      return await historyServiceRef.current.clearHistory(options);
    },

    saveSettings,
    loadSettings,
  };

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};

// Custom hook to use the context
export const useAppContext = (): AppContextType => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};

// Additional hooks for specific state management
export const useAppState = () => {
  const { state } = useAppContext();
  return state;
};

export const useURLManagement = () => {
  const { state, updateURL, loadURL } = useAppContext();
  return {
    url: state.url,
    updateURL,
    loadURL,
    isLoading: state.isLoading,
    errors: state.errors,
  };
};

export const useViewCountManagement = () => {
  const { state, updateViewCount } = useAppContext();
  return {
    viewCount: state.viewCount,
    updateViewCount,
  };
};

export const useProxyManagement = () => {
  const { state, updateProxyConfig } = useAppContext();
  return {
    proxyConfigs: state.proxyConfigs,
    updateProxyConfig,
  };
};

export const useAutoReloadManagement = () => {
  const { state, updateAutoReload, triggerReload } = useAppContext();
  return {
    autoReload: state.autoReload,
    updateAutoReload,
    triggerReload,
  };
};

export const useDisplayModeManagement = () => {
  const { state, updateDisplayMode } = useAppContext();
  return {
    displayMode: state.displayMode,
    updateDisplayMode,
  };
};

export const usePerformanceManagement = () => {
  const { 
    state, 
    updatePerformanceSettings, 
    updatePerformanceMetrics, 
    optimizePerformance,
    getPerformanceManager,
    updateWebViewMetrics,
    removeWebViewMetrics,
    forcePerformanceOptimization,
    trackTabUsage,
    getPerformanceRecommendations,
    applyPerformanceRecommendation,
    getRealTimeMetrics,
    getTabUsagePatterns,
    getMetricsHistory,
    addPerformanceAlertCallback,
    addPerformanceRecommendationCallback
  } = useAppContext();
  return {
    performanceSettings: state.performanceSettings,
    performanceState: state.performanceState,
    activeWebViews: state.activeWebViews,
    updatePerformanceSettings,
    updatePerformanceMetrics,
    optimizePerformance,
    getPerformanceManager,
    updateWebViewMetrics,
    removeWebViewMetrics,
    forcePerformanceOptimization,
    // Enhanced performance methods
    trackTabUsage,
    getPerformanceRecommendations,
    applyPerformanceRecommendation,
    getRealTimeMetrics,
    getTabUsagePatterns,
    getMetricsHistory,
    addPerformanceAlertCallback,
    addPerformanceRecommendationCallback,
  };
};

export const usePrivacyManagement = () => {
  const { state, updatePrivacySettings } = useAppContext();
  return {
    privacySettings: state.privacySettings,
    updatePrivacySettings,
  };
};

export const useDebugManagement = () => {
  const { state, updateDebugSettings } = useAppContext();
  return {
    debugSettings: state.debugSettings,
    updateDebugSettings,
  };
};

export const useSettingsManagement = () => {
  const { saveSettings, loadSettings } = useAppContext();
  return {
    saveSettings,
    loadSettings,
  };
};

export const useNavigationManagement = () => {
  const { 
    navigationState, 
    updateActiveTab, 
    getTabBadge, 
    resetTabState, 
    updateTabState 
  } = useAppContext();
  return {
    navigationState,
    updateActiveTab,
    getTabBadge,
    resetTabState,
    updateTabState,
  };
};

export const useHistoryManagement = () => {
  const {
    getHistoryService,
    addToHistory,
    getHistory,
    searchHistory,
    getHistoryStats,
    clearHistory,
  } = useAppContext();
  return {
    getHistoryService,
    addToHistory,
    getHistory,
    searchHistory,
    getHistoryStats,
    clearHistory,
  };
};