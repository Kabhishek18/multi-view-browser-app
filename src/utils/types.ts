// Proxy configuration interface with preset and custom options
export interface ProxyConfig {
  type: 'preset' | 'custom';
  value: string;
  presetId?: string;
}

// Auto-reload configuration interface
export interface AutoReloadConfig {
  enabled: boolean;
  interval: number; // in minutes (1-10)
  remainingTime: number; // countdown in seconds
}

// Performance settings interface
export interface PerformanceSettings {
  maxActiveViews: number;
  memoryThreshold: number; // in MB
  enableLazyLoading: boolean;
  enableWebViewPooling: boolean;
}

// Privacy settings interface
export interface PrivacySettings {
  historyRetentionDays: number; // -1 for unlimited
  enableAnalytics: boolean;
}

// Debug settings interface
export interface DebugSettings {
  debugMode: boolean;
  showPerformanceOverlay: boolean;
  enableVerboseLogging: boolean;
}

// Performance monitoring state interface
export interface PerformanceState {
  memoryUsage: number; // Current memory usage in MB
  activeWebViews: number; // Number of currently active WebViews
  loadTimes: number[]; // Load times for each WebView
  networkRequests: number; // Total network requests per minute
  renderTime: number; // Time to render grid layout
  autoReloadEfficiency: number; // Percentage of successful auto-reloads
}

// Core application state interface
export interface AppState {
  url: string;
  viewCount: number; // Extended to support 1-20
  proxyConfigs: ProxyConfig[];
  isLoading: boolean[];
  errors: string[];
  autoReload: AutoReloadConfig;
  displayMode: 'mobile' | 'desktop';
  performanceSettings: PerformanceSettings;
  performanceState: PerformanceState;
  activeWebViews: Set<number>; // Track which WebViews are currently active
  navigationState: NavigationState;
  privacySettings: PrivacySettings;
  debugSettings: DebugSettings;
}

// Context interface for global state management
export interface AppContextType extends NavigationContextType {
  state: AppState;
  updateURL: (url: string) => void;
  updateViewCount: (count: number) => void;
  updateProxyConfig: (index: number, config: ProxyConfig) => void;
  updateAutoReload: (config: Partial<AutoReloadConfig>) => void;
  updateDisplayMode: (mode: 'mobile' | 'desktop') => void;
  updatePerformanceSettings: (settings: Partial<PerformanceSettings>) => void;
  updatePrivacySettings: (settings: Partial<PrivacySettings>) => void;
  updateDebugSettings: (settings: Partial<DebugSettings>) => void;
  loadURL: () => void;
  triggerReload: () => void;
  saveSettings: () => Promise<void>;
  loadSettings: () => Promise<void>;
  onWebViewLoadStart: (index: number) => void;
  onWebViewLoadEnd: (index: number) => void;
  onWebViewError: (index: number, error: string) => void;
  optimizePerformance: () => void;
  updatePerformanceMetrics: (metrics: Partial<PerformanceState>) => void;
  getAutoReloadTimerState: () => any; // AutoReloadTimerState from service
  getPerformanceManager: () => any; // PerformanceManager from service
  updateWebViewMetrics: (id: string, metrics: any) => void;
  removeWebViewMetrics: (id: string) => void;
  forcePerformanceOptimization: (reason?: string) => void;
  // Enhanced performance methods
  trackTabUsage: (tab: string, action: string, metadata?: any) => void;
  getPerformanceRecommendations: () => any[]; // PerformanceRecommendation[]
  applyPerformanceRecommendation: (recommendationId: string) => boolean;
  getRealTimeMetrics: () => any; // RealTimeMetrics
  getTabUsagePatterns: () => any; // TabUsagePattern
  getMetricsHistory: (timeRange?: '1h' | '6h' | '24h' | '7d') => any[]; // RealTimeMetrics[]
  addPerformanceAlertCallback: (callback: (alert: any) => void) => () => void;
  addPerformanceRecommendationCallback: (callback: (recommendation: any) => void) => () => void;
  // History management methods
  getHistoryService: () => any; // HistoryService from service
  addToHistory: (entry: any) => Promise<any>; // Add history entry
  getHistory: () => any[]; // Get all history entries
  searchHistory: (query: string, filters?: any) => any[]; // Search history
  getHistoryStats: () => any; // Get history statistics
  clearHistory: (options?: any) => Promise<void>; // Clear history
}

