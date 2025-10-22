# Multi View App Design Document

## Overview

The Multi View App is a React Native application that provides simultaneous multi-WebView browsing with advanced proxy configuration, auto-reload functionality, and performance optimizations. The app supports up to 20 concurrent WebView instances with desktop/mobile mode switching, pre-configured proxy options, and automatic refresh capabilities. The design emphasizes scalability, performance optimization, and enhanced user experience through modern React patterns, efficient memory management, and native mobile UI conventions.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    A[App Entry Point] --> B[Splash Screen]
    B --> C[Navigation Container]
    C --> D[Browser Screen]
    C --> E[Settings Screen]
    
    D --> F[URL Input Component]
    D --> G[WebView Grid Component]
    D --> H[Auto-Reload Timer]
    G --> I[WebView Pool Manager]
    I --> J[Individual WebView Components]
    
    E --> K[View Count Slider]
    E --> L[Proxy Configuration List]
    E --> M[Auto-Reload Settings]
    E --> N[Display Mode Toggle]
    
    O[State Management Context] --> D
    O --> E
    P[AsyncStorage Service] --> O
    Q[Validation Service] --> F
    Q --> L
    R[Performance Manager] --> I
    S[Timer Service] --> H
```

### Component Hierarchy

- **App.js** - Root component with navigation setup
- **Screens/**
  - **SplashScreen.js** - Initial loading screen with 2-second display
  - **BrowserScreen.js** - Main viewing interface with auto-reload timer
  - **SettingsScreen.js** - Enhanced configuration interface
- **Components/**
  - **WebViewGrid.js** - Grid layout manager with performance optimizations
  - **WebViewPool.js** - WebView instance pool manager for memory efficiency
  - **ProxyWebView.js** - Individual WebView with proxy and user agent support
  - **URLInput.js** - URL input with validation
  - **ProxyInput.js** - Enhanced proxy configuration with presets
  - **ProxyPresetSelector.js** - Dropdown for pre-configured proxy options
  - **AutoReloadTimer.js** - Visual countdown timer for auto-reload
  - **DisplayModeToggle.js** - Desktop/Mobile mode switcher
  - **LoadingIndicator.js** - WebView loading state
  - **Toast.js** - User feedback notifications
- **Context/**
  - **AppContext.js** - Enhanced global state management
- **Services/**
  - **StorageService.js** - AsyncStorage operations with new settings
  - **ValidationService.js** - URL and proxy validation
  - **PerformanceService.js** - Memory and performance monitoring
  - **TimerService.js** - Auto-reload timer management
- **Utils/**
  - **Constants.js** - App constants, themes, and proxy presets
  - **Helpers.js** - Utility functions including grid calculations for 20 views
  - **ProxyPresets.js** - Pre-configured proxy server definitions

## Components and Interfaces

### Core State Interface

```typescript
interface ProxyConfig {
  type: 'preset' | 'custom';
  value: string;
  presetId?: string;
}

interface AutoReloadConfig {
  enabled: boolean;
  interval: number; // in minutes (1-10)
  remainingTime: number; // countdown in seconds
}

interface AppState {
  url: string;
  viewCount: number; // 1-20
  proxyConfigs: ProxyConfig[];
  isLoading: boolean[];
  errors: string[];
  autoReload: AutoReloadConfig;
  displayMode: 'mobile' | 'desktop';
  splashVisible: boolean;
  activeWebViews: Set<number>; // Track which WebViews are currently active
}

interface AppContextType {
  state: AppState;
  updateURL: (url: string) => void;
  updateViewCount: (count: number) => void;
  updateProxyConfig: (index: number, config: ProxyConfig) => void;
  updateAutoReload: (config: Partial<AutoReloadConfig>) => void;
  updateDisplayMode: (mode: 'mobile' | 'desktop') => void;
  loadURL: () => void;
  triggerReload: () => void;
  saveSettings: () => Promise<void>;
  loadSettings: () => Promise<void>;
  optimizePerformance: () => void;
}

