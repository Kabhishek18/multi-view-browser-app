import { WebViewPoolService } from '../WebViewPoolService';

describe('WebViewPoolService', () => {
  let poolService: WebViewPoolService;

  beforeEach(() => {
    poolService = new WebViewPoolService({
      maxPoolSize: 5,
      memoryThreshold: 100,
      cleanupInterval: 1000,
      maxInactiveTime: 5000,
    });
  });

  afterEach(() => {
    poolService.destroy();
  });

  describe('WebView Management', () => {
    it('should create a new WebView instance', () => {
      const webView = poolService.getWebView('test-1');
      
      expect(webView).toBeDefined();
      expect(webView.id).toBe('test-1');
      expect(webView.isActive).toBe(true);
      expect(webView.webViewRef).toBeDefined();
    });

    it('should reuse existing WebView instance', () => {
      const webView1 = poolService.getWebView('test-1');
      const webView2 = poolService.getWebView('test-1');
      
      expect(webView1).toBe(webView2);
      expect(poolService.getPerformanceMetrics().reuseCount).toBe(1);
    });

    it('should release WebView instance', () => {
      const webView = poolService.getWebView('test-1');
      expect(webView.isActive).toBe(true);
      
      poolService.releaseWebView('test-1');
      expect(webView.isActive).toBe(false);
    });

    it('should remove WebView instance', () => {
      poolService.getWebView('test-1');
      expect(poolService.getPerformanceMetrics().totalPoolSize).toBe(1);
      
      poolService.removeWebView('test-1');
      expect(poolService.getPerformanceMetrics().totalPoolSize).toBe(0);
    });
  });

  describe('Configuration Management', () => {
    it('should update WebView configuration', () => {
      const webView = poolService.getWebView('test-1');
      
      poolService.updateWebViewConfig('test-1', {
        url: 'https://example.com',
        proxy: 'proxy.example.com:8080',
        displayMode: 'desktop',
      });
      
      expect(webView.url).toBe('https://example.com');
      expect(webView.proxy).toBe('proxy.example.com:8080');
      expect(webView.displayMode).toBe('desktop');
    });

    it('should update memory usage', () => {
      poolService.getWebView('test-1');
      poolService.updateMemoryUsage('test-1', 50);
      
      const metrics = poolService.getPerformanceMetrics();
      expect(metrics.memoryUsage).toBe(50);
    });
  });

  describe('Performance Metrics', () => {
    it('should track performance metrics', () => {
      poolService.getWebView('test-1');
      poolService.getWebView('test-2');
      poolService.releaseWebView('test-1');
      
      const metrics = poolService.getPerformanceMetrics();
      expect(metrics.totalPoolSize).toBe(2);
      expect(metrics.activeInstances).toBe(1);
      expect(metrics.inactiveInstances).toBe(1);
    });

    it('should get active and inactive WebViews', () => {
      poolService.getWebView('test-1');
      poolService.getWebView('test-2');
      poolService.releaseWebView('test-1');
      
      const activeViews = poolService.getActiveWebViews();
      const inactiveViews = poolService.getInactiveWebViews();
      
      expect(activeViews).toHaveLength(1);
      expect(inactiveViews).toHaveLength(1);
      expect(activeViews[0].id).toBe('test-2');
      expect(inactiveViews[0].id).toBe('test-1');
    });
  });

  describe('Lazy Loading', () => {
    it('should determine viewport visibility', () => {
      const viewportInfo = {
        scrollY: 100,
        viewportHeight: 400,
        itemHeight: 200,
        itemIndex: 1,
      };
      
      const isVisible = poolService.isWebViewInViewport('test-1', viewportInfo);
      expect(isVisible).toBe(true);
    });

    it('should activate and deactivate WebViews', () => {
      const webView = poolService.getWebView('test-1');
      poolService.releaseWebView('test-1');
      expect(webView.isActive).toBe(false);
      
      poolService.activateWebView('test-1');
      expect(webView.isActive).toBe(true);
      
      poolService.deactivateWebView('test-1');
      expect(webView.isActive).toBe(false);
    });
  });

  describe('Cleanup and Memory Management', () => {
    it('should enforce pool size limits', () => {
      // Create more WebViews than the pool limit
      for (let i = 0; i < 7; i++) {
        poolService.getWebView(`test-${i}`);
        if (i < 5) {
          poolService.releaseWebView(`test-${i}`);
        }
      }
      
      // Pool should not exceed max size
      const metrics = poolService.getPerformanceMetrics();
      expect(metrics.totalPoolSize).toBeLessThanOrEqual(5);
    });

    it('should force cleanup', () => {
      poolService.getWebView('test-1');
      poolService.getWebView('test-2');
      poolService.releaseWebView('test-1');
      poolService.releaseWebView('test-2');
      
      poolService.forceCleanup();
      
      // Should still have items since they haven't exceeded maxInactiveTime
      const metrics = poolService.getPerformanceMetrics();
      expect(metrics.totalPoolSize).toBe(2);
    });

    it('should destroy pool and cleanup resources', () => {
      poolService.getWebView('test-1');
      poolService.getWebView('test-2');
      
      poolService.destroy();
      
      const metrics = poolService.getPerformanceMetrics();
      expect(metrics.totalPoolSize).toBe(0);
      expect(metrics.activeInstances).toBe(0);
    });
  });
});