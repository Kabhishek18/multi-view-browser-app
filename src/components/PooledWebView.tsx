import React, { useState, useRef, useCallback, useEffect, forwardRef, useImperativeHandle } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { WebView } from 'react-native-webview';
import type { WebViewNavigationEvent, WebViewErrorEvent } from 'react-native-webview/lib/WebViewTypes';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme } from '../utils/constants';
import { WebViewState } from '../utils/types';
import { NetworkUtils } from '../utils/networkUtils';
import { ValidationService } from '../services/ValidationService';
import { webViewPool, WebViewPoolItem } from '../services/WebViewPoolService';

interface PooledWebViewProps {
  id: string;
  url: string;
  proxy?: string;
  displayMode?: 'mobile' | 'desktop';
  isVisible?: boolean;
  enablePooling?: boolean;
  onLoadStart?: (id: string) => void;
  onLoadEnd?: (id: string) => void;
  onError?: (id: string, error: string) => void;
  onProgress?: (id: string, progress: number) => void;
  onMemoryWarning?: (id: string, memoryUsage: number) => void;
  style?: any;
  shouldLoad?: boolean;
}

export interface PooledWebViewRef {
  reload: () => void;
  goBack: () => void;
  goForward: () => void;
  getWebViewRef: () => React.RefObject<WebView> | null;
  getPoolItem: () => WebViewPoolItem | null;
}

const DESKTOP_USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36';
const MOBILE_USER_AGENT = 'Mozilla/5.0 (Linux; Android 10; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.120 Mobile Safari/537.36';