interface WebViewPoolItem {
  id: string;
  webViewRef: React.RefObject<WebView>;
  isActive: boolean;
  lastUsed: number;
  memoryUsage: number;
}
```

### WebView Grid Component

**Purpose**: Manages the responsive grid layout of WebView instances

**Key Features**:
- Dynamic grid calculation based on view count
- Responsive layout using Flexbox
- Optimal aspect ratios for different screen sizes
- Smooth transitions when view count changes

**Grid Logic** (Extended for up to 20 views):
- 1 view: 1x1 (full screen)
- 2 views: 1x2 (vertical split)
- 3-4 views: 2x2 grid
- 5-6 views: 2x3 grid
- 7-9 views: 3x3 grid
- 10-12 views: 3x4 grid
- 13-16 views: 4x4 grid
- 17-20 views: 4x5 grid

**Performance Optimizations**:
- Lazy loading for views outside viewport
- WebView recycling for memory efficiency
- Automatic cleanup of inactive WebViews
- Progressive loading based on scroll position

### WebView Pool Manager

**Purpose**: Manages a pool of WebView instances for optimal memory usage and performance

**Key Features**:
- WebView instance recycling and reuse
- Memory usage monitoring and cleanup
- Lazy initialization of WebView instances
- Automatic garbage collection of unused instances

**Pool Management Strategy**:
```javascript
class WebViewPool {
  constructor(maxSize = 25) {
    this.pool = new Map();
    this.maxSize = maxSize;
    this.activeViews = new Set();
  }
  
  getWebView(id) {
    if (this.pool.has(id)) {
      return this.pool.get(id);
    }
    
    if (this.pool.size >= this.maxSize) {
      this.cleanupInactiveViews();
    }
    
    const webView = this.createWebView(id);
    this.pool.set(id, webView);
    return webView;
  }
  
  cleanupInactiveViews() {
    // Remove least recently used inactive WebViews
  }
}
```

### Enhanced Proxy WebView Component

**Purpose**: Individual WebView with proxy configuration, user agent switching, and performance monitoring

**Key Features**:
- Proxy header injection for HTTP requests
- Desktop/Mobile user agent switching
- Independent loading states with auto-reload support
- Error handling and retry mechanisms
- Memory usage monitoring
- Performance metrics collection

**Enhanced Implementation**:
```javascript
const ProxyWebView = ({ 
  url, 
  proxy, 
  displayMode, 
  autoReload, 
  onMemoryWarning,
  onPerformanceMetrics 
}) => {
  const userAgent = displayMode === 'desktop' 
    ? DESKTOP_USER_AGENT 
    : MOBILE_USER_AGENT;
    
  const proxyHeaders = proxy ? {
    'Proxy-Authorization': `Basic ${base64Encode(proxyCredentials)}`,
    'X-Proxy-Server': proxy.value
  } : {};
  
  // Auto-reload timer integration
  useEffect(() => {
    if (autoReload.enabled) {
      const timer = setInterval(() => {
        webViewRef.current?.reload();
      }, autoReload.interval * 60 * 1000);
      
      return () => clearInterval(timer);
    }
  }, [autoReload]);
  
  return (
    <WebView
      ref={webViewRef}
      source={{ uri: url, headers: proxyHeaders }}
      userAgent={userAgent}
      onMemoryWarning={onMemoryWarning}
      onLoadProgress={onPerformanceMetrics}
      // ... other props
    />
  );
};
```

### URL Input Component

**Purpose**: URL entry with validation and user feedback

**Validation Rules**:
- Must start with http:// or https://
- Valid domain format
- No malicious patterns
- Length limitations

### Splash Screen Component

**Purpose**: Professional loading screen with app initialization

**Key Features**:
- 2-second display duration with smooth transitions
- App logo and branding with dark theme
- Loading indicator with progress animation
- Background service initialization
- Smooth fade transition to main app

### Enhanced Settings Screen Components

**View Count Slider**:
- Range: 1-20 views (expanded from 10)
- Real-time preview of grid layout
- Smooth value changes with haptic feedback
- Performance warning for high view counts
- Memory usage indicator

**Enhanced Proxy Configuration List**:
- Dynamic list based on view count (up to 20)
- 5 pre-configured proxy options dropdown
- Custom proxy input fields
- Individual validation per proxy field
- Clear/reset functionality for all proxies
- Format examples and help text
- Proxy performance indicators

**Auto-Reload Settings**:
- Toggle switch for enabling/disabling auto-reload
- Time interval selector (1-10 minutes)
- Visual countdown timer display
- Reset timer button
- Performance impact warning

**Display Mode Toggle**:
- Desktop/Mobile mode switcher
- Real-time preview of user agent changes
- Impact explanation for each mode
- Default mobile mode setting

**Proxy Preset Selector**:
```javascript
const PROXY_PRESETS = [
  { id: 'us-east', name: 'US East Coast', value: 'proxy1.example.com:8080' },
  { id: 'us-west', name: 'US West Coast', value: 'proxy2.example.com:8080' },
  { id: 'eu-central', name: 'Europe Central', value: 'proxy3.example.com:8080' },
  { id: 'asia-pacific', name: 'Asia Pacific', value: 'proxy4.example.com:8080' },
  { id: 'global', name: 'Global Proxy', value: 'proxy5.example.com:8080' }
];
```

## Data Models

### Enhanced Configuration Model

```javascript
const defaultConfig = {
  url: 'https://www.example.com',
  viewCount: 1,
  proxyConfigs: Array(20).fill({ type: 'custom', value: '' }),
  theme: 'dark',
  autoReload: {
    enabled: true,
    interval: 3, // minutes
    remainingTime: 180 // seconds
  },
  displayMode: 'mobile',
  performanceSettings: {
    maxActiveViews: 10,
    memoryThreshold: 512, // MB
    enableLazyLoading: true
  },
  lastUpdated: null
};

