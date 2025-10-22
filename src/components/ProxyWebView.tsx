import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { WebView } from 'react-native-webview';
import type { WebViewNavigationEvent, WebViewErrorEvent } from 'react-native-webview/lib/WebViewTypes';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme, USER_AGENTS } from '../utils/constants';
import { WebViewState, AutoReloadConfig } from '../utils/types';
import { NetworkUtils } from '../utils/networkUtils';
import { ValidationService } from '../services/ValidationService';
import { ProxyConfig } from '../utils/types';
import { usePerformanceManagement } from '../context/AppContext';

interface ProxyWebViewProps {
  id: string;
  url: string;
  proxy?: ProxyConfig;
  displayMode?: 'mobile' | 'desktop';
  autoReload?: AutoReloadConfig;
  onLoadStart?: (id: string) => void;
  onLoadEnd?: (id: string) => void;
  onError?: (id: string, error: string) => void;
  onProgress?: (id: string, progress: number) => void;
  onMemoryWarning?: (id: string) => void;
  onPerformanceMetrics?: (id: string, metrics: any) => void;
  style?: any;
  shouldLoad?: boolean; // New prop to control when to actually load the URL
}

const ProxyWebView: React.FC<ProxyWebViewProps> = ({
  id,
  url,
  proxy,
  displayMode = 'mobile',
  autoReload,
  onLoadStart,
  onLoadEnd,
  onError,
  onProgress,
  onMemoryWarning,
  onPerformanceMetrics,
  style,
  shouldLoad = true, // Default to true for backward compatibility
}) => {
  const webViewRef = useRef<WebView>(null);
  const [previousDisplayMode, setPreviousDisplayMode] = useState<'mobile' | 'desktop'>(displayMode);
  const [memoryUsage, setMemoryUsage] = useState<number>(0);
  const [performanceMetrics, setPerformanceMetrics] = useState({
    loadTime: 0,
    renderTime: 0,
    networkRequests: 0,
    errorCount: 0,
    lastReloadTime: null as Date | null,
  });
  const autoReloadTimerRef = useRef<NodeJS.Timeout | null>(null);
  const loadStartTimeRef = useRef<number>(0);
  const renderStartTimeRef = useRef<number>(0);
  
  // Performance management integration
  const { updateWebViewMetrics, removeWebViewMetrics } = usePerformanceManagement();
  
  // Track the actual URL to load (separate from the input URL)
  const [loadedUrl, setLoadedUrl] = useState<string>('');
  
  // Local WebView state management
  const [webViewState, setWebViewState] = useState<WebViewState>({
    id,
    url,
    proxy: proxy?.value || '',
    isLoading: false,
    error: null,
    progress: 0,
    canGoBack: false,
    canGoForward: false,
  });

  // Update state helper
  const updateWebViewState = useCallback((updates: Partial<WebViewState>) => {
    setWebViewState(prev => ({ ...prev, ...updates }));
  }, []);

  // Only update the loaded URL when shouldLoad is true
  useEffect(() => {
    if (shouldLoad && url && url.trim().length > 0) {
      setLoadedUrl(url);
    }
  }, [shouldLoad, url]);

  // Get user agent based on display mode
  const getUserAgent = useCallback(() => {
    if (displayMode === 'desktop') {
      return USER_AGENTS.desktop.chrome;
    } else {
      return USER_AGENTS.mobile.android;
    }
  }, [displayMode]);

  // Handle display mode changes - automatically reload WebView
  useEffect(() => {
    if (previousDisplayMode !== displayMode && webViewRef.current && url) {
      console.log(`WebView ${id} display mode changed from ${previousDisplayMode} to ${displayMode}, reloading...`);
      
      // Update state to show loading
      updateWebViewState({
        isLoading: true,
        error: null,
        progress: 0,
      });
      
      // Reload the WebView with new user agent
      webViewRef.current.reload();
      setPreviousDisplayMode(displayMode);
    }
  }, [displayMode, previousDisplayMode, id, url, updateWebViewState]);

  // Auto-reload functionality
  useEffect(() => {
    // Clear existing timer
    if (autoReloadTimerRef.current) {
      clearInterval(autoReloadTimerRef.current);
      autoReloadTimerRef.current = null;
    }

    // Set up auto-reload if enabled
    if (autoReload?.enabled && autoReload.interval > 0 && url && webViewRef.current) {
      const intervalMs = autoReload.interval * 60 * 1000; // Convert minutes to milliseconds
      
      autoReloadTimerRef.current = setInterval(() => {
        if (webViewRef.current && !webViewState.isLoading) {
          console.log(`WebView ${id} auto-reloading after ${autoReload.interval} minutes`);
          
          // Update performance metrics
          setPerformanceMetrics(prev => ({
            ...prev,
            lastReloadTime: new Date(),
          }));
          
          // Update state to show loading
          updateWebViewState({
            isLoading: true,
            error: null,
            progress: 0,
          });
          
          // Trigger reload
          webViewRef.current.reload();
        }
      }, intervalMs);

      console.log(`WebView ${id} auto-reload enabled with ${autoReload.interval} minute interval`);
    }

    // Cleanup on unmount or when auto-reload changes
    return () => {
      if (autoReloadTimerRef.current) {
        clearInterval(autoReloadTimerRef.current);
        autoReloadTimerRef.current = null;
      }
    };
  }, [autoReload?.enabled, autoReload?.interval, id, url, webViewState.isLoading, updateWebViewState]);

  // Memory monitoring effect
  useEffect(() => {
    const monitorMemory = () => {
      // Simulate memory usage calculation (in a real app, this would use native modules)
      // For now, we'll estimate based on WebView state and activity
      let estimatedMemory = 50; // Base memory usage in MB
      
      if (webViewState.isLoading) {
        estimatedMemory += 20; // Loading adds memory usage
      }
      
      if (webViewState.progress > 0) {
        estimatedMemory += webViewState.progress * 30; // Content adds memory
      }
      
      if (proxy?.value) {
        estimatedMemory += 10; // Proxy adds some overhead
      }
      
      // Add some randomness to simulate real memory fluctuations
      estimatedMemory += Math.random() * 20 - 10;
      estimatedMemory = Math.max(30, Math.min(200, estimatedMemory)); // Clamp between 30-200MB
      
      setMemoryUsage(estimatedMemory);
      
      // Trigger memory warning if usage is high
      if (estimatedMemory > 150 && onMemoryWarning) {
        onMemoryWarning(id);
      }
    };

    // Monitor memory every 5 seconds
    const memoryTimer = setInterval(monitorMemory, 5000);
    
    // Initial memory check
    monitorMemory();

    return () => clearInterval(memoryTimer);
  }, [id, webViewState.isLoading, webViewState.progress, proxy?.value, onMemoryWarning]);

  // Cleanup effect for performance metrics
  useEffect(() => {
    return () => {
      // Remove WebView metrics when component unmounts
      removeWebViewMetrics(id);
    };
  }, [id, removeWebViewMetrics]);

  // Performance metrics collection
  const collectPerformanceMetrics = useCallback(() => {
    const metrics = {
      id,
      loadTime: performanceMetrics.loadTime,
      memoryUsage,
      renderTime: performanceMetrics.renderTime,
      networkRequests: performanceMetrics.networkRequests,
      errorCount: performanceMetrics.errorCount,
      isActive: !webViewState.error && !webViewState.isLoading,
    };

    // Update PerformanceManager with WebView metrics
    updateWebViewMetrics(id, metrics);

    // Also call the original callback if provided
    if (onPerformanceMetrics) {
      onPerformanceMetrics(id, {
        ...metrics,
        webViewId: id,
        url: webViewState.url,
        proxy: proxy?.value || null,
        displayMode,
        timestamp: new Date(),
      });
    }
  }, [
    id, 
    performanceMetrics, 
    memoryUsage, 
    webViewState.error, 
    webViewState.isLoading, 
    webViewState.url, 
    proxy?.value, 
    displayMode, 
    updateWebViewMetrics, 
    onPerformanceMetrics
  ]);

  // Handle load start
  const handleLoadStart = useCallback((event: WebViewNavigationEvent) => {
    const { nativeEvent } = event;
    
    // Record load start time for performance metrics
    loadStartTimeRef.current = Date.now();
    renderStartTimeRef.current = Date.now();
    
    updateWebViewState({
      isLoading: true,
      error: null,
      progress: 0,
      canGoBack: nativeEvent.canGoBack,
      canGoForward: nativeEvent.canGoForward,
    });
    
    // Update performance metrics
    setPerformanceMetrics(prev => ({
      ...prev,
      networkRequests: prev.networkRequests + 1,
    }));
    
    onLoadStart?.(id);
  }, [id, onLoadStart, updateWebViewState]);

  // Handle load end
  const handleLoadEnd = useCallback((event: WebViewNavigationEvent | WebViewErrorEvent) => {
    const { nativeEvent } = event;
    
    // Calculate load time for performance metrics
    const loadTime = loadStartTimeRef.current > 0 ? Date.now() - loadStartTimeRef.current : 0;
    const renderTime = renderStartTimeRef.current > 0 ? Date.now() - renderStartTimeRef.current : 0;
    
    // Check if this is a navigation event (has canGoBack/canGoForward)
    if ('canGoBack' in nativeEvent) {
      updateWebViewState({
        isLoading: false,
        progress: 1,
        canGoBack: nativeEvent.canGoBack,
        canGoForward: nativeEvent.canGoForward,
      });
    } else {
      // This is an error event
      updateWebViewState({
        isLoading: false,
        progress: 0,
      });
    }
    
    // Update performance metrics
    setPerformanceMetrics(prev => ({
      ...prev,
      loadTime,
      renderTime,
    }));
    
    // Collect and report performance metrics
    setTimeout(collectPerformanceMetrics, 100); // Small delay to ensure state is updated
    
    onLoadEnd?.(id);
  }, [id, onLoadEnd, updateWebViewState, collectPerformanceMetrics]);

  // Handle load progress
  const handleLoadProgress = useCallback(({ nativeEvent }: { nativeEvent: { progress: number } }) => {
    const progress = nativeEvent.progress;
    updateWebViewState({ progress });
    onProgress?.(id, progress);
  }, [id, onProgress, updateWebViewState]);

  // Handle WebView errors
  const handleError = useCallback((event: WebViewErrorEvent) => {
    const { nativeEvent } = event;
    const rawError = nativeEvent.description || 'Failed to load page';
    
    // Use NetworkUtils for better error messages
    const errorMessage = NetworkUtils.getNetworkErrorMessage(rawError);
    
    // Update performance metrics with error count
    setPerformanceMetrics(prev => ({
      ...prev,
      errorCount: prev.errorCount + 1,
    }));
    
    updateWebViewState({
      isLoading: false,
      error: errorMessage,
      progress: 0,
    });
    
    // Collect performance metrics after error
    setTimeout(collectPerformanceMetrics, 100);
    
    onError?.(id, errorMessage);
  }, [id, onError, updateWebViewState, collectPerformanceMetrics]);

  // Handle HTTP errors
  const handleHttpError = useCallback((event: any) => {
    const { nativeEvent } = event;
    let errorMessage = `HTTP Error: ${nativeEvent.statusCode || nativeEvent.code || 'Unknown'}`;
    
    // Provide more specific error messages based on status code
    const statusCode = nativeEvent.statusCode;
    if (statusCode === 404) {
      errorMessage = 'Website not found (404). Please check the URL and try again.';
    } else if (statusCode === 403) {
      errorMessage = 'Access forbidden (403). This website may block WebViews.';
    } else if (statusCode === 500) {
      errorMessage = 'Server error (500). The website is experiencing issues.';
    } else if (statusCode >= 400 && statusCode < 500) {
      errorMessage = `Client error (${statusCode}). Please check the URL.`;
    } else if (statusCode >= 500) {
      errorMessage = `Server error (${statusCode}). The website is down.`;
    }
    
    // Update performance metrics with error count
    setPerformanceMetrics(prev => ({
      ...prev,
      errorCount: prev.errorCount + 1,
    }));
    
    updateWebViewState({
      error: errorMessage,
      isLoading: false,
    });
    
    // Collect performance metrics after HTTP error
    setTimeout(collectPerformanceMetrics, 100);
    
    onError?.(id, errorMessage);
  }, [id, onError, updateWebViewState, collectPerformanceMetrics]);

  // Prepare proxy headers and configuration
  const getProxyHeaders = useCallback(() => {
    if (!proxy || !proxy.value) return {};

    // Note: Direct proxy support in React Native WebView is limited
    // This implementation provides proxy headers that may work with some proxy setups
    // For full proxy support, a native module or server-side proxy would be needed
    try {
      const proxyUrl = new URL(proxy.value);
      return {
        'X-Proxy-Server': proxy.value,
        'X-Proxy-Type': proxy.type,
        ...(proxy.presetId && { 'X-Proxy-Preset': proxy.presetId }),
        'X-Forwarded-For': 'client-ip',
        'X-Real-IP': 'client-ip',
        // Add basic auth if proxy URL contains credentials
        ...(proxyUrl.username && proxyUrl.password ? {
          'Proxy-Authorization': `Basic ${btoa(`${proxyUrl.username}:${proxyUrl.password}`)}`
        } : {}),
      };
    } catch (error) {
      console.warn(`Invalid proxy URL: ${proxy.value}`, error);
      return {};
    }
  }, [proxy]);

  // Handle request modification for proxy support
  const handleShouldStartLoadWithRequest = useCallback((request: any) => {
    // Allow all requests for now
    // In a production app, you might want to implement additional filtering
    return true;
  }, []);

  // Retry loading the current URL
  const handleRetry = useCallback(() => {
    if (webViewRef.current) {
      updateWebViewState({
        error: null,
        isLoading: true,
        progress: 0,
      });
      webViewRef.current.reload();
    }
  }, [updateWebViewState]);

  // Render loading indicator
  const renderLoadingIndicator = () => {
    if (!webViewState.isLoading) return null;

    return (
      <View style={styles.loadingContainer}>
        <View style={styles.loadingContent}>
          <ActivityIndicator 
            size="large" 
            color={theme.colors.primary} 
          />
          <View style={styles.loadingInfo}>
            <Icon name="language" size={20} color={theme.colors.primary} />
            <Text style={styles.loadingText}>
              Loading... {Math.round(webViewState.progress * 100)}%
            </Text>
          </View>
          
          {/* Display mode indicator */}
          <View style={styles.displayModeInfo}>
            <Icon 
              name={displayMode === 'desktop' ? "desktop-windows" : "smartphone"} 
              size={16} 
              color={theme.colors.secondary} 
            />
            <Text style={styles.displayModeText}>
              {displayMode === 'desktop' ? 'Desktop View' : 'Mobile View'}
            </Text>
          </View>
          
          {/* Memory usage indicator */}
          <View style={styles.memoryInfo}>
            <Icon 
              name="memory" 
              size={16} 
              color={memoryUsage > 150 ? theme.colors.warning : theme.colors.textSecondary} 
            />
            <Text style={[
              styles.memoryText,
              { color: memoryUsage > 150 ? theme.colors.warning : theme.colors.textSecondary }
            ]}>
              Memory: {Math.round(memoryUsage)}MB
            </Text>
          </View>
          
          {/* Auto-reload indicator */}
          {autoReload?.enabled && (
            <View style={styles.autoReloadInfo}>
              <Icon name="refresh" size={16} color={theme.colors.primary} />
              <Text style={styles.autoReloadText}>
                Auto-reload: {autoReload.interval}min
              </Text>
            </View>
          )}
          
          {proxy && (
            <View style={styles.proxyInfo}>
              <Icon name="vpn-lock" size={16} color={theme.colors.textSecondary} />
              <Text style={styles.proxyText}>
                Via proxy: {proxy?.value || 'None'}
              </Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  // Render error state
  const renderError = () => {
    if (!webViewState.error) return null;

    return (
      <View style={styles.errorContainer}>
        <Icon name="error-outline" size={48} color={theme.colors.error} style={styles.errorIcon} />
        <Text style={styles.errorTitle}>Failed to Load</Text>
        <Text style={styles.errorMessage}>{webViewState.error}</Text>
        
        {/* Show URL that failed */}
        <View style={styles.failedUrlContainer}>
          <Icon name="link-off" size={16} color={theme.colors.textSecondary} />
          <Text style={styles.failedUrlText}>
            Failed: {normalizedUrl}
          </Text>
        </View>
        
        {proxy && (
          <View style={styles.proxyErrorContainer}>
            <Icon name="vpn-lock" size={16} color={theme.colors.textSecondary} />
            <Text style={styles.proxyErrorText}>
              Proxy: {proxy?.value || 'None'}
            </Text>
          </View>
        )}
        
        {/* Suggest alternatives for common errors */}
        {(webViewState.error.includes('404') || webViewState.error.includes('not found') || normalizedUrl.includes('kabhishek18.com')) && (
          <View style={styles.suggestionContainer}>
            <Text style={styles.suggestionTitle}>Try these working websites instead:</Text>
            <Text style={styles.suggestionText}>• google.com - Search engine</Text>
            <Text style={styles.suggestionText}>• youtube.com - Video platform</Text>
            <Text style={styles.suggestionText}>• github.com - Code repository</Text>
            <Text style={styles.suggestionText}>• stackoverflow.com - Developer Q&A</Text>
            <Text style={styles.suggestionText}>• wikipedia.org - Encyclopedia</Text>
          </View>
        )}
        
        <TouchableOpacity 
          style={styles.retryButton} 
          onPress={handleRetry}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Retry loading"
          hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
        >
          <Icon name="refresh" size={20} color={theme.colors.text} />
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  };

  // Don't render WebView if no URL is provided
  if (!url || url.trim().length === 0) {
    return (
      <View style={[styles.container, style]}>
        <View style={styles.emptyContainer}>
          <Icon name="link-off" size={48} color={theme.colors.textSecondary} style={styles.emptyIcon} />
          <Text style={styles.emptyText}>No URL provided</Text>
          <Text style={styles.emptySubText}>Enter a URL to start browsing</Text>
        </View>
      </View>
    );
  }

  // Normalize and validate URL before loading
  const normalizedUrl = ValidationService.normalizeUrl(loadedUrl);
  console.log(`WebView ${id} loading URL: ${normalizedUrl}`);

  // Render memory usage badge
  const renderMemoryBadge = () => {
    const isHighMemory = memoryUsage > 150;
    const isWarningMemory = memoryUsage > 100;
    
    return (
      <View style={[
        styles.memoryBadge,
        isHighMemory ? styles.memoryBadgeHigh : 
        isWarningMemory ? styles.memoryBadgeWarning : styles.memoryBadgeNormal
      ]}>
        <Icon 
          name="memory" 
          size={12} 
          color={isHighMemory ? theme.colors.error : 
                 isWarningMemory ? theme.colors.warning : theme.colors.textSecondary} 
        />
        <Text style={[
          styles.memoryBadgeText,
          { color: isHighMemory ? theme.colors.error : 
                   isWarningMemory ? theme.colors.warning : theme.colors.textSecondary }
        ]}>
          {Math.round(memoryUsage)}MB
        </Text>
      </View>
    );
  };

  return (
    <View style={[styles.container, style]}>
      {webViewState.error ? (
        renderError()
      ) : !loadedUrl || loadedUrl.trim().length === 0 ? (
        // Show placeholder when no URL is loaded
        <View style={styles.placeholderContainer}>
          <Icon name="language" size={48} color={theme.colors.textSecondary} />
          <Text style={styles.placeholderText}>Enter a URL to start browsing</Text>
        </View>
      ) : (
        <>
          <WebView
            ref={webViewRef}
            source={{ 
              uri: normalizedUrl,
              headers: {
                ...getProxyHeaders(),
                'User-Agent': getUserAgent(),
              },
            }}
            style={styles.webView}
            onLoadStart={handleLoadStart}
            onLoadEnd={handleLoadEnd}
            onLoadProgress={handleLoadProgress}
            onError={handleError}
            onHttpError={handleHttpError}
            onShouldStartLoadWithRequest={handleShouldStartLoadWithRequest}
            startInLoadingState={true}
            scalesPageToFit={displayMode === 'desktop'}
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            allowsBackForwardNavigationGestures={false}
            // Security settings
            javaScriptEnabled={true}
            domStorageEnabled={true}
            allowsInlineMediaPlayback={true}
            mediaPlaybackRequiresUserAction={false}
            // Performance settings
            cacheEnabled={true}
            incognito={false}
            // Network settings
            mixedContentMode="compatibility"
            thirdPartyCookiesEnabled={true}
            // Dynamic user agent based on display mode
            userAgent={getUserAgent()}
          />
          {renderLoadingIndicator()}
          {renderMemoryBadge()}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.sm,
    overflow: 'hidden',
  },
  placeholderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    gap: theme.spacing.md,
  },
  placeholderText: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  webView: {
    flex: 1,
    backgroundColor: theme.colors.surface,
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(18, 18, 18, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  loadingContent: {
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.md,
    ...theme.elevation.high,
  },
  loadingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  loadingText: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySmall.fontSize,
    textAlign: 'center',
    fontWeight: '500',
  },
  proxyInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.xs,
    gap: theme.spacing.xs,
  },
  proxyText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.caption.fontSize,
    textAlign: 'center',
  },
  displayModeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.xs,
    gap: theme.spacing.xs,
  },
  displayModeText: {
    color: theme.colors.secondary,
    fontSize: theme.typography.caption.fontSize,
    textAlign: 'center',
    fontWeight: '500',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    margin: theme.spacing.sm,
    ...theme.elevation.low,
  },
  errorIcon: {
    marginBottom: theme.spacing.lg,
    opacity: 0.9,
  },
  errorTitle: {
    color: theme.colors.error,
    fontSize: theme.typography.h3.fontSize,
    fontWeight: theme.typography.h3.fontWeight,
    marginBottom: theme.spacing.md,
    textAlign: 'center',
  },
  errorMessage: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySmall.fontSize,
    textAlign: 'center',
    marginBottom: theme.spacing.lg,
    lineHeight: 22,
    paddingHorizontal: theme.spacing.sm,
  },
  proxyErrorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
    gap: theme.spacing.xs,
  },
  proxyErrorText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.caption.fontSize,
    textAlign: 'center',
  },
  failedUrlContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
    gap: theme.spacing.xs,
    backgroundColor: theme.colors.surfaceVariant,
    padding: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
  },
  failedUrlText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.caption.fontSize,
    flex: 1,
  },
  suggestionContainer: {
    marginBottom: theme.spacing.md,
    padding: theme.spacing.sm,
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.sm,
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.primary,
  },
  suggestionTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySmall.fontSize,
    fontWeight: '600',
    marginBottom: theme.spacing.xs,
  },
  suggestionText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.caption.fontSize,
    marginLeft: theme.spacing.sm,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    gap: theme.spacing.sm,
    ...theme.elevation.medium,
    minWidth: 120,
  },
  retryButtonText: {
    color: theme.colors.text,
    fontSize: theme.typography.button.fontSize,
    fontWeight: theme.typography.button.fontWeight,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
  },
  emptyIcon: {
    marginBottom: theme.spacing.md,
    opacity: 0.6,
  },
  emptyText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.body.fontSize,
    textAlign: 'center',
    fontWeight: '600',
  },
  emptySubText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.caption.fontSize,
    textAlign: 'center',
    marginTop: theme.spacing.xs,
    opacity: 0.8,
  },
  memoryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.xs,
    gap: theme.spacing.xs,
  },
  memoryText: {
    fontSize: theme.typography.caption.fontSize,
    textAlign: 'center',
    fontWeight: '500',
  },
  autoReloadInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.xs,
    gap: theme.spacing.xs,
  },
  autoReloadText: {
    color: theme.colors.primary,
    fontSize: theme.typography.caption.fontSize,
    textAlign: 'center',
    fontWeight: '500',
  },
  memoryBadge: {
    position: 'absolute',
    top: theme.spacing.sm,
    right: theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
    gap: theme.spacing.xs,
    zIndex: 100,
  },
  memoryBadgeNormal: {
    backgroundColor: 'rgba(179, 179, 179, 0.2)',
  },
  memoryBadgeWarning: {
    backgroundColor: 'rgba(255, 152, 0, 0.2)',
  },
  memoryBadgeHigh: {
    backgroundColor: 'rgba(207, 102, 121, 0.2)',
  },
  memoryBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
});

export default ProxyWebView;