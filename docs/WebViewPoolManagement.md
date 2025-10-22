# WebView Pool Management System

This document explains the WebView pool management system implemented for the Multi View App, which provides efficient memory usage and performance optimization for up to 20 concurrent WebViews.

## Overview

The WebView pool management system consists of several key components:

1. **WebViewPoolService** - Core pool management with LRU cleanup
2. **PooledWebView** - Enhanced WebView component with pool integration
3. **PooledWebViewGrid** - Grid layout with lazy loading and pool management
4. **useLazyWebView** - Hook for lazy loading WebView instances

## Key Features

### 1. WebView Instance Recycling
- Reuses WebView instances to reduce memory overhead
- Maintains a pool of up to 25 WebView instances
- Implements LRU (Least Recently Used) cleanup algorithm

### 2. Memory Management
- Monitors memory usage per WebView instance
- Automatic cleanup when memory threshold (512MB) is exceeded
- Performance metrics tracking and reporting

### 3. Lazy Loading
- Only loads WebViews that are visible in the viewport
- Reduces initial memory footprint
- Smooth scrolling with preload buffer

### 4. Performance Optimization
- Viewport-based activation/deactivation
- Staggered loading to prevent simultaneous network requests
- Memory pressure response with automatic view reduction

## Usage Examples

### Basic WebView Pool Service

```typescript
import { webViewPool } from '../services/WebViewPoolService';

// Get or create a WebView instance
const webViewItem = webViewPool.getWebView('my-webview-1');

// Update WebView configuration
webViewPool.updateWebViewConfig('my-webview-1', {
  url: 'https://example.com',
  proxy: 'proxy.example.com:8080',
  displayMode: 'desktop'
});

// Release WebView when not needed
webViewPool.releaseWebView('my-webview-1');

// Get performance metrics
const metrics = webViewPool.getPerformanceMetrics();
console.log('Pool size:', metrics.totalPoolSize);
console.log('Memory usage:', metrics.memoryUsage, 'MB');
```

### Using PooledWebView Component

```typescript
import PooledWebView from '../components/PooledWebView';

const MyComponent = () => {
  return (
    <PooledWebView
      id="webview-1"
      url="https://example.com"
      proxy="proxy.example.com:8080"
      displayMode="desktop"
      isVisible={true}
      enablePooling={true}
      onLoadStart={(id) => console.log('Loading started:', id)}
      onLoadEnd={(id) => console.log('Loading finished:', id)}
      onError={(id, error) => console.log('Error:', id, error)}
      onMemoryWarning={(id, usage) => console.log('Memory warning:', id, usage)}
    />
  );
};
```

### Using PooledWebViewGrid

```typescript
import PooledWebViewGrid from '../components/PooledWebViewGrid';

const GridComponent = () => {
  return (
    <PooledWebViewGrid
      viewCount={9}
      url="https://example.com"
      proxyConfigs={['proxy1.com:8080', 'proxy2.com:8080', '']}
      displayMode="mobile"
      enableLazyLoading={true}
      enablePooling={true}
      onLoadStart={(index) => console.log('WebView', index, 'started loading')}
      onLoadEnd={(index) => console.log('WebView', index, 'finished loading')}
      onError={(index, error) => console.log('WebView', index, 'error:', error)}
      onMemoryWarning={(index, usage) => console.log('Memory warning:', index, usage)}
      onPerformanceUpdate={(metrics) => console.log('Performance:', metrics)}
    />
  );
};
```

### Using Lazy Loading Hook

```typescript
import { useLazyWebView } from '../hooks/useLazyWebView';

const LazyWebViewComponent = ({ index, scrollY, viewportHeight }) => {
  const {
    webViewItem,
    isVisible,
    shouldRender,
    activate,
    deactivate
  } = useLazyWebView({
    id: `webview-${index}`,
    url: 'https://example.com',
    proxy: 'proxy.example.com:8080',
    displayMode: 'mobile',
    viewportInfo: {
      scrollY,
      viewportHeight,
      itemHeight: 200,
      itemIndex: index
    },
    enableLazyLoading: true
  });

  if (!shouldRender) {
    return <PlaceholderView />;
  }

  return (
    <PooledWebView
      id={`webview-${index}`}
      url="https://example.com"
      isVisible={isVisible}
      enablePooling={true}
    />
  );
};
```