const configSchema = {
  url: 'string',
  viewCount: 'number', // 1-20
  proxyConfigs: 'array', // Array of ProxyConfig objects
  theme: 'string',
  autoReload: {
    enabled: 'boolean',
    interval: 'number', // 1-10 minutes
    remainingTime: 'number'
  },
  displayMode: 'string', // 'mobile' | 'desktop'
  performanceSettings: {
    maxActiveViews: 'number',
    memoryThreshold: 'number',
    enableLazyLoading: 'boolean'
  },
  lastUpdated: 'date'
};
```

### Enhanced WebView State Model

```javascript
const webViewState = {
  id: 'string', // unique identifier
  url: 'string',
  proxy: 'ProxyConfig',
  displayMode: 'string', // 'mobile' | 'desktop'
  isLoading: 'boolean',
  isActive: 'boolean', // for lazy loading
  error: 'string|null',
  progress: 'number', // 0-1
  canGoBack: 'boolean',
  canGoForward: 'boolean',
  memoryUsage: 'number', // in MB
  lastReloadTime: 'date',
  performanceMetrics: {
    loadTime: 'number',
    renderTime: 'number',
    networkRequests: 'number'
  }
};

const autoReloadTimerState = {
  isActive: 'boolean',
  interval: 'number', // minutes
  remainingTime: 'number', // seconds
  lastTrigger: 'date',
  nextTrigger: 'date'
};
```

## Auto-Reload System

### Timer Service Architecture

**Purpose**: Manages automatic page refresh functionality across all WebViews

**Key Components**:
- Global timer service with configurable intervals
- Individual WebView reload coordination
- Visual countdown display
- Performance-aware reload scheduling

**Implementation Strategy**:
```javascript
class AutoReloadService {
  constructor() {
    this.timers = new Map();
    this.globalInterval = 3 * 60 * 1000; // 3 minutes default
  }
  
  startGlobalTimer(interval, onReload) {
    this.stopGlobalTimer();
    this.globalTimer = setInterval(() => {
      onReload();
      this.updateCountdown();
    }, interval * 60 * 1000);
  }
  
  updateCountdown() {
    // Update visual countdown in UI
  }
  
  pauseForPerformance() {
    // Pause reloads if memory usage is high
  }
}
```

### Performance-Aware Reloading

- Monitor memory usage before triggering reloads
- Stagger reloads to prevent simultaneous network requests
- Skip reloads for inactive/off-screen WebViews
- Implement exponential backoff for failed reloads

## Display Mode Management

### User Agent Switching

**Desktop Mode User Agents**:
```javascript
const DESKTOP_USER_AGENTS = {
  chrome: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
  firefox: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:89.0) Gecko/20100101 Firefox/89.0',
  safari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.1 Safari/605.1.15'
};

const MOBILE_USER_AGENTS = {
  ios: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 11; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.120 Mobile Safari/537.36'
};
```

**Mode Switching Logic**:
- Immediate application to all active WebViews
- Automatic page reload when mode changes
- Persistent mode setting across app sessions
- Visual indication of current mode in UI

## Performance Optimization Architecture

### WebView Pool Management

**Pool Strategy**:
- Maximum 25 WebView instances in pool
- Lazy initialization of WebView components
- Least Recently Used (LRU) cleanup algorithm
- Memory pressure monitoring and response

**Memory Management**:
```javascript
class PerformanceManager {
  constructor() {
    this.memoryThreshold = 512; // MB
    this.maxActiveViews = 10;
    this.cleanupInterval = 30000; // 30 seconds
  }
  
