import { useState, useEffect, useRef, useCallback } from 'react';
import { webViewPool, WebViewPoolItem } from '../services/WebViewPoolService';

// Viewport information for lazy loading calculations
export interface ViewportInfo {
  scrollY: number;
  viewportHeight: number;
  itemHeight: number;
  itemIndex: number;
}

// Lazy WebView hook configuration
export interface LazyWebViewConfig {
  id: string;
  url: string;
  proxy?: string;
  displayMode?: 'mobile' | 'desktop';
  viewportInfo: ViewportInfo;
  enableLazyLoading?: boolean;
  preloadBuffer?: number; // Number of items to preload outside viewport
}

// Hook return type
export interface LazyWebViewHookReturn {
  webViewItem: WebViewPoolItem | null;
  isVisible: boolean;
  isLoading: boolean;
  shouldRender: boolean;
  activate: () => void;
  deactivate: () => void;
  updateConfig: (config: Partial<LazyWebViewConfig>) => void;
}

/**
 * Custom hook for lazy loading WebViews with pool management
 * 
 * This hook manages WebView instances through the pool service and implements
 * lazy loading based on viewport visibility.
 */
export const useLazyWebView = (config: LazyWebViewConfig): LazyWebViewHookReturn => {
  const {
    id,
    url,
    proxy,
    displayMode = 'mobile',
    viewportInfo,
    enableLazyLoading = true,
    preloadBuffer = 1,
  } = config;

  const [webViewItem, setWebViewItem] = useState<WebViewPoolItem | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  
  const previousVisibility = useRef(false);
  const activationTimer = useRef<NodeJS.Timeout | null>(null);

  /**
   * Check if WebView should be visible based on viewport
   */
  const checkVisibility = useCallback(() => {
    if (!enableLazyLoading) {
      return true;
    }

    // Add preload buffer to viewport calculations
    const bufferedViewportInfo = {
      ...viewportInfo,
      viewportHeight: viewportInfo.viewportHeight + (viewportInfo.itemHeight * preloadBuffer * 2),
      scrollY: viewportInfo.scrollY - (viewportInfo.itemHeight * preloadBuffer),
    };

    return webViewPool.isWebViewInViewport(id, bufferedViewportInfo);
  }, [id, viewportInfo, enableLazyLoading, preloadBuffer]);

  /**
   * Activate WebView (make it active in the pool)
   */
  const activate = useCallback(() => {
    if (!webViewItem) {
      // Get or create WebView from pool
      const item = webViewPool.getWebView(id);
      
      // Update WebView configuration
      webViewPool.updateWebViewConfig(id, {
        url,
        proxy,
        displayMode,
      });
      
      setWebViewItem(item);
      setIsLoading(true);
    } else {
      // Reactivate existing WebView
      webViewPool.activateWebView(id);
      
      // Update configuration if needed
      webViewPool.updateWebViewConfig(id, {
        url,
        proxy,
        displayMode,
      });
    }
    
    setShouldRender(true);
  }, [id, url, proxy, displayMode, webViewItem]);

  /**
   * Deactivate WebView (mark as inactive in the pool)
   */
  const deactivate = useCallback(() => {
    if (webViewItem) {
      webViewPool.deactivateWebView(id);
      setIsLoading(false);
    }
    
    // Don't immediately stop rendering to avoid flickering
    // Use a timer to delay hiding
    if (activationTimer.current) {
      clearTimeout(activationTimer.current);
    }
    
    activationTimer.current = setTimeout(() => {
      setShouldRender(false);
    }, 1000); // 1 second delay
  }, [id, webViewItem]);

  /**
   * Update WebView configuration
   */
  const updateConfig = useCallback((newConfig: Partial<LazyWebViewConfig>) => {
    if (webViewItem && (newConfig.url || newConfig.proxy || newConfig.displayMode)) {
      webViewPool.updateWebViewConfig(id, {
        url: newConfig.url,
        proxy: newConfig.proxy,
        displayMode: newConfig.displayMode,
      });
    }
  }, [id, webViewItem]);

  /**
   * Handle visibility changes
   */
  useEffect(() => {
    const visible = checkVisibility();
    setIsVisible(visible);

    // Handle activation/deactivation based on visibility
    if (visible && !previousVisibility.current) {
      // Became visible - activate
      if (activationTimer.current) {
        clearTimeout(activationTimer.current);
        activationTimer.current = null;
      }
      activate();
    } else if (!visible && previousVisibility.current) {
      // Became invisible - deactivate
      deactivate();
    }

    previousVisibility.current = visible;
  }, [checkVisibility, activate, deactivate]);

  /**
   * Handle configuration changes
   */
  useEffect(() => {
    if (webViewItem) {
      webViewPool.updateWebViewConfig(id, {
        url,
        proxy,
        displayMode,
      });
    }
  }, [id, url, proxy, displayMode, webViewItem]);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      if (activationTimer.current) {
        clearTimeout(activationTimer.current);
      }
      
      // Release WebView when component unmounts
      if (webViewItem) {
        webViewPool.releaseWebView(id);
      }
    };
  }, [id, webViewItem]);

  /**
   * Handle loading state changes
   */
  useEffect(() => {
    if (webViewItem && isVisible) {
      setIsLoading(true);
      
      // Simulate loading completion (in real implementation, this would be handled by WebView callbacks)
      const loadingTimer = setTimeout(() => {
        setIsLoading(false);
      }, 2000);
      
      return () => clearTimeout(loadingTimer);
    }
  }, [webViewItem, isVisible]);

  return {
    webViewItem,
    isVisible,
    isLoading,
    shouldRender: shouldRender && !enableLazyLoading || (enableLazyLoading && isVisible),
    activate,
    deactivate,
    updateConfig,
  };
};

