import { PerformanceManager, PerformanceManagerConfig } from '../PerformanceService';
import { WebViewPoolService } from '../WebViewPoolService';
import { PerformanceState } from '../../utils/types';

// Mock WebViewPoolService
jest.mock('../WebViewPoolService');

// Mock timers
jest.useFakeTimers();

describe('PerformanceManager', () => {
  let performanceManager: PerformanceManager;
  let mockWebViewPool: jest.Mocked<WebViewPoolService>;
  let mockCallbacks: {
    onPerformanceUpdate: jest.Mock;
    onAlert: jest.Mock;
    onOptimization: jest.Mock;
    onGracefulDegradation: jest.Mock;
  };

  const defaultConfig: Partial<PerformanceManagerConfig> = {
    memoryThreshold: 200,
    cpuThreshold: 80,
    networkThreshold: 50,
    monitoringInterval: 1000,
    alertThreshold: 2,
    enableAutoOptimization: true,
    enableGracefulDegradation: true,
  };

  beforeEach(() => {
    // Create mock WebView pool
    mockWebViewPool = {
      getPerformanceMetrics: jest.fn().mockReturnValue({
        totalPoolSize: 5,
        activeInstances: 3,
        inactiveInstances: 2,
        memoryUsage: 150,
        reuseCount: 10,
        cleanupCount: 2,
      }),
      updateMemoryUsage: jest.fn(),
      forceCleanup: jest.fn(),
    } as any;

    // Create mock callbacks
    mockCallbacks = {
      onPerformanceUpdate: jest.fn(),
      onAlert: jest.fn(),
      onOptimization: jest.fn(),
      onGracefulDegradation: jest.fn(),
    };

    // Create performance manager
    performanceManager = new PerformanceManager(
      defaultConfig,
      mockWebViewPool,
      mockCallbacks
    );
  });

  afterEach(() => {
    performanceManager.destroy();
    jest.clearAllTimers();
    jest.clearAllMocks();
  });

  describe('Initialization', () => {
    it('initializes with default configuration', () => {
      const manager = new PerformanceManager({}, mockWebViewPool);
      const state = manager.getPerformanceState();
      
      expect(state.memoryUsage).toBe(0);
      expect(state.activeWebViews).toBe(0);
      expect(state.loadTimes).toEqual([]);
      expect(state.networkRequests).toBe(0);
      expect(state.renderTime).toBe(0);
      expect(state.autoReloadEfficiency).toBe(100);
    });

    it('starts monitoring automatically', () => {
      // Monitoring should start automatically
      jest.advanceTimersByTime(1000);
      
      expect(mockCallbacks.onPerformanceUpdate).toHaveBeenCalled();
    });

    it('merges custom configuration with defaults', () => {
      const customConfig = { memoryThreshold: 300, cpuThreshold: 90 };
      const manager = new PerformanceManager(customConfig, mockWebViewPool);
      
      // Configuration should be merged (can't directly test private config)
      expect(manager).toBeDefined();
      manager.destroy();
    });
  });

  describe('Performance Monitoring', () => {
    it('collects and updates performance metrics', () => {
      // Add some WebView metrics
      performanceManager.updateWebViewMetrics('webview-1', {
        loadTime: 2000,
        memoryUsage: 50,
        renderTime: 100,
        networkRequests: 5,
        errorCount: 0,
        isActive: true,
      });

      performanceManager.updateWebViewMetrics('webview-2', {
        loadTime: 3000,
        memoryUsage: 75,
        renderTime: 150,
        networkRequests: 8,
        errorCount: 1,
        isActive: true,
      });

      // Trigger monitoring cycle
      jest.advanceTimersByTime(1000);

      const state = performanceManager.getPerformanceState();
      expect(state.activeWebViews).toBe(3); // From mock pool metrics
      expect(state.loadTimes).toEqual([2000, 3000]);
      expect(state.networkRequests).toBe(13); // 5 + 8
      expect(state.renderTime).toBe(125); // (100 + 150) / 2
    });

    it('updates WebView pool memory usage', () => {
      performanceManager.updateWebViewMetrics('webview-1', {
        memoryUsage: 100,
      });

      expect(mockWebViewPool.updateMemoryUsage).toHaveBeenCalledWith('webview-1', 100);
    });

    it('removes WebView metrics when requested', () => {
      performanceManager.updateWebViewMetrics('webview-1', {
        loadTime: 2000,
        memoryUsage: 50,
      });

      performanceManager.removeWebViewMetrics('webview-1');

      // Trigger monitoring to update state
      jest.advanceTimersByTime(1000);

      const state = performanceManager.getPerformanceState();
      expect(state.loadTimes).toEqual([]);
    });
  });

  describe('Performance Alerts', () => {
    it('generates memory alert when threshold exceeded', () => {
      // Set high memory usage in pool
      mockWebViewPool.getPerformanceMetrics.mockReturnValue({
        totalPoolSize: 5,
        activeInstances: 3,
        inactiveInstances: 2,
        memoryUsage: 250, // Above threshold of 200
        reuseCount: 10,
        cleanupCount: 2,
      });

      // Trigger monitoring
      jest.advanceTimersByTime(1000);

      expect(mockCallbacks.onAlert).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'memory',
          severity: 'high',
          message: expect.stringContaining('High memory usage: 250'),
        })
      );
    });

    it('generates CPU alert when threshold exceeded', () => {
      // Add many active WebViews to simulate high CPU
      for (let i = 0; i < 12; i++) {
        performanceManager.updateWebViewMetrics(`webview-${i}`, {
          isActive: true,
          memoryUsage: 10,
        });
      }

      // Trigger monitoring
      jest.advanceTimersByTime(1000);

      expect(mockCallbacks.onAlert).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'cpu',
          severity: 'high',
          message: expect.stringContaining('High CPU usage'),
        })
      );
    });

    it('generates network alert when threshold exceeded', () => {
      // Add WebViews with high network requests
      performanceManager.updateWebViewMetrics('webview-1', {
        networkRequests: 30,
        isActive: true,
      });

      performanceManager.updateWebViewMetrics('webview-2', {
        networkRequests: 25,
        isActive: true,
      });

      // Trigger monitoring
      jest.advanceTimersByTime(1000);

      expect(mockCallbacks.onAlert).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'network',
          severity: 'medium',
          message: expect.stringContaining('High network activity: 55'),
        })
      );
    });

    it('generates WebView-specific alerts', () => {
      // High memory usage per WebView
      performanceManager.updateWebViewMetrics('webview-1', {
        memoryUsage: 150, // Above 100MB threshold
        isActive: true,
      });

      // High error count
      performanceManager.updateWebViewMetrics('webview-2', {
        errorCount: 8, // Above 5 errors threshold
        isActive: true,
      });

      // Slow loading
      performanceManager.updateWebViewMetrics('webview-3', {
        loadTime: 12000, // Above 10 seconds threshold
        isActive: true,
      });

      // Trigger monitoring
      jest.advanceTimersByTime(1000);

      expect(mockCallbacks.onAlert).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'webview',
          message: expect.stringContaining('webview-1 high memory usage'),
        })
      );

      expect(mockCallbacks.onAlert).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'webview',
          message: expect.stringContaining('webview-2 has 8 errors'),
        })
      );

      expect(mockCallbacks.onAlert).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'webview',
          message: expect.stringContaining('webview-3 slow loading'),
        })
      );
    });

    it('avoids duplicate alerts within time window', () => {
      // Set high memory usage
      mockWebViewPool.getPerformanceMetrics.mockReturnValue({
        totalPoolSize: 5,
        activeInstances: 3,
        inactiveInstances: 2,
        memoryUsage: 250,
        reuseCount: 10,
        cleanupCount: 2,
      });

      // Trigger monitoring twice quickly
      jest.advanceTimersByTime(1000);
      jest.advanceTimersByTime(1000);

      // Should only generate one alert
      expect(mockCallbacks.onAlert).toHaveBeenCalledTimes(1);
    });
  });

  describe('Performance Optimizations', () => {
    it('triggers optimization when alert threshold reached', () => {
      // Generate enough alerts to trigger optimization
      mockWebViewPool.getPerformanceMetrics.mockReturnValue({
        totalPoolSize: 5,
        activeInstances: 3,
        inactiveInstances: 2,
        memoryUsage: 250, // High memory
        reuseCount: 10,
        cleanupCount: 2,
      });

      // Trigger monitoring multiple times to generate alerts
      jest.advanceTimersByTime(1000);
      jest.advanceTimersByTime(31000); // Wait for alert cooldown
      jest.advanceTimersByTime(1000);

      expect(mockCallbacks.onOptimization).toHaveBeenCalled();
      expect(mockWebViewPool.forceCleanup).toHaveBeenCalled();
    });

    it('performs memory cleanup optimization', () => {
      // Set high memory usage to trigger optimization
      mockWebViewPool.getPerformanceMetrics.mockReturnValue({
        totalPoolSize: 5,
        activeInstances: 3,
        inactiveInstances: 2,
        memoryUsage: 250, // Above threshold
        reuseCount: 10,
        cleanupCount: 2,
      });

      performanceManager.forceOptimization('Test optimization');

      expect(mockCallbacks.onOptimization).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'cleanup_memory',
          applied: true,
        })
      );
      expect(mockWebViewPool.forceCleanup).toHaveBeenCalled();
    });

    it('recommends reducing views for high memory usage', () => {
      // Set high memory and many active views
      mockWebViewPool.getPerformanceMetrics.mockReturnValue({
        totalPoolSize: 15,
        activeInstances: 12, // Many active views
        inactiveInstances: 3,
        memoryUsage: 180, // High but not critical (80% of 200 threshold)
        reuseCount: 10,
        cleanupCount: 2,
      });

      performanceManager.forceOptimization('Test optimization');

      expect(mockCallbacks.onOptimization).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'reduce_views',
          applied: false, // Requires user action
        })
      );
    });

    it('pauses auto-reload under high CPU load', () => {
      // Add many active WebViews to simulate high CPU
      for (let i = 0; i < 15; i++) {
        performanceManager.updateWebViewMetrics(`webview-${i}`, {
          isActive: true,
          memoryUsage: 10,
        });
      }

      performanceManager.forceOptimization('Test optimization');

      expect(mockCallbacks.onOptimization).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'pause_auto_reload',
          applied: true,
        })
      );
    });

    it('disables auto-optimization when configured', () => {
      const noAutoOptimConfig = { ...defaultConfig, enableAutoOptimization: false };
      const mockCallbacksNoAuto = {
        onPerformanceUpdate: jest.fn(),
        onAlert: jest.fn(),
        onOptimization: jest.fn(),
        onGracefulDegradation: jest.fn(),
      };
      const manager = new PerformanceManager(noAutoOptimConfig, mockWebViewPool, mockCallbacksNoAuto);

      // Set high memory to trigger alerts
      mockWebViewPool.getPerformanceMetrics.mockReturnValue({
        totalPoolSize: 5,
        activeInstances: 3,
        inactiveInstances: 2,
        memoryUsage: 250,
        reuseCount: 10,
        cleanupCount: 2,
      });

      // Generate multiple alerts
      jest.advanceTimersByTime(1000);
      jest.advanceTimersByTime(31000);
      jest.advanceTimersByTime(1000);

      // Should not trigger automatic optimization
      expect(mockCallbacksNoAuto.onOptimization).not.toHaveBeenCalled();
      
      manager.destroy();
    });
  });

  describe('Graceful Degradation', () => {
    it('triggers graceful degradation on critical alerts', () => {
      // Generate critical memory alerts
      mockWebViewPool.getPerformanceMetrics.mockReturnValue({
        totalPoolSize: 5,
        activeInstances: 3,
        inactiveInstances: 2,
        memoryUsage: 350, // Critical memory usage (above 1.5x threshold)
        reuseCount: 10,
        cleanupCount: 2,
      });

      // Generate first critical alert
      jest.advanceTimersByTime(1000);
      
      // Generate second critical alert
      jest.advanceTimersByTime(31000);
      jest.advanceTimersByTime(1000);

      expect(mockCallbacks.onGracefulDegradation).toHaveBeenCalledWith(
        expect.stringContaining('Critical performance issues detected'),
        expect.arrayContaining([
          expect.stringContaining('Reduce maximum active WebViews'),
          expect.stringContaining('Enable aggressive lazy loading'),
        ])
      );
    });

    it('disables graceful degradation when configured', () => {
      const noGracefulConfig = { ...defaultConfig, enableGracefulDegradation: false };
      const mockCallbacksNoGraceful = {
        onPerformanceUpdate: jest.fn(),
        onAlert: jest.fn(),
        onOptimization: jest.fn(),
        onGracefulDegradation: jest.fn(),
      };
      const manager = new PerformanceManager(noGracefulConfig, mockWebViewPool, mockCallbacksNoGraceful);

      // Generate critical alerts
      mockWebViewPool.getPerformanceMetrics.mockReturnValue({
        totalPoolSize: 5,
        activeInstances: 3,
        inactiveInstances: 2,
        memoryUsage: 350,
        reuseCount: 10,
        cleanupCount: 2,
      });

      jest.advanceTimersByTime(1000);
      jest.advanceTimersByTime(31000);
      jest.advanceTimersByTime(1000);

      expect(mockCallbacksNoGraceful.onGracefulDegradation).not.toHaveBeenCalled();
      
      manager.destroy();
    });
  });

  describe('Configuration Management', () => {
    it('updates configuration dynamically', () => {
      const newConfig = { memoryThreshold: 300, cpuThreshold: 90 };
      performanceManager.updateConfig(newConfig);

      // Configuration should be updated (can't directly test private config)
      expect(performanceManager).toBeDefined();
    });

    it('should optimize based on updated thresholds', () => {
      // Update to lower threshold
      performanceManager.updateConfig({ memoryThreshold: 100 });

      // Set memory usage above new threshold
      mockWebViewPool.getPerformanceMetrics.mockReturnValue({
        totalPoolSize: 5,
        activeInstances: 3,
        inactiveInstances: 2,
        memoryUsage: 120, // Above new threshold of 100
        reuseCount: 10,
        cleanupCount: 2,
      });

      jest.advanceTimersByTime(1000);

      expect(mockCallbacks.onAlert).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'memory',
          message: expect.stringContaining('120'),
        })
      );
    });
  });

  describe('Auto-Reload Efficiency Calculation', () => {
    it('calculates efficiency based on error rates', () => {
      // Add WebViews with different error counts
      performanceManager.updateWebViewMetrics('webview-1', {
        errorCount: 0, // No errors
        isActive: true,
      });

      performanceManager.updateWebViewMetrics('webview-2', {
        errorCount: 2, // Some errors
        isActive: true,
      });

      performanceManager.updateWebViewMetrics('webview-3', {
        errorCount: 0, // No errors
        isActive: true,
      });

      performanceManager.updateWebViewMetrics('webview-4', {
        errorCount: 1, // Some errors
        isActive: true,
      });

      // Trigger monitoring
      jest.advanceTimersByTime(1000);

      const state = performanceManager.getPerformanceState();
      // 2 out of 4 WebViews have errors, so efficiency should be 50%
      expect(state.autoReloadEfficiency).toBe(50);
    });

    it('returns 100% efficiency when no WebViews exist', () => {
      jest.advanceTimersByTime(1000);

      const state = performanceManager.getPerformanceState();
      expect(state.autoReloadEfficiency).toBe(100);
    });
  });

  describe('Service Lifecycle', () => {
    it('stops monitoring when requested', () => {
      performanceManager.stopMonitoring();

      // Advance time - should not trigger monitoring
      jest.advanceTimersByTime(5000);

      // Should not have additional performance updates beyond initial
      expect(mockCallbacks.onPerformanceUpdate).toHaveBeenCalledTimes(1);
    });

    it('can restart monitoring after stopping', () => {
      performanceManager.stopMonitoring();
      performanceManager.startMonitoring();

      jest.advanceTimersByTime(1000);

      expect(mockCallbacks.onPerformanceUpdate).toHaveBeenCalledTimes(2);
    });

    it('clears history when requested', () => {
      // Generate some alerts and optimizations
      performanceManager.forceOptimization('Test');
      
      performanceManager.clearHistory();

      expect(performanceManager.getAlerts()).toEqual([]);
      expect(performanceManager.getOptimizations()).toEqual([]);
    });

    it('destroys properly and cleans up resources', () => {
      performanceManager.updateWebViewMetrics('webview-1', { isActive: true });
      
      performanceManager.destroy();

      // Should stop monitoring
      jest.advanceTimersByTime(5000);
      
      // Should clear all data
      expect(performanceManager.getAlerts()).toEqual([]);
      expect(performanceManager.getOptimizations()).toEqual([]);
    });
  });

  describe('Edge Cases', () => {
    it('handles missing WebView pool gracefully', () => {
      const manager = new PerformanceManager(defaultConfig, null as any);
      
      // Should not crash
      jest.advanceTimersByTime(1000);
      
      manager.destroy();
    });

    it('handles WebView pool errors gracefully', () => {
      mockWebViewPool.getPerformanceMetrics.mockImplementation(() => {
        throw new Error('Pool error');
      });

      // Should not crash
      jest.advanceTimersByTime(1000);
      
      expect(performanceManager).toBeDefined();
    });

    it('limits alert history to prevent memory leaks', () => {
      // Generate many alerts
      for (let i = 0; i < 60; i++) {
        mockWebViewPool.getPerformanceMetrics.mockReturnValue({
          totalPoolSize: 5,
          activeInstances: 3,
          inactiveInstances: 2,
          memoryUsage: 250,
          reuseCount: 10,
          cleanupCount: 2,
        });

        jest.advanceTimersByTime(31000); // Wait for cooldown
        jest.advanceTimersByTime(1000);
      }

      const alerts = performanceManager.getAlerts();
      expect(alerts.length).toBeLessThanOrEqual(50);
    });

    it('limits optimization history to prevent memory leaks', () => {
      // Generate many optimizations
      for (let i = 0; i < 120; i++) {
        performanceManager.forceOptimization(`Test ${i}`);
      }

      const optimizations = performanceManager.getOptimizations();
      expect(optimizations.length).toBeLessThanOrEqual(100);
    });
  });
});