  monitorMemoryUsage() {
    const usage = this.getCurrentMemoryUsage();
    if (usage > this.memoryThreshold) {
      this.triggerCleanup();
    }
  }
  
  triggerCleanup() {
    // Deactivate least important WebViews
    // Force garbage collection
    // Reduce active view count temporarily
  }
}
```

### Lazy Loading Strategy

**Implementation**:
- Load only visible WebViews initially
- Progressive loading based on scroll position
- Placeholder components for off-screen views
- Smooth transitions when views become active

**Viewport Detection**:
```javascript
const useViewportDetection = (viewIndex, gridDimensions) => {
  const [isVisible, setIsVisible] = useState(false);
  
  useEffect(() => {
    const checkVisibility = () => {
      const viewPosition = calculateViewPosition(viewIndex, gridDimensions);
      const isInViewport = isViewInViewport(viewPosition);
      setIsVisible(isInViewport);
    };
    
    checkVisibility();
    // Add scroll listeners for dynamic visibility
  }, [viewIndex, gridDimensions]);
  
  return isVisible;
};
```

## Error Handling

### Error Categories

1. **Network Errors**
   - Connection timeouts
   - DNS resolution failures
   - Proxy connection issues
   - SSL certificate problems
   - Auto-reload failures

2. **Validation Errors**
   - Invalid URL formats
   - Malformed proxy addresses
   - Out-of-range view counts (1-20)
   - Invalid auto-reload intervals

3. **Storage Errors**
   - AsyncStorage failures
   - Data corruption
   - Insufficient storage space
   - Settings migration failures

4. **WebView Errors**
   - Page load failures
   - JavaScript errors
   - Memory issues
   - User agent switching failures

5. **Performance Errors**
   - Memory threshold exceeded
   - Too many active WebViews
   - WebView pool exhaustion
   - Lazy loading failures

6. **Timer Errors**
   - Auto-reload timer failures
   - Countdown synchronization issues
   - Timer cleanup failures

### Error Handling Strategy

```javascript
const errorHandler = {
  network: (error, webViewId) => {
    // Show retry button for specific WebView
    // Log error details
    // Provide user-friendly message
  },
  
  validation: (error, field) => {
    // Show inline validation message
    // Prevent form submission
    // Highlight problematic field
  },
  
  storage: (error) => {
    // Fallback to in-memory state
    // Show warning to user
    // Attempt recovery on next launch
  },
  
  webview: (error, webViewId) => {
    // Show error page in specific WebView
    // Provide reload option
    // Log for debugging
  }
};
```

## Testing Strategy

### Unit Testing

**Components to Test**:
- URL validation functions
- Proxy configuration parsing
- Grid layout calculations
- State management actions
- Storage service operations

**Testing Framework**: Jest with React Native Testing Library

**Key Test Cases**:
- URL validation with various formats
- Proxy string parsing and validation
- Grid layout calculations for different view counts
- AsyncStorage operations with error scenarios
- State updates and context propagation

### Integration Testing

**Scenarios**:
- Complete user flow from URL entry to WebView loading
- Settings persistence across app restarts
- Navigation between screens with state preservation
- Multiple WebView loading with different proxy configurations

### Performance Testing

**Metrics to Monitor**:
- Memory usage with multiple WebViews
- CPU usage during simultaneous loading
- Network request efficiency
- UI responsiveness during heavy operations

**Performance Optimizations**:
- WebView recycling for large view counts
- Lazy loading of off-screen WebViews
- Debounced user input handling
- Efficient re-rendering strategies

## UI/UX Design Specifications

### Dark Theme Color Palette

```javascript
const theme = {
  colors: {
    background: '#121212',
    surface: '#1E1E1E',
    primary: '#BB86FC',
    secondary: '#03DAC6',
    text: '#FFFFFF',
    textSecondary: '#B3B3B3',
    error: '#CF6679',
    success: '#4CAF50',
    warning: '#FF9800',
    border: '#333333'
  },
  
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32
  },
  
  typography: {
    h1: { fontSize: 24, fontWeight: 'bold' },
    h2: { fontSize: 20, fontWeight: '600' },
    body: { fontSize: 16, fontWeight: 'normal' },
    caption: { fontSize: 14, fontWeight: 'normal' }
  }
};
```

### Layout Specifications

**Splash Screen Layout**:
- Full screen overlay with dark theme background
- Centered app logo: 120px x 120px
- App name: 24px font size, positioned below logo
- Loading spinner: 40px diameter, positioned at bottom third
- 2-second display duration with fade transitions

**Enhanced Browser Screen Layout**:
- Header: 60px height with URL input and load button
- Auto-reload timer: 30px height bar with countdown display
- Navigation icon: 24px, positioned top-right
- WebView grid: Remaining space with 4px padding (reduced for more views)
- Loading indicators: Centered overlay on each WebView
- Performance indicator: Small memory usage badge per WebView

**Enhanced Settings Screen Layout**:
- Header: 60px with title and save button
- View count section: 80px height with performance warning
- Auto-reload section: 100px height with timer controls
- Display mode section: 60px height with toggle switch
- Proxy configuration: Scrollable list with 80px per item (includes preset dropdown)
- Performance settings: 120px collapsible section
- Disclaimer: Fixed bottom section, 140px height (expanded)

**Responsive Breakpoints**:
- Small screens (<375px width): Single column layouts
- Medium screens (375-768px): Standard mobile layouts
- Large screens (>768px): Tablet-optimized layouts

### Animation and Transitions

**Screen Transitions**:
- Slide animation between Browser and Settings screens
- Duration: 300ms with easeInOut timing

**WebView Grid Transitions**:
- Smooth layout changes when view count updates
- Fade in/out for appearing/disappearing WebViews
- Duration: 250ms

**Loading States**:
- Skeleton loading for WebView content
- Progress indicators with smooth animations
- Pulse effect for loading states

## Security Considerations

### Proxy Security

- Validate proxy URLs to prevent injection attacks
- Sanitize proxy credentials
- Implement timeout mechanisms
- Log proxy connection attempts for debugging

### WebView Security

- Disable JavaScript injection capabilities
- Implement content security policies
- Sanitize URLs before loading
- Handle mixed content scenarios

### Data Storage Security

- Encrypt sensitive proxy credentials
- Validate data integrity on load
- Implement secure key storage for credentials
- Clear sensitive data on app uninstall

## Enhanced Performance Optimization

### Advanced Memory Management

- **WebView Pool System**: Maintain pool of 25 reusable WebView instances
- **Lazy Loading**: Load only visible WebViews (viewport-based)
- **Memory Monitoring**: Real-time memory usage tracking with 512MB threshold
- **Automatic Cleanup**: LRU-based cleanup of inactive WebViews
- **Memory Pressure Response**: Automatic view count reduction under pressure
- **Garbage Collection**: Forced cleanup during low-memory conditions

### Network Optimization

- **Staggered Loading**: Prevent simultaneous network requests across 20 views
- **Request Deduplication**: Cache identical requests across WebViews
- **Proxy Connection Pooling**: Reuse proxy connections efficiently
- **Auto-reload Optimization**: Skip reloads for inactive/off-screen views
- **Retry Mechanisms**: Exponential backoff for failed requests
- **Bandwidth Management**: Prioritize visible WebView network requests

### Rendering Optimization

- **Virtual Scrolling**: Use FlatList for large proxy configuration lists
- **Component Memoization**: React.memo for all pure components
- **State Management**: Minimize re-renders through optimized context updates
- **Progressive Rendering**: Render WebViews progressively based on priority
- **Animation Optimization**: Use native driver for smooth transitions
- **Layout Caching**: Cache grid calculations for different view counts

### Performance Monitoring

```javascript
const PerformanceMetrics = {
  memoryUsage: 'number', // Current memory usage in MB
  activeWebViews: 'number', // Number of currently active WebViews
  loadTimes: 'array', // Load times for each WebView
  networkRequests: 'number', // Total network requests per minute
  renderTime: 'number', // Time to render grid layout
  autoReloadEfficiency: 'number' // Percentage of successful auto-reloads
};
```

### Scalability Considerations

- **Dynamic View Limits**: Adjust max views based on device capabilities
- **Performance Warnings**: Alert users when approaching performance limits
- **Graceful Degradation**: Reduce features under performance constraints
- **Device-Specific Optimization**: Different strategies for different device tiers