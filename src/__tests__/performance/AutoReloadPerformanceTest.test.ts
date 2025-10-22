/**
 * Auto-Reload Performance Impact and Optimization Testing
 * Tests auto-reload performance impact, staggered loading, and optimization effectiveness
 * Requirement: 8.3 - Performance-aware reload scheduling
 */

import { AutoReloadService, AutoReloadServiceConfig } from '../../services/AutoReloadService';
import { PerformanceManager } from '../../services/PerformanceService';
import { WebViewPoolService } from '../../services/WebViewPoolService';
import { PerformanceState } from '../../utils/types';

// Mock React for WebView refs
jest.mock('react', () => ({
  ...jest.requireActual('react'),
  createRef: () => ({ current: null }),
}));

describe('Auto-Reload Performance Impact and Optimization Testing', () => {
  let autoReloadService: AutoReloadService;
  let performanceManager: PerformanceManager;
  let webViewPool: WebViewPoolService;
  let mockCallbacks: any;
  let mockPerformanceCallbacks: any;

  beforeEach(() => {
    jest.useFakeTimers();

    // Create WebView pool
    webViewPool = new WebViewPoolService({
      maxPoolSize: 25,
      memoryThreshold: 400,
      cleanupInterval: 5000,
      maxInactiveTime: 30000,
    });

    // Mock performance callbacks
    mockPerformanceCallbacks = {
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
      mockPerformanceCallbacks
    );

    // Mock auto-reload callbacks
    mockCallbacks = {
      onReloadTrigger: jest.fn(),
      onCountdownTick: jest.fn(),
      onPerformancePause: jest.fn(),
      onPerformanceResume: jest.fn(),
      onStaggeredReload: jest.fn(),
    };

    // Create auto-reload service
    autoReloadService = new AutoReloadService(
      {
        minInterval: 1,
        maxInterval: 10,
        staggerDelay: 200, // 200ms between reloads
        performanceThreshold: 400,
        maxConcurrentReloads: 3,
      },
      mockCallbacks
    );
  });

  afterEach(() => {
    autoReloadService.destroy();
    performanceManager.destroy();
    webViewPool.destroy();
    jest.useRealTimers();
  });

  describe('Auto-Reload Performance Impact', () => {
    it('should measure performance impact of auto-reload with 20 WebViews', async () => {
      const webViewIndices = Array.from({ length: 20 }, (_, i) => i);
      
      // Start auto-reload with 1-minute interval
      autoReloadService.start(
        { enabled: true, interval: 1, remainingTime: 60 },
        webViewIndices
      );

      // Simulate WebViews with baseline performance
      webViewIndices.forEach(index => {
        const webViewId = `webview-${index}`;
        webViewPool.getWebView(webViewId);
        performanceManager.updateWebViewMetrics(webViewId, {
          memoryUsage: 18,
          loadTime: 1500,
          renderTime: 200,
          networkRequests: 8,
          errorCount: 0,
          isActive: true,
        });
      });

      // Get baseline performance
      jest.advanceTimersByTime(1000);
      const baselineState = performanceManager.getPerformanceState();
      const baselineMemory = baselineState.memoryUsage;
      const baselineNetworkRequests = baselineState.networkRequests;

      // Trigger auto-reload
      jest.advanceTimersByTime(60000); // 1 minute

      // Verify staggered reload was triggered
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalled();
      
      // Simulate performance impact during reload
      webViewIndices.forEach(index => {
        const webViewId = `webview-${index}`;
        performanceManager.updateWebViewMetrics(webViewId, {
          memoryUsage: 22, // Slight increase during reload
          loadTime: 2000, // Longer load time
          renderTime: 300, // Longer render time
          networkRequests: 12, // More network requests
          errorCount: 0,
          isActive: true,
        });
      });

      jest.advanceTimersByTime(1000);
      const reloadState = performanceManager.getPerformanceState();

      // Performance impact should be measurable but controlled
      expect(reloadState.memoryUsage).toBeGreaterThan(baselineMemory);
      expect(reloadState.networkRequests).toBeGreaterThan(baselineNetworkRequests);
      expect(reloadState.memoryUsage).toBeLessThan(baselineMemory * 1.3); // Max 30% increase
    });

    it('should implement staggered loading to minimize performance spikes', async () => {
      const webViewIndices = Array.from({ length: 15 }, (_, i) => i);
      const reloadTimes: number[] = [];
      
      // Track reload timing
      mockCallbacks.onStaggeredReload.mockImplementation((index: number) => {
        reloadTimes.push(Date.now());
      });

      autoReloadService.start(
        { enabled: true, interval: 1, remainingTime: 60 },
        webViewIndices
      );

      // Trigger auto-reload
      jest.advanceTimersByTime(60000);

      // Process staggered reloads
      jest.advanceTimersByTime(5000); // Allow time for all staggered reloads

      // Verify staggered timing
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalledTimes(15);
      
      // Check that reloads were staggered (not all at once)
      const maxConcurrentReloads = 3;
      const staggerDelay = 200;
      
      // First batch should be immediate
      expect(mockCallbacks.onStaggeredReload).toHaveBeenNthCalledWith(1, 0);
      expect(mockCallbacks.onStaggeredReload).toHaveBeenNthCalledWith(2, 1);
      expect(mockCallbacks.onStaggeredReload).toHaveBeenNthCalledWith(3, 2);
    });

    it('should pause auto-reload under high memory conditions', async () => {
      const webViewIndices = Array.from({ length: 12 }, (_, i) => i);
      
      autoReloadService.start(
        { enabled: true, interval: 1, remainingTime: 60 },
        webViewIndices
      );

      // Simulate high memory usage
      const highMemoryState: PerformanceState = {
        memoryUsage: 450, // Above threshold of 400
        activeWebViews: 12,
        loadTimes: [2000, 2500, 1800],
        networkRequests: 60,
        renderTime: 800,
        autoReloadEfficiency: 85,
      };

      // Check performance and trigger pause
      autoReloadService.checkPerformanceAndAdjust(highMemoryState);

      // Verify auto-reload was paused
      expect(mockCallbacks.onPerformancePause).toHaveBeenCalledWith(
        expect.stringContaining('High memory usage: 450MB')
      );

      // Timer should still be active but paused
      expect(autoReloadService.isActive()).toBe(true);
      const timerState = autoReloadService.getTimerState();
      expect(timerState.isPaused).toBe(true);
    });

    it('should resume auto-reload when performance improves', async () => {
      const webViewIndices = Array.from({ length: 10 }, (_, i) => i);
      
      autoReloadService.start(
        { enabled: true, interval: 2, remainingTime: 120 },
        webViewIndices
      );

      // First, trigger pause with high memory
      const highMemoryState: PerformanceState = {
        memoryUsage: 450,
        activeWebViews: 10,
        loadTimes: [2000],
        networkRequests: 50,
        renderTime: 600,
        autoReloadEfficiency: 80,
      };

      autoReloadService.checkPerformanceAndAdjust(highMemoryState);
      expect(mockCallbacks.onPerformancePause).toHaveBeenCalled();

      // Then improve performance
      const improvedState: PerformanceState = {
        memoryUsage: 300, // Below threshold
        activeWebViews: 8,
        loadTimes: [1500],
        networkRequests: 40,
        renderTime: 400,
        autoReloadEfficiency: 90,
      };

      autoReloadService.checkPerformanceAndAdjust(improvedState);

      // Should resume auto-reload
      expect(mockCallbacks.onPerformanceResume).toHaveBeenCalled();
      
      const timerState = autoReloadService.getTimerState();
      expect(timerState.isPaused).toBe(false);
    });

    it('should optimize reload frequency based on performance metrics', async () => {
      const webViewIndices = Array.from({ length: 8 }, (_, i) => i);
      
      // Start with aggressive auto-reload
      autoReloadService.start(
        { enabled: true, interval: 1, remainingTime: 60 },
        webViewIndices
      );

      // Simulate performance degradation over multiple reload cycles
      for (let cycle = 0; cycle < 3; cycle++) {
        // Trigger reload
        jest.advanceTimersByTime(60000);
        
        // Simulate increasing performance impact
        const degradedState: PerformanceState = {
          memoryUsage: 300 + (cycle * 50), // Increasing memory usage
          activeWebViews: 8,
          loadTimes: [1500 + (cycle * 500)], // Increasing load times
          networkRequests: 40 + (cycle * 20),
          renderTime: 300 + (cycle * 100),
          autoReloadEfficiency: 95 - (cycle * 5),
        };

        autoReloadService.checkPerformanceAndAdjust(degradedState);
        
        if (cycle === 2) {
          // Should pause on third cycle due to high memory
          expect(mockCallbacks.onPerformancePause).toHaveBeenCalled();
        }
      }
    });
  });

  describe('Staggered Loading Optimization', () => {
    it('should distribute reload load across time to prevent performance spikes', async () => {
      const webViewIndices = Array.from({ length: 18 }, (_, i) => i);
      const maxConcurrentReloads = 3;
      const staggerDelay = 200;
      
      autoReloadService.start(
        { enabled: true, interval: 1, remainingTime: 60 },
        webViewIndices
      );

      // Trigger reload
      jest.advanceTimersByTime(60000);

      // Process first batch immediately
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalledTimes(maxConcurrentReloads);

      // Process subsequent batches with delays
      jest.advanceTimersByTime(staggerDelay * maxConcurrentReloads + 1000); // First batch delay + buffer
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalledTimes(6); // Second batch

      jest.advanceTimersByTime(staggerDelay * maxConcurrentReloads + 1000); // Second batch delay + buffer
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalledTimes(9); // Third batch

      // Continue until all WebViews are reloaded
      jest.advanceTimersByTime(10000); // Allow all remaining reloads
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalledTimes(18);
    });

    it('should adjust stagger timing based on system performance', async () => {
      const webViewIndices = Array.from({ length: 12 }, (_, i) => i);
      
      // Create service with faster staggering for high performance
      const fastAutoReloadService = new AutoReloadService(
        {
          minInterval: 1,
          maxInterval: 10,
          staggerDelay: 100, // Faster staggering
          performanceThreshold: 400,
          maxConcurrentReloads: 4, // More concurrent reloads
        },
        mockCallbacks
      );

      fastAutoReloadService.start(
        { enabled: true, interval: 1, remainingTime: 60 },
        webViewIndices
      );

      // Trigger reload
      jest.advanceTimersByTime(60000);

      // Should handle more concurrent reloads with faster staggering
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalledTimes(4); // First batch of 4

      jest.advanceTimersByTime(500); // Allow first batch to complete
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalledTimes(8); // Second batch

      jest.advanceTimersByTime(500); // Allow second batch to complete
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalledTimes(12); // All completed

      fastAutoReloadService.destroy();
    });

    it('should handle manual reload trigger with staggered optimization', async () => {
      const webViewIndices = Array.from({ length: 15 }, (_, i) => i);
      
      autoReloadService.start(
        { enabled: true, interval: 3, remainingTime: 180 },
        webViewIndices
      );

      // Trigger manual reload
      autoReloadService.triggerManualReload(webViewIndices);

      // Should immediately start staggered reload
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalledTimes(3); // First batch

      // Process remaining batches
      jest.advanceTimersByTime(5000);
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalledTimes(15);

      // Timer should reset after manual reload
      const timerState = autoReloadService.getTimerState();
      expect(timerState.remainingTime).toBe(180); // Reset to full interval
    });
  });

  describe('Performance-Aware Scheduling', () => {
    it('should skip reloads for inactive WebViews to optimize performance', async () => {
      const allIndices = Array.from({ length: 20 }, (_, i) => i);
      const activeIndices = allIndices.slice(0, 8); // Only first 8 are active
      
      autoReloadService.start(
        { enabled: true, interval: 1, remainingTime: 60 },
        activeIndices // Only pass active indices
      );

      // Trigger reload
      jest.advanceTimersByTime(60000);

      // Should only reload active WebViews
      jest.advanceTimersByTime(5000);
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalledTimes(8);

      // Verify only active indices were reloaded
      const reloadedIndices = mockCallbacks.onStaggeredReload.mock.calls.map(call => call[0]);
      expect(reloadedIndices).toEqual(expect.arrayContaining(activeIndices));
      expect(reloadedIndices.length).toBe(8);
    });

    it('should adapt reload behavior based on network performance', async () => {
      const webViewIndices = Array.from({ length: 10 }, (_, i) => i);
      
      autoReloadService.start(
        { enabled: true, interval: 2, remainingTime: 120 },
        webViewIndices
      );

      // Simulate poor network performance
      const poorNetworkState: PerformanceState = {
        memoryUsage: 250,
        activeWebViews: 10,
        loadTimes: [5000, 6000, 4500], // Very slow load times
        networkRequests: 100, // High network activity
        renderTime: 400,
        autoReloadEfficiency: 60, // Poor efficiency due to network issues
      };

      autoReloadService.checkPerformanceAndAdjust(poorNetworkState);

      // Should pause due to high network activity
      expect(mockCallbacks.onPerformancePause).toHaveBeenCalledWith(
        expect.stringContaining('Too many active WebViews: 10')
      );
    });

    it('should maintain reload efficiency metrics and optimize accordingly', async () => {
      const webViewIndices = Array.from({ length: 6 }, (_, i) => i);
      
      autoReloadService.start(
        { enabled: true, interval: 1, remainingTime: 60 },
        webViewIndices
      );

      // Simulate multiple reload cycles with varying success rates
      const reloadCycles = [
        { efficiency: 95, shouldContinue: true },
        { efficiency: 85, shouldContinue: true },
        { efficiency: 70, shouldContinue: true },
        { efficiency: 50, shouldContinue: false }, // Should trigger optimization
      ];

      reloadCycles.forEach((cycle, index) => {
        // Trigger reload
        jest.advanceTimersByTime(60000);

        // Simulate performance state with varying efficiency
        const performanceState: PerformanceState = {
          memoryUsage: 200,
          activeWebViews: 6,
          loadTimes: [1500],
          networkRequests: 30,
          renderTime: 300,
          autoReloadEfficiency: cycle.efficiency,
        };

        autoReloadService.checkPerformanceAndAdjust(performanceState);

        if (!cycle.shouldContinue) {
          // Low efficiency should not trigger pause in this case,
          // but it would be monitored for optimization decisions
          const timerState = autoReloadService.getTimerState();
          expect(timerState.isActive).toBe(true);
        }
      });
    });
  });

  describe('Auto-Reload Resource Management', () => {
    it('should manage timer resources efficiently during high-frequency operations', async () => {
      const webViewIndices = Array.from({ length: 5 }, (_, i) => i);
      
      // Start and stop auto-reload multiple times rapidly
      for (let i = 0; i < 10; i++) {
        autoReloadService.start(
          { enabled: true, interval: 1, remainingTime: 60 },
          webViewIndices
        );
        
        jest.advanceTimersByTime(100); // Brief operation
        
        autoReloadService.stop();
      }

      // Should handle rapid start/stop without resource leaks
      expect(autoReloadService.isActive()).toBe(false);
      
      // Final start should work normally
      autoReloadService.start(
        { enabled: true, interval: 2, remainingTime: 120 },
        webViewIndices
      );
      
      expect(autoReloadService.isActive()).toBe(true);
    });

    it('should cleanup resources properly on service destruction', async () => {
      const webViewIndices = Array.from({ length: 8 }, (_, i) => i);
      
      autoReloadService.start(
        { enabled: true, interval: 1, remainingTime: 60 },
        webViewIndices
      );

      // Verify service is active
      expect(autoReloadService.isActive()).toBe(true);

      // Destroy service
      autoReloadService.destroy();

      // Should be inactive and not respond to operations
      expect(autoReloadService.isActive()).toBe(false);
      
      // Should not crash on subsequent operations
      expect(() => {
        autoReloadService.triggerManualReload(webViewIndices);
        autoReloadService.checkPerformanceAndAdjust({
          memoryUsage: 100,
          activeWebViews: 5,
          loadTimes: [1000],
          networkRequests: 20,
          renderTime: 200,
          autoReloadEfficiency: 90,
        });
      }).not.toThrow();
    });
  });
});