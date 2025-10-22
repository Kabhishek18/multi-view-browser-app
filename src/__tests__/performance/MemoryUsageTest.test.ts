/**
 * Memory Usage Testing with 20 Concurrent WebViews
 * Tests memory consumption, optimization triggers, and cleanup effectiveness
 * Requirement: 7.1 - WebView recycling and memory management
 */

import { WebViewPoolService } from '../../services/WebViewPoolService';
import { PerformanceManager } from '../../services/PerformanceService';
import { AutoReloadService } from '../../services/AutoReloadService';

// Mock React for WebView refs
jest.mock('react', () => ({
  ...jest.requireActual('react'),
  createRef: () => ({ current: null }),
}));

describe('Memory Usage Testing with 20 Concurrent WebViews', () => {
  let webViewPool: WebViewPoolService;
  let performanceManager: PerformanceManager;
  let autoReloadService: AutoReloadService;
  let mockCallbacks: any;

  beforeEach(() => {
    jest.useFakeTimers();
    
    // Create WebView pool with configuration for 20 views
    webViewPool = new WebViewPoolService({
      maxPoolSize: 25, // Buffer for 20 concurrent views
      memoryThreshold: 400, // Lower threshold for testing
      cleanupInterval: 5000, // Faster cleanup for testing
      maxInactiveTime: 30000, // Shorter inactive time for testing
    });

    // Mock callbacks for performance manager
    mockCallbacks = {
      onPerformanceUpdate: jest.fn(),
      onAlert: jest.fn(),
      onOptimization: jest.fn(),
      onGracefulDegradation: jest.fn(),
    };

    // Create performance manager
    performanceManager = new PerformanceManager(
      {
        memoryThreshold: 400,
        cpuThreshold: 70,
        networkThreshold: 80,
        monitoringInterval: 1000,
        alertThreshold: 2,
        enableAutoOptimization: true,
        enableGracefulDegradation: true,
      },
      webViewPool,
      mockCallbacks
    );

    // Create auto-reload service
    autoReloadService = new AutoReloadService(
      {
        minInterval: 1,
        maxInterval: 10,
        staggerDelay: 100, // Faster for testing
        performanceThreshold: 400,
        maxConcurrentReloads: 3,
      },
      {
        onReloadTrigger: jest.fn(),
        onCountdownTick: jest.fn(),
        onPerformancePause: jest.fn(),
        onPerformanceResume: jest.fn(),
        onStaggeredReload: jest.fn(),
      }
    );
  });

  afterEach(() => {
    webViewPool.destroy();
    performanceManager.destroy();
    autoReloadService.destroy();
    jest.useRealTimers();
  });

  describe('20 Concurrent WebViews Memory Management', () => {
    it('should handle 20 concurrent WebViews without exceeding memory threshold', async () => {
      const webViewIds = Array.from({ length: 20 }, (_, i) => `webview-${i}`);
      
      // Create 20 WebViews
      const webViews = webViewIds.map(id => webViewPool.getWebView(id));
      
      expect(webViews).toHaveLength(20);
      expect(webViewPool.getActiveWebViews()).toHaveLength(20);
      
      // Simulate realistic memory usage for each WebView (15-25MB each)
      webViewIds.forEach((id, index) => {
        const memoryUsage = 15 + Math.random() * 10; // 15-25MB
        performanceManager.updateWebViewMetrics(id, {
          memoryUsage,
          loadTime: 1000 + Math.random() * 2000,
          renderTime: 100 + Math.random() * 200,
          networkRequests: 5 + Math.floor(Math.random() * 10),
          errorCount: Math.floor(Math.random() * 2),
          isActive: true,
        });
      });

      // Wait for performance monitoring cycle
      jest.advanceTimersByTime(1000);

      const performanceState = performanceManager.getPerformanceState();
      const poolMetrics = webViewPool.getPerformanceMetrics();
      
      // Verify memory usage is within acceptable range (20 * 20MB = 400MB max)
      expect(performanceState.memoryUsage).toBeLessThan(500);
      expect(poolMetrics.activeInstances).toBe(20);
      expect(poolMetrics.totalPoolSize).toBe(20);
    });

    it('should trigger memory optimization when threshold exceeded', async () => {
      const webViewIds = Array.from({ length: 20 }, (_, i) => `webview-${i}`);
      
      // Create WebViews with high memory usage
      webViewIds.forEach(id => {
        webViewPool.getWebView(id);
        performanceManager.updateWebViewMetrics(id, {
          memoryUsage: 25, // 25MB each = 500MB total (exceeds 400MB threshold)
          isActive: true,
        });
      });

      // Wait for monitoring and optimization
      jest.advanceTimersByTime(1000);

      // Should trigger memory alert
      expect(mockCallbacks.onAlert).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'memory',
          severity: 'high',
        })
      );

      // Should trigger optimization
      expect(mockCallbacks.onOptimization).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'cleanup_memory',
          applied: true,
        })
      );
    });

    it('should implement effective WebView recycling under memory pressure', async () => {
      // Create initial set of WebViews
      const initialIds = Array.from({ length: 15 }, (_, i) => `initial-${i}`);
      initialIds.forEach(id => {
        webViewPool.getWebView(id);
        performanceManager.updateWebViewMetrics(id, {
          memoryUsage: 20,
          isActive: true,
        });
      });

      // Deactivate some WebViews to simulate scrolling
      initialIds.slice(10).forEach(id => {
        webViewPool.deactivateWebView(id);
      });

      // Wait for cleanup cycle
      jest.advanceTimersByTime(6000);

      // Create new WebViews (should recycle inactive ones)
      const newIds = Array.from({ length: 10 }, (_, i) => `new-${i}`);
      newIds.forEach(id => {
        webViewPool.getWebView(id);
      });

      const poolMetrics = webViewPool.getPerformanceMetrics();
      
      // Should have recycled WebViews instead of creating all new ones
      expect(poolMetrics.reuseCount).toBeGreaterThan(0);
      expect(poolMetrics.totalPoolSize).toBeLessThanOrEqual(25);
    });

    it('should handle graceful degradation under extreme memory pressure', async () => {
      const webViewIds = Array.from({ length: 20 }, (_, i) => `webview-${i}`);
      
      // Create WebViews with extremely high memory usage
      webViewIds.forEach(id => {
        webViewPool.getWebView(id);
        performanceManager.updateWebViewMetrics(id, {
          memoryUsage: 35, // 35MB each = 700MB total (critical level)
          isActive: true,
        });
      });

      // Wait for multiple monitoring cycles to trigger graceful degradation
      jest.advanceTimersByTime(1000);
      jest.advanceTimersByTime(31000); // Wait for alert cooldown
      jest.advanceTimersByTime(1000);

      // Should trigger graceful degradation
      expect(mockCallbacks.onGracefulDegradation).toHaveBeenCalledWith(
        expect.stringContaining('Critical performance issues'),
        expect.arrayContaining([
          expect.stringContaining('Reduce maximum active WebViews'),
          expect.stringContaining('Enable aggressive lazy loading'),
        ])
      );
    });

    it('should maintain memory efficiency with lazy loading', async () => {
      const webViewIds = Array.from({ length: 20 }, (_, i) => `webview-${i}`);
      
      // Create WebViews but only activate visible ones (simulate viewport)
      const visibleIds = webViewIds.slice(0, 6); // Only first 6 visible
      const invisibleIds = webViewIds.slice(6);

      // Activate visible WebViews
      visibleIds.forEach(id => {
        const webView = webViewPool.getWebView(id);
        performanceManager.updateWebViewMetrics(id, {
          memoryUsage: 20,
          isActive: true,
        });
      });

      // Create but don't activate invisible WebViews
      invisibleIds.forEach(id => {
        webViewPool.getWebView(id);
        webViewPool.deactivateWebView(id);
        performanceManager.updateWebViewMetrics(id, {
          memoryUsage: 5, // Much lower memory for inactive WebViews
          isActive: false,
        });
      });

      jest.advanceTimersByTime(1000);

      const performanceState = performanceManager.getPerformanceState();
      const poolMetrics = webViewPool.getPerformanceMetrics();
      
      // Memory usage should be much lower due to lazy loading
      expect(performanceState.memoryUsage).toBeLessThan(200); // 6*20 + 14*5 = 190MB
      expect(poolMetrics.activeInstances).toBe(6);
      expect(poolMetrics.inactiveInstances).toBe(14);
    });

    it('should optimize memory usage through progressive cleanup', async () => {
      const webViewIds = Array.from({ length: 25 }, (_, i) => `webview-${i}`);
      
      // Create more WebViews than optimal
      webViewIds.forEach((id, index) => {
        webViewPool.getWebView(id);
        performanceManager.updateWebViewMetrics(id, {
          memoryUsage: 15 + (index * 0.5), // Gradually increasing memory
          isActive: index < 20, // Only first 20 active
        });
      });

      // Simulate memory pressure
      webViewIds.slice(0, 20).forEach(id => {
        performanceManager.updateWebViewMetrics(id, {
          memoryUsage: 25, // Increase memory usage
          isActive: true,
        });
      });

      // Wait for cleanup cycles
      jest.advanceTimersByTime(1000); // Initial monitoring
      jest.advanceTimersByTime(6000); // Cleanup cycle

      const poolMetrics = webViewPool.getPerformanceMetrics();
      
      // Should have cleaned up inactive WebViews
      expect(poolMetrics.cleanupCount).toBeGreaterThan(0);
      expect(poolMetrics.totalPoolSize).toBeLessThan(25);
    });
  });

  describe('Memory Leak Prevention', () => {
    it('should prevent memory leaks through proper WebView lifecycle management', async () => {
      const iterations = 5;
      const webViewsPerIteration = 20;
      
      for (let i = 0; i < iterations; i++) {
        const webViewIds = Array.from({ length: webViewsPerIteration }, (_, j) => `iter-${i}-view-${j}`);
        
        // Create WebViews
        webViewIds.forEach(id => {
          webViewPool.getWebView(id);
          performanceManager.updateWebViewMetrics(id, {
            memoryUsage: 20,
            isActive: true,
          });
        });

        // Simulate usage
        jest.advanceTimersByTime(1000);

        // Remove WebViews (simulate navigation or view count change)
        webViewIds.forEach(id => {
          webViewPool.removeWebView(id);
          performanceManager.removeWebViewMetrics(id);
        });

        // Force cleanup
        jest.advanceTimersByTime(6000);
      }

      const finalMetrics = webViewPool.getPerformanceMetrics();
      
      // Pool should be clean after all iterations
      expect(finalMetrics.totalPoolSize).toBe(0);
      expect(finalMetrics.activeInstances).toBe(0);
    });

    it('should handle rapid WebView creation and destruction without memory accumulation', async () => {
      const rapidCycles = 10;
      
      for (let cycle = 0; cycle < rapidCycles; cycle++) {
        // Rapid creation
        const webViewIds = Array.from({ length: 15 }, (_, i) => `rapid-${cycle}-${i}`);
        webViewIds.forEach(id => {
          webViewPool.getWebView(id);
          performanceManager.updateWebViewMetrics(id, {
            memoryUsage: 18,
            isActive: true,
          });
        });

        // Brief usage
        jest.advanceTimersByTime(500);

        // Rapid destruction
        webViewIds.forEach(id => {
          webViewPool.releaseWebView(id);
        });

        // Cleanup
        jest.advanceTimersByTime(1000);
      }

      const finalMetrics = webViewPool.getPerformanceMetrics();
      const finalPerformanceState = performanceManager.getPerformanceState();
      
      // Should not accumulate memory
      expect(finalPerformanceState.memoryUsage).toBeLessThan(100);
      expect(finalMetrics.cleanupCount).toBeGreaterThan(0);
    });
  });

  describe('Memory Monitoring Accuracy', () => {
    it('should accurately track memory usage across all WebViews', async () => {
      const webViewConfigs = [
        { id: 'low-memory', usage: 10 },
        { id: 'medium-memory', usage: 20 },
        { id: 'high-memory', usage: 30 },
        { id: 'variable-memory-1', usage: 15 },
        { id: 'variable-memory-2', usage: 25 },
      ];

      let expectedTotal = 0;
      webViewConfigs.forEach(config => {
        webViewPool.getWebView(config.id);
        performanceManager.updateWebViewMetrics(config.id, {
          memoryUsage: config.usage,
          isActive: true,
        });
        expectedTotal += config.usage;
      });

      jest.advanceTimersByTime(1000);

      const performanceState = performanceManager.getPerformanceState();
      
      // Memory tracking should be accurate
      expect(performanceState.memoryUsage).toBeCloseTo(expectedTotal, 1);
    });

    it('should update memory metrics in real-time', async () => {
      const webViewId = 'dynamic-memory-test';
      webViewPool.getWebView(webViewId);

      // Initial memory usage
      performanceManager.updateWebViewMetrics(webViewId, {
        memoryUsage: 15,
        isActive: true,
      });

      jest.advanceTimersByTime(1000);
      let performanceState = performanceManager.getPerformanceState();
      expect(performanceState.memoryUsage).toBe(15);

      // Update memory usage
      performanceManager.updateWebViewMetrics(webViewId, {
        memoryUsage: 35,
        isActive: true,
      });

      jest.advanceTimersByTime(1000);
      performanceState = performanceManager.getPerformanceState();
      expect(performanceState.memoryUsage).toBe(35);

      // Reduce memory usage
      performanceManager.updateWebViewMetrics(webViewId, {
        memoryUsage: 8,
        isActive: true,
      });

      jest.advanceTimersByTime(1000);
      performanceState = performanceManager.getPerformanceState();
      expect(performanceState.memoryUsage).toBe(8);
    });
  });
});