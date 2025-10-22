import { AutoReloadService, AutoReloadCallbacks } from '../AutoReloadService';
import { AutoReloadConfig, PerformanceState } from '../../utils/types';

// Mock timers for testing
jest.useFakeTimers();

describe('AutoReloadService', () => {
  let autoReloadService: AutoReloadService;
  let mockCallbacks: AutoReloadCallbacks;

  beforeEach(() => {
    // Create mock callbacks
    mockCallbacks = {
      onReloadTrigger: jest.fn(),
      onCountdownTick: jest.fn(),
      onPerformancePause: jest.fn(),
      onPerformanceResume: jest.fn(),
      onStaggeredReload: jest.fn(),
    };

    // Create service with test configuration
    autoReloadService = new AutoReloadService({
      minInterval: 1,
      maxInterval: 10,
      staggerDelay: 100, // Shorter delay for testing
      performanceThreshold: 200,
      maxConcurrentReloads: 2,
    }, mockCallbacks);
  });

  afterEach(() => {
    autoReloadService.destroy();
    jest.clearAllTimers();
    jest.clearAllMocks();
  });

  describe('Timer Management', () => {
    it('should start auto-reload timer with valid configuration', () => {
      const config: AutoReloadConfig = {
        enabled: true,
        interval: 2, // 2 minutes
        remainingTime: 120,
      };

      autoReloadService.start(config, [0, 1, 2]);

      expect(autoReloadService.isActive()).toBe(true);
      const timerState = autoReloadService.getTimerState();
      expect(timerState.interval).toBe(2);
      expect(timerState.remainingTime).toBe(120);
      expect(timerState.staggeredReloads).toEqual([0, 1, 2]);
    });

    it('should not start timer when disabled', () => {
      const config: AutoReloadConfig = {
        enabled: false,
        interval: 2,
        remainingTime: 120,
      };

      autoReloadService.start(config, [0, 1]);

      expect(autoReloadService.isActive()).toBe(false);
    });

    it('should stop active timer', () => {
      const config: AutoReloadConfig = {
        enabled: true,
        interval: 2,
        remainingTime: 120,
      };

      autoReloadService.start(config, [0, 1]);
      expect(autoReloadService.isActive()).toBe(true);

      autoReloadService.stop();
      expect(autoReloadService.isActive()).toBe(false);
    });

    it('should clamp interval to valid range', () => {
      const config: AutoReloadConfig = {
        enabled: true,
        interval: 15, // Above max
        remainingTime: 900,
      };

      autoReloadService.start(config, [0]);

      const timerState = autoReloadService.getTimerState();
      expect(timerState.interval).toBe(10); // Clamped to max
    });
  });

  describe('Countdown and Reload Triggering', () => {
    it('should tick countdown and trigger reload', () => {
      const config: AutoReloadConfig = {
        enabled: true,
        interval: 1, // 1 minute
        remainingTime: 60,
      };

      autoReloadService.start(config, [0, 1]);

      // Fast-forward 59 seconds
      jest.advanceTimersByTime(59000);
      expect(mockCallbacks.onCountdownTick).toHaveBeenCalledTimes(59);

      // Fast-forward 1 more second to trigger reload
      jest.advanceTimersByTime(1000);
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalled();
    });

    it('should reset timer after reload', () => {
      const config: AutoReloadConfig = {
        enabled: true,
        interval: 1,
        remainingTime: 60,
      };

      autoReloadService.start(config, [0]);

      // Trigger reload
      jest.advanceTimersByTime(60000);

      const timerState = autoReloadService.getTimerState();
      expect(timerState.remainingTime).toBe(60); // Reset to interval
    });

    it('should handle manual reload trigger', () => {
      const config: AutoReloadConfig = {
        enabled: true,
        interval: 2,
        remainingTime: 120,
      };

      autoReloadService.start(config, [0, 1]);
      autoReloadService.triggerManualReload([0, 1, 2]);

      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalled();
      
      const timerState = autoReloadService.getTimerState();
      expect(timerState.remainingTime).toBe(120); // Timer reset
    });
  });

  describe('Staggered Reload System', () => {
    it('should stagger reloads with delay', () => {
      const config: AutoReloadConfig = {
        enabled: true,
        interval: 1,
        remainingTime: 60,
      };

      autoReloadService.start(config, [0, 1, 2]);

      // Trigger reload
      jest.advanceTimersByTime(60000);

      // First reload should be immediate
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalledWith(0);

      // Advance by stagger delay to trigger second reload
      jest.advanceTimersByTime(100);
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalledWith(1);

      // First batch (2 WebViews) should be complete
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalledTimes(2);

      // Advance to next batch (batch delay + buffer = 200 + 1000 = 1200ms)
      jest.advanceTimersByTime(1200);
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalledWith(2);
      
      // Verify all calls were made
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalledTimes(3);
    });

    it('should respect max concurrent reloads', () => {
      const config: AutoReloadConfig = {
        enabled: true,
        interval: 1,
        remainingTime: 60,
      };

      // Start with 5 WebViews but max concurrent is 2
      autoReloadService.start(config, [0, 1, 2, 3, 4]);

      // Trigger reload
      jest.advanceTimersByTime(60000);

      // First WebView should be immediate, second after stagger delay
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalledWith(0);
      jest.advanceTimersByTime(100);
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalledWith(1);
      
      // Should have processed first batch (2 WebViews)
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalledTimes(2);

      // Advance to next batch (batch delay + buffer = 200 + 1000 = 1200ms)
      jest.advanceTimersByTime(1200);
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalledWith(2);
      jest.advanceTimersByTime(100);
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalledWith(3);
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalledTimes(4);

      // Final WebView (next batch)
      jest.advanceTimersByTime(1200);
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalledWith(4);
      expect(mockCallbacks.onStaggeredReload).toHaveBeenCalledTimes(5);
    });
  });

  describe('Performance-Aware Scheduling', () => {
    it('should pause reload when memory threshold exceeded', () => {
      const config: AutoReloadConfig = {
        enabled: true,
        interval: 1,
        remainingTime: 60,
      };

      autoReloadService.start(config, [0, 1]);

      const highMemoryState: PerformanceState = {
        memoryUsage: 250, // Above threshold of 200
        activeWebViews: 2,
        loadTimes: [],
        networkRequests: 0,
        renderTime: 0,
        autoReloadEfficiency: 100,
      };

      autoReloadService.checkPerformanceAndAdjust(highMemoryState);

      expect(mockCallbacks.onPerformancePause).toHaveBeenCalledWith(
        expect.stringContaining('High memory usage: 250MB')
      );

      const timerState = autoReloadService.getTimerState();
      expect(timerState.isPaused).toBe(true);
    });

    it('should resume reload when performance improves', () => {
      const config: AutoReloadConfig = {
        enabled: true,
        interval: 1,
        remainingTime: 60,
      };

      autoReloadService.start(config, [0, 1]);

      // First pause due to high memory
      const highMemoryState: PerformanceState = {
        memoryUsage: 250,
        activeWebViews: 2,
        loadTimes: [],
        networkRequests: 0,
        renderTime: 0,
        autoReloadEfficiency: 100,
      };

      autoReloadService.checkPerformanceAndAdjust(highMemoryState);
      expect(mockCallbacks.onPerformancePause).toHaveBeenCalled();

      // Then resume when memory is good
      const goodMemoryState: PerformanceState = {
        memoryUsage: 150, // Below 80% of threshold (160)
        activeWebViews: 2,
        loadTimes: [],
        networkRequests: 0,
        renderTime: 0,
        autoReloadEfficiency: 100,
      };

      autoReloadService.checkPerformanceAndAdjust(goodMemoryState);
      expect(mockCallbacks.onPerformanceResume).toHaveBeenCalled();

      const timerState = autoReloadService.getTimerState();
      expect(timerState.isPaused).toBe(false);
    });

    it('should pause when too many active WebViews', () => {
      const config: AutoReloadConfig = {
        enabled: true,
        interval: 1,
        remainingTime: 60,
      };

      autoReloadService.start(config, [0, 1]);

      const tooManyActiveState: PerformanceState = {
        memoryUsage: 100,
        activeWebViews: 7, // Above maxConcurrentReloads * 2 (4)
        loadTimes: [],
        networkRequests: 0,
        renderTime: 0,
        autoReloadEfficiency: 100,
      };

      autoReloadService.checkPerformanceAndAdjust(tooManyActiveState);

      expect(mockCallbacks.onPerformancePause).toHaveBeenCalledWith(
        expect.stringContaining('Too many active WebViews: 7')
      );
    });

    it('should not tick when paused', () => {
      const config: AutoReloadConfig = {
        enabled: true,
        interval: 1,
        remainingTime: 60,
      };

      autoReloadService.start(config, [0, 1]);
      autoReloadService.pauseForPerformance('Test pause');

      // Advance time while paused
      jest.advanceTimersByTime(5000);

      // Should not have ticked countdown
      expect(mockCallbacks.onCountdownTick).not.toHaveBeenCalled();
    });
  });

  describe('Configuration Updates', () => {
    it('should update configuration while running', () => {
      const initialConfig: AutoReloadConfig = {
        enabled: true,
        interval: 2,
        remainingTime: 120,
      };

      autoReloadService.start(initialConfig, [0, 1]);

      const updatedConfig: AutoReloadConfig = {
        enabled: true,
        interval: 3, // Changed interval
        remainingTime: 180,
      };

      autoReloadService.updateConfig(updatedConfig, [0, 1, 2]); // Added WebView

      const timerState = autoReloadService.getTimerState();
      expect(timerState.interval).toBe(3);
      expect(timerState.staggeredReloads).toEqual([0, 1, 2]);
    });

    it('should stop when disabled via update', () => {
      const config: AutoReloadConfig = {
        enabled: true,
        interval: 2,
        remainingTime: 120,
      };

      autoReloadService.start(config, [0, 1]);
      expect(autoReloadService.isActive()).toBe(true);

      const disabledConfig: AutoReloadConfig = {
        enabled: false,
        interval: 2,
        remainingTime: 120,
      };

      autoReloadService.updateConfig(disabledConfig, [0, 1]);
      expect(autoReloadService.isActive()).toBe(false);
    });
  });

  describe('Service Lifecycle', () => {
    it('should handle destroy properly', () => {
      const config: AutoReloadConfig = {
        enabled: true,
        interval: 1,
        remainingTime: 60,
      };

      autoReloadService.start(config, [0, 1]);
      expect(autoReloadService.isActive()).toBe(true);

      autoReloadService.destroy();
      expect(autoReloadService.isActive()).toBe(false);

      // Should not be able to start after destroy
      autoReloadService.start(config, [0, 1]);
      expect(autoReloadService.isActive()).toBe(false);
    });

    it('should get timer state', () => {
      const config: AutoReloadConfig = {
        enabled: true,
        interval: 3,
        remainingTime: 180,
      };

      autoReloadService.start(config, [0, 1, 2]);

      const timerState = autoReloadService.getTimerState();
      expect(timerState.isActive).toBe(true);
      expect(timerState.interval).toBe(3);
      expect(timerState.remainingTime).toBe(180);
      expect(timerState.isPaused).toBe(false);
      expect(timerState.staggeredReloads).toEqual([0, 1, 2]);
      expect(timerState.lastTrigger).toBeNull();
      expect(timerState.nextTrigger).toBeInstanceOf(Date);
    });
  });
});