const PooledWebView = forwardRef<PooledWebViewRef, PooledWebViewProps>(({
  id,
  url,
  proxy,
  displayMode = 'mobile',
  isVisible = true,
  enablePooling = true,
  shouldLoad = true,
  onLoadStart,
  onLoadEnd,
  onError,
  onProgress,
  onMemoryWarning,
  style,
}, ref) => {
  const [poolItem, setPoolItem] = useState<WebViewPoolItem | null>(null);
  const [loadedUrl, setLoadedUrl] = useState<string>('');
  const [webViewState, setWebViewState] = useState<WebViewState>({
    id,
    url,
    proxy: proxy || '',
    isLoading: false,
    error: null,
    progress: 0,
    canGoBack: false,
    canGoForward: false,
  });

  const memoryMonitorTimer = useRef<NodeJS.Timeout | null>(null);
  const lastMemoryCheck = useRef<number>(0);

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

  // Get or create WebView from pool
  useEffect(() => {
    if (enablePooling && isVisible) {
      const item = webViewPool.getWebView(id);
      webViewPool.updateWebViewConfig(id, { url, proxy, displayMode });
      setPoolItem(item);
    } else if (!isVisible && poolItem) {
      // Release WebView when not visible
      webViewPool.releaseWebView(id);
    }
  }, [id, url, proxy, displayMode, isVisible, enablePooling]);

  // Memory monitoring
  useEffect(() => {
    if (poolItem && isVisible) {
      memoryMonitorTimer.current = setInterval(() => {
        // Simulate memory usage calculation (in a real app, this would use native modules)
        const estimatedMemory = Math.random() * 100 + 20; // 20-120 MB
        
        webViewPool.updateMemoryUsage(id, estimatedMemory);
        
        // Check for memory warnings
        if (estimatedMemory > 80 && Date.now() - lastMemoryCheck.current > 5000) {
          lastMemoryCheck.current = Date.now();
          onMemoryWarning?.(id, estimatedMemory);
        }
      }, 10000); // Check every 10 seconds

      return () => {
        if (memoryMonitorTimer.current) {
          clearInterval(memoryMonitorTimer.current);
        }
      };
    }
  }, [id, poolItem, isVisible, onMemoryWarning]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (memoryMonitorTimer.current) {
        clearInterval(memoryMonitorTimer.current);
      }
      if (poolItem) {
        webViewPool.releaseWebView(id);
      }
    };
  }, [id, poolItem]);

  // Expose methods through ref
  useImperativeHandle(ref, () => ({
    reload: () => {
      if (poolItem?.webViewRef.current) {
        poolItem.webViewRef.current.reload();
      }
    },
    goBack: () => {
      if (poolItem?.webViewRef.current && webViewState.canGoBack) {
        poolItem.webViewRef.current.goBack();
      }
    },
    goForward: () => {
      if (poolItem?.webViewRef.current && webViewState.canGoForward) {
        poolItem.webViewRef.current.goForward();
      }
    },
    getWebViewRef: () => poolItem?.webViewRef || null,
    getPoolItem: () => poolItem,
  }), [poolItem, webViewState.canGoBack, webViewState.canGoForward]);

  // Handle load start
  const handleLoadStart = useCallback((event: WebViewNavigationEvent) => {
    const { nativeEvent } = event;
    updateWebViewState({
      isLoading: true,
      error: null,
      progress: 0,
      canGoBack: nativeEvent.canGoBack,
      canGoForward: nativeEvent.canGoForward,
    });
    onLoadStart?.(id);
  }, [id, onLoadStart, updateWebViewState]);

  // Handle load end
  const handleLoadEnd = useCallback((event: WebViewNavigationEvent | WebViewErrorEvent) => {
    const { nativeEvent } = event;
    if ('canGoBack' in nativeEvent) {
      updateWebViewState({
        isLoading: false,
        progress: 1,
        canGoBack: nativeEvent.canGoBack,
        canGoForward: nativeEvent.canGoForward,
      });
    } else {
      updateWebViewState({
        isLoading: false,
        progress: 0,
      });
    }
    onLoadEnd?.(id);
  }, [id, onLoadEnd, updateWebViewState]);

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
    const errorMessage = NetworkUtils.getNetworkErrorMessage(rawError);
    
    updateWebViewState({
      isLoading: false,
      error: errorMessage,
      progress: 0,
    });
    onError?.(id, errorMessage);
  }, [id, onError, updateWebViewState]);

  // Handle HTTP errors
  const handleHttpError = useCallback((event: any) => {
    const { nativeEvent } = event;
    let errorMessage = `HTTP Error: ${nativeEvent.statusCode || nativeEvent.code || 'Unknown'}`;
    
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
    
    updateWebViewState({
      error: errorMessage,
      isLoading: false,
    });
    onError?.(id, errorMessage);
  }, [id, onError, updateWebViewState]);

  // Prepare proxy headers
  const getProxyHeaders = useCallback(() => {
    if (!proxy) return {};

    try {
      const proxyUrl = new URL(proxy);
      return {
        'X-Proxy-Server': proxy,
        'X-Forwarded-For': 'client-ip',
        'X-Real-IP': 'client-ip',
        ...(proxyUrl.username && proxyUrl.password ? {
          'Proxy-Authorization': `Basic ${btoa(`${proxyUrl.username}:${proxyUrl.password}`)}`
        } : {}),
      };
    } catch (error) {
      console.warn(`Invalid proxy URL: ${proxy}`, error);
      return {};
    }
  }, [proxy]);

  // Get user agent based on display mode
  const getUserAgent = useCallback(() => {
    return displayMode === 'desktop' ? DESKTOP_USER_AGENT : MOBILE_USER_AGENT;
  }, [displayMode]);

  // Handle retry
  const handleRetry = useCallback(() => {
    if (poolItem?.webViewRef.current) {
      updateWebViewState({
        error: null,
        isLoading: true,
        progress: 0,
      });
      poolItem.webViewRef.current.reload();
    }
  }, [poolItem, updateWebViewState]);

  // Render loading indicator
  const renderLoadingIndicator = () => {
    if (!webViewState.isLoading) return null;

    return (
      <View style={styles.loadingContainer}>
        <View style={styles.loadingContent}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <View style={styles.loadingInfo}>
            <Icon name="language" size={20} color={theme.colors.primary} />
            <Text style={styles.loadingText}>
              Loading... {Math.round(webViewState.progress * 100)}%
            </Text>
          </View>
          {proxy && (
            <View style={styles.proxyInfo}>
              <Icon name="vpn-lock" size={16} color={theme.colors.textSecondary} />
              <Text style={styles.proxyText}>Via proxy: {proxy}</Text>
            </View>
          )}
          {enablePooling && (
            <View style={styles.poolInfo}>
              <Icon name="memory" size={16} color={theme.colors.textSecondary} />
              <Text style={styles.poolText}>Pooled WebView</Text>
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
        
        <View style={styles.failedUrlContainer}>
          <Icon name="link-off" size={16} color={theme.colors.textSecondary} />
          <Text style={styles.failedUrlText}>Failed: {url}</Text>
        </View>
        
        {proxy && (
          <View style={styles.proxyErrorContainer}>
            <Icon name="vpn-lock" size={16} color={theme.colors.textSecondary} />
            <Text style={styles.proxyErrorText}>Proxy: {proxy}</Text>
          </View>
        )}
        
        <TouchableOpacity 
          style={styles.retryButton} 
          onPress={handleRetry}
          activeOpacity={0.8}
        >
          <Icon name="refresh" size={20} color={theme.colors.text} />
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  };

  // Render placeholder when not visible (for lazy loading)
  const renderPlaceholder = () => (
    <View style={[styles.container, style]}>
      <View style={styles.placeholderContainer}>
        <Icon name="web" size={48} color={theme.colors.textSecondary} style={styles.placeholderIcon} />
        <Text style={styles.placeholderText}>WebView Ready</Text>
        <Text style={styles.placeholderSubText}>Scroll to activate</Text>
      </View>
    </View>
  );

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

  // Render placeholder if not visible and lazy loading is enabled
  if (!isVisible && enablePooling) {
    return renderPlaceholder();
  }

  // Don't render if no pool item is available
  if (enablePooling && !poolItem) {
    return renderPlaceholder();
  }

  const normalizedUrl = ValidationService.normalizeUrl(loadedUrl);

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
            ref={enablePooling ? poolItem?.webViewRef : undefined}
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
            startInLoadingState={true}
            scalesPageToFit={true}
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            allowsBackForwardNavigationGestures={false}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            allowsInlineMediaPlayback={true}
            mediaPlaybackRequiresUserAction={false}
            cacheEnabled={true}
            incognito={false}
            mixedContentMode="compatibility"
            thirdPartyCookiesEnabled={true}
            userAgent={getUserAgent()}
          />
          {renderLoadingIndicator()}
        </>
      )}
    </View>
  );
});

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
  poolInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.xs,
    gap: theme.spacing.xs,
  },
  poolText: {
    color: theme.colors.primary,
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
  placeholderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderStyle: 'dashed',
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  placeholderIcon: {
    marginBottom: theme.spacing.md,
    opacity: 0.6,
  },
  placeholderText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.body.fontSize,
    textAlign: 'center',
    fontWeight: '600',
  },
  placeholderSubText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.caption.fontSize,
    textAlign: 'center',
    marginTop: theme.spacing.xs,
    opacity: 0.8,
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
});

PooledWebView.displayName = 'PooledWebView';

export default PooledWebView;