/**
 * Hook for managing multiple lazy WebViews in a grid
 */
export interface LazyWebViewGridConfig {
  viewCount: number;
  url: string;
  proxyConfigs: string[];
  displayMode: 'mobile' | 'desktop';
  enableLazyLoading: boolean;
  gridDimensions: { rows: number; cols: number };
  itemHeight: number;
  scrollY: number;
  viewportHeight: number;
}

export const useLazyWebViewGrid = (config: LazyWebViewGridConfig) => {
  const {
    viewCount,
    url,
    proxyConfigs,
    displayMode,
    enableLazyLoading,
    gridDimensions,
    itemHeight,
    scrollY,
    viewportHeight,
  } = config;

  const [webViews, setWebViews] = useState<Map<string, LazyWebViewHookReturn>>(new Map());

  /**
   * Create lazy WebView hooks for each view in the grid
   */
  useEffect(() => {
    const newWebViews = new Map<string, LazyWebViewHookReturn>();

    for (let i = 0; i < viewCount; i++) {
      const id = `webview-${i}`;
      const row = Math.floor(i / gridDimensions.cols);
      const col = i % gridDimensions.cols;
      
      // Calculate item position for viewport detection
      const itemIndex = row;
      
      const viewportInfo: ViewportInfo = {
        scrollY,
        viewportHeight,
        itemHeight,
        itemIndex,
      };

      // This would typically be created using the hook, but since we can't call hooks in loops,
      // we'll need to restructure this in the actual component implementation
      const webViewConfig: LazyWebViewConfig = {
        id,
        url,
        proxy: proxyConfigs[i] || '',
        displayMode,
        viewportInfo,
        enableLazyLoading,
      };

      // Store configuration for later use
      newWebViews.set(id, {
        webViewItem: null,
        isVisible: false,
        isLoading: false,
        shouldRender: false,
        activate: () => {},
        deactivate: () => {},
        updateConfig: () => {},
      });
    }

    setWebViews(newWebViews);
  }, [viewCount, url, proxyConfigs, displayMode, enableLazyLoading, gridDimensions, itemHeight, scrollY, viewportHeight]);

  return {
    webViews,
    getWebView: (id: string) => webViews.get(id),
    getAllWebViews: () => Array.from(webViews.values()),
    getVisibleWebViews: () => Array.from(webViews.values()).filter(wv => wv.isVisible),
  };
};