## Configuration Options

### WebViewPoolService Configuration

```typescript
const poolConfig = {
  maxPoolSize: 25,        // Maximum number of WebView instances in pool
  memoryThreshold: 512,   // Memory threshold in MB
  cleanupInterval: 30000, // Cleanup interval in milliseconds
  maxInactiveTime: 300000 // Maximum inactive time before cleanup (5 minutes)
};

const customPool = new WebViewPoolService(poolConfig);
```

### Performance Settings

```typescript
const performanceSettings = {
  maxActiveViews: 10,           // Maximum active WebViews
  memoryThreshold: 512,         // Memory threshold in MB
  enableLazyLoading: true,      // Enable lazy loading
  enableWebViewPooling: true    // Enable WebView pooling
};
```

## Performance Metrics

The system provides comprehensive performance metrics:

```typescript
interface PoolPerformanceMetrics {
  totalPoolSize: number;      // Total WebViews in pool
  activeInstances: number;    // Currently active WebViews
  inactiveInstances: number;  // Inactive WebViews
  memoryUsage: number;        // Total memory usage in MB
  cleanupCount: number;       // Number of cleanups performed
  reuseCount: number;         // Number of WebView reuses
}
```

## Memory Management

### Automatic Cleanup Triggers

1. **Pool Size Limit**: When pool exceeds `maxPoolSize`
2. **Memory Threshold**: When total memory usage exceeds `memoryThreshold`
3. **Inactive Time**: When WebViews are inactive for more than `maxInactiveTime`
4. **Manual Cleanup**: Via `forceCleanup()` method

### LRU Algorithm

The system uses a Least Recently Used (LRU) algorithm for cleanup:

1. Sorts inactive WebViews by last used time
2. Removes oldest unused WebViews first
3. Continues until pool size is within limits

### Memory Pressure Response

When memory usage is high:

1. Deactivates off-screen WebViews
2. Reduces the number of active WebViews
3. Forces garbage collection of unused instances
4. Shows memory warnings to users

## Integration with Existing Code

The pool management system is designed to be backward compatible:

```typescript
// In BrowserScreen.tsx
{performanceSettings.enableWebViewPooling ? (
  <PooledWebViewGrid
    // ... pooled grid props
  />
) : (
  <WebViewGrid
    // ... standard grid props
  />
)}
```

## Best Practices

### 1. Enable Pooling for High View Counts
- Use pooling when `viewCount > 5`
- Disable for simple use cases to reduce complexity

### 2. Configure Memory Thresholds
- Set appropriate memory limits based on device capabilities
- Monitor memory usage in production

### 3. Use Lazy Loading
- Always enable lazy loading for grids with more than 6 WebViews
- Adjust preload buffer based on scroll performance

### 4. Monitor Performance
- Implement performance update callbacks
- Log metrics in development mode
- Set up alerts for memory warnings

### 5. Handle Memory Warnings
- Show user notifications for high memory usage
- Provide options to reduce view count
- Implement graceful degradation

## Troubleshooting

### Common Issues

1. **Memory Leaks**: Ensure WebViews are properly released
2. **Performance Issues**: Check if lazy loading is enabled
3. **Pool Exhaustion**: Increase `maxPoolSize` or reduce `viewCount`
4. **Cleanup Too Aggressive**: Increase `maxInactiveTime`

### Debug Information

Enable debug logging:

```typescript
// In development mode
if (__DEV__) {
  const metrics = webViewPool.getPerformanceMetrics();
  console.log('Pool metrics:', metrics);
}
```

## Testing

The system includes comprehensive tests:

```bash
npm test -- --testPathPatterns=WebViewPoolService.test.ts
```

Test coverage includes:
- WebView creation and reuse
- Memory management
- LRU cleanup algorithm
- Lazy loading functionality
- Performance metrics tracking

## Future Enhancements

Potential improvements:
1. Native memory monitoring integration
2. Adaptive pool sizing based on device capabilities
3. WebView preloading for common URLs
4. Advanced caching strategies
5. Background WebView processing