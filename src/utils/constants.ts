// Theme constants
export const theme = {
  colors: {
    background: '#121212',
    surface: '#1E1E1E',
    surfaceVariant: '#2A2A2A',
    primary: '#BB86FC',
    primaryVariant: '#9965F4',
    secondary: '#03DAC6',
    secondaryVariant: '#018786',
    text: '#FFFFFF',
    textSecondary: '#B3B3B3',
    textDisabled: '#666666',
    error: '#CF6679',
    errorVariant: '#B00020',
    success: '#4CAF50',
    successVariant: '#388E3C',
    warning: '#FF9800',
    warningVariant: '#F57C00',
    border: '#333333',
    borderLight: '#444444',
    overlay: 'rgba(18, 18, 18, 0.9)',
    shadow: 'rgba(0, 0, 0, 0.3)',
  },
  
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  
  typography: {
    h1: { 
      fontSize: 28, 
      fontWeight: 'bold' as const,
      lineHeight: 34,
      letterSpacing: 0.25,
    },
    h2: { 
      fontSize: 22, 
      fontWeight: '600' as const,
      lineHeight: 28,
      letterSpacing: 0.15,
    },
    h3: { 
      fontSize: 18, 
      fontWeight: '600' as const,
      lineHeight: 24,
      letterSpacing: 0.15,
    },
    body: { 
      fontSize: 16, 
      fontWeight: 'normal' as const,
      lineHeight: 22,
      letterSpacing: 0.1,
    },
    bodySmall: { 
      fontSize: 14, 
      fontWeight: 'normal' as const,
      lineHeight: 20,
      letterSpacing: 0.1,
    },
    caption: { 
      fontSize: 12, 
      fontWeight: 'normal' as const,
      lineHeight: 16,
      letterSpacing: 0.4,
    },
    button: { 
      fontSize: 16, 
      fontWeight: '600' as const,
      lineHeight: 20,
      letterSpacing: 0.1,
    },
  },
  
  borderRadius: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    round: 50,
  },
  
  elevation: {
    none: {
      shadowColor: 'transparent',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0,
      shadowRadius: 0,
      elevation: 0,
    },
    low: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.18,
      shadowRadius: 1.0,
      elevation: 1,
    },
    medium: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.20,
      shadowRadius: 2.62,
      elevation: 4,
    },
    high: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 3.84,
      elevation: 8,
    },
  },
  
  animation: {
    timing: {
      fast: 150,
      normal: 250,
      slow: 350,
    },
    easing: {
      standard: 'ease-in-out',
      decelerate: 'ease-out',
      accelerate: 'ease-in',
    },
  },
  
  breakpoints: {
    small: 375,
    medium: 768,
    large: 1024,
  },
};

// Proxy preset configurations
export const PROXY_PRESETS = [
  { 
    id: 'us-east', 
    name: 'US East Coast', 
    value: 'proxy1.example.com:8080',
    description: 'New York, USA'
  },
  { 
    id: 'us-west', 
    name: 'US West Coast', 
    value: 'proxy2.example.com:8080',
    description: 'Los Angeles, USA'
  },
  { 
    id: 'eu-central', 
    name: 'Europe Central', 
    value: 'proxy3.example.com:8080',
    description: 'Frankfurt, Germany'
  },
  { 
    id: 'asia-pacific', 
    name: 'Asia Pacific', 
    value: 'proxy4.example.com:8080',
    description: 'Singapore'
  },
  { 
    id: 'global', 
    name: 'Global Proxy', 
    value: 'proxy5.example.com:8080',
    description: 'Auto-select best location'
  },
];

// User agent strings for different display modes
export const USER_AGENTS = {
  desktop: {
    chrome: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
    firefox: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:89.0) Gecko/20100101 Firefox/89.0',
    safari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.1 Safari/605.1.15',
  },
  mobile: {
    ios: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1',
    android: 'Mozilla/5.0 (Linux; Android 11; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.120 Mobile Safari/537.36',
  },
};

// App constants
export const APP_CONSTANTS = {
  MIN_VIEW_COUNT: 1,
  MAX_VIEW_COUNT: 20, // Extended to support up to 20 views
  DEFAULT_URL: 'https://www.google.com',
  AUTO_RELOAD: {
    MIN_INTERVAL: 1, // 1 minute
    MAX_INTERVAL: 10, // 10 minutes
    DEFAULT_INTERVAL: 3, // 3 minutes
  },
  PERFORMANCE: {
    DEFAULT_MEMORY_THRESHOLD: 512, // 512MB
    DEFAULT_MAX_ACTIVE_VIEWS: 10,
    CLEANUP_INTERVAL: 30000, // 30 seconds
  },
  STORAGE_KEYS: {
    APP_CONFIG: 'app_config',
    URL: 'saved_url',
    VIEW_COUNT: 'view_count',
    PROXY_CONFIGS: 'proxy_configs',
  },
  VALIDATION: {
    URL_REGEX: /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/,
    PROXY_REGEX: /^https?:\/\/[\w\-]+(\.[\w\-]+)*(:\d+)?$/,
    MAX_URL_LENGTH: 2048,
    MAX_PROXY_LENGTH: 256,
  },
  NETWORK: {
    TIMEOUT: 30000, // 30 seconds
    RETRY_ATTEMPTS: 3,
    RETRY_DELAY: 2000, // 2 seconds
  },
};

// Default configuration (updated to match new structure)
export const DEFAULT_CONFIG = {
  url: APP_CONSTANTS.DEFAULT_URL,
  viewCount: 1,
  proxyConfigs: Array(APP_CONSTANTS.MAX_VIEW_COUNT).fill(null).map(() => ({ type: 'custom', value: '' })),
  theme: 'dark',
  autoReload: {
    enabled: true,
    interval: APP_CONSTANTS.AUTO_RELOAD.DEFAULT_INTERVAL,
    remainingTime: APP_CONSTANTS.AUTO_RELOAD.DEFAULT_INTERVAL * 60,
  },
  displayMode: 'mobile',
  performanceSettings: {
    maxActiveViews: APP_CONSTANTS.PERFORMANCE.DEFAULT_MAX_ACTIVE_VIEWS,
    memoryThreshold: APP_CONSTANTS.PERFORMANCE.DEFAULT_MEMORY_THRESHOLD,
    enableLazyLoading: true,
  },
  lastUpdated: null,
};

// Popular website suggestions for better UX
export const POPULAR_WEBSITES = [
  { name: 'Google', url: 'https://www.google.com' },
  { name: 'YouTube', url: 'https://www.youtube.com' },
  { name: 'GitHub', url: 'https://github.com' },
  { name: 'Stack Overflow', url: 'https://stackoverflow.com' },
  { name: 'Wikipedia', url: 'https://www.wikipedia.org' },
  { name: 'Reddit', url: 'https://www.reddit.com' },
  { name: 'Twitter', url: 'https://twitter.com' },
  { name: 'LinkedIn', url: 'https://www.linkedin.com' },
  { name: 'MDN Docs', url: 'https://developer.mozilla.org' },
  { name: 'React Native', url: 'https://reactnative.dev' },
];