// WebView state model
export interface WebViewState {
  id: string;
  url: string;
  proxy: string;
  isLoading: boolean;
  error: string | null;
  progress: number; // 0-1
  canGoBack: boolean;
  canGoForward: boolean;
}

// Configuration model
export interface AppConfig {
  url: string;
  viewCount: number; // Extended to support 1-20
  proxyConfigs: ProxyConfig[];
  theme: string;
  autoReload: AutoReloadConfig;
  displayMode: 'mobile' | 'desktop';
  performanceSettings: PerformanceSettings;
  privacySettings: PrivacySettings;
  debugSettings: DebugSettings;
  lastUpdated: Date | null;
}

// Navigation types
export type RootStackParamList = {
  Browser: undefined;
  Settings: undefined;
};

// Bottom navigation types
export type TabName = 'Home' | 'History' | 'Performance' | 'Settings';

export interface TabBadgeConfig {
  show: boolean;
  count?: number;
  type: 'info' | 'warning' | 'error';
  color: string;
}

export interface NavigationState {
  activeTab: TabName;
  tabHistory: TabName[];
  lastActiveTime: Record<TabName, number>;
  tabStates: Record<TabName, any>;
}

export interface NavigationContextType {
  navigationState: NavigationState;
  updateActiveTab: (tab: TabName) => void;
  getTabBadge: (tab: TabName) => TabBadgeConfig;
  resetTabState: () => void;
  updateTabState: (tab: TabName, state: any) => void;
}

// WebView pool management interfaces
export interface WebViewPoolItem {
  id: string;
  webViewRef: React.RefObject<any>;
  isActive: boolean;
  lastUsed: number;
  memoryUsage: number;
  url?: string;
  proxy?: string;
  displayMode?: 'mobile' | 'desktop';
}

export interface PoolPerformanceMetrics {
  totalPoolSize: number;
  activeInstances: number;
  inactiveInstances: number;
  memoryUsage: number;
  cleanupCount: number;
  reuseCount: number;
}

// Component prop types
export interface URLInputProps {
  value: string;
  onChangeText: (text: string) => void;
  onSubmit: () => void;
  isValid: boolean;
  error?: string;
}

export interface ProxyInputProps {
  value: ProxyConfig;
  onChangeConfig: (config: ProxyConfig) => void;
  placeholder: string;
  error?: string;
  index: number;
}

export interface WebViewGridProps {
  viewCount: number;
  url: string;
  proxyConfigs: ProxyConfig[];
  displayMode: 'mobile' | 'desktop';
  autoReload: AutoReloadConfig;
  onLoadStart: (index: number) => void;
  onLoadEnd: (index: number) => void;
  onError: (index: number, error: string) => void;
  onMemoryWarning?: (index: number) => void;
  onPerformanceMetrics?: (index: number, metrics: any) => void;
  enableLazyLoading?: boolean;
  enablePooling?: boolean;
  shouldLoad?: boolean; // New prop to control when URLs should be loaded
}

export interface ProxyWebViewProps {
  id: string;
  url: string;
  proxy?: ProxyConfig;
  displayMode: 'mobile' | 'desktop';
  autoReload: AutoReloadConfig;
  onLoadStart?: (id: string) => void;
  onLoadEnd?: (id: string) => void;
  onError?: (id: string, error: string) => void;
  onProgress?: (id: string, progress: number) => void;
  onMemoryWarning?: (id: string) => void;
  onPerformanceMetrics?: (id: string, metrics: any) => void;
  style?: any;
}