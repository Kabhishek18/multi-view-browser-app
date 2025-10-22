import { AutoReloadConfig, PerformanceState } from '../utils/types';

/**
 * Configuration for auto-reload service
 */
export interface AutoReloadServiceConfig {
  minInterval: number; // minimum interval in minutes
  maxInterval: number; // maximum interval in minutes
  staggerDelay: number; // delay between WebView reloads in milliseconds
  performanceThreshold: number; // memory threshold in MB to pause reloads
  maxConcurrentReloads: number; // maximum number of simultaneous reloads
}

/**
 * Auto-reload timer state
 */
export interface AutoReloadTimerState {
  isActive: boolean;
  interval: number; // minutes
  remainingTime: number; // seconds
  lastTrigger: Date | null;
  nextTrigger: Date | null;
  isPaused: boolean; // paused due to performance issues
  staggeredReloads: number[]; // queue of WebView indices for staggered reloading
}

/**
 * Auto-reload event callbacks
 */
export interface AutoReloadCallbacks {
  onReloadTrigger: (webViewIndices: number[]) => void;
  onCountdownTick: (remainingTime: number) => void;
  onPerformancePause: (reason: string) => void;
  onPerformanceResume: () => void;
  onStaggeredReload: (webViewIndex: number) => void;
}

/**
 * AutoReloadService - Manages automatic page refresh functionality
 * with performance-aware scheduling and staggered reload system
 */
export class AutoReloadService {
  private config: AutoReloadServiceConfig;
  private timerState: AutoReloadTimerState;
  private callbacks: AutoReloadCallbacks;
  private globalTimer: NodeJS.Timeout | null = null;
  private staggerTimer: NodeJS.Timeout | null = null;
  private performanceMonitorTimer: NodeJS.Timeout | null = null;
  private isDestroyed: boolean = false;

  constructor(
    config: Partial<AutoReloadServiceConfig> = {},
    callbacks: AutoReloadCallbacks
  ) {
    this.config = {
      minInterval: 1, // 1 minute
      maxInterval: 10, // 10 minutes
      staggerDelay: 500, // 500ms between reloads
      performanceThreshold: 400, // 400MB memory threshold
      maxConcurrentReloads: 3, // max 3 simultaneous reloads
      ...config,
    };

    this.callbacks = callbacks;

    this.timerState = {
      isActive: false,
      interval: 3, // default 3 minutes
      remainingTime: 0,
      lastTrigger: null,
      nextTrigger: null,
      isPaused: false,
      staggeredReloads: [],
    };
  }

  /**
   * Start the auto-reload timer with specified configuration
   */
  public start(autoReloadConfig: AutoReloadConfig, activeWebViewIndices: number[]): void {
    if (this.isDestroyed) {
      console.warn('AutoReloadService: Cannot start - service is destroyed');
      return;
    }

    this.stop(); // Stop any existing timer

    if (!autoReloadConfig.enabled) {
      return;
    }

    // Validate and clamp interval
    const interval = Math.max(
      this.config.minInterval,
      Math.min(this.config.maxInterval, autoReloadConfig.interval)
    );

    this.timerState = {
      isActive: true,
      interval,
      remainingTime: interval * 60, // convert to seconds
      lastTrigger: null,
      nextTrigger: new Date(Date.now() + interval * 60 * 1000),
      isPaused: false,
      staggeredReloads: [...activeWebViewIndices],
    };

    this.startGlobalTimer();
    this.startPerformanceMonitoring();

    console.log(`AutoReloadService: Started with ${interval} minute interval for ${activeWebViewIndices.length} WebViews`);
  }

  /**
   * Stop the auto-reload timer
   */
  public stop(): void {
    this.clearAllTimers();
    
    this.timerState = {
      ...this.timerState,
      isActive: false,
      remainingTime: 0,
      isPaused: false,
      staggeredReloads: [],
    };

    console.log('AutoReloadService: Stopped');
  }

  /**
   * Update auto-reload configuration
   */
  public updateConfig(autoReloadConfig: AutoReloadConfig, activeWebViewIndices: number[]): void {
    if (this.isDestroyed) {
      return;
    }

    if (autoReloadConfig.enabled && this.timerState.isActive) {
      // Update existing timer
      const newInterval = Math.max(
        this.config.minInterval,
        Math.min(this.config.maxInterval, autoReloadConfig.interval)
      );

      if (newInterval !== this.timerState.interval) {
        // Restart with new interval
        this.start(autoReloadConfig, activeWebViewIndices);
      } else {
        // Just update the WebView indices
        this.timerState.staggeredReloads = [...activeWebViewIndices];
      }
    } else if (autoReloadConfig.enabled && !this.timerState.isActive) {
      // Start timer
      this.start(autoReloadConfig, activeWebViewIndices);
    } else if (!autoReloadConfig.enabled && this.timerState.isActive) {
      // Stop timer
      this.stop();
    }
  }

  /**
   * Manually trigger reload (resets timer)
   */
  public triggerManualReload(activeWebViewIndices: number[]): void {
    if (this.isDestroyed) {
      return;
    }

    this.timerState.staggeredReloads = [...activeWebViewIndices];
    this.executeStaggeredReload();
    
    // Reset timer if active
    if (this.timerState.isActive) {
      this.timerState.remainingTime = this.timerState.interval * 60;
      this.timerState.nextTrigger = new Date(Date.now() + this.timerState.interval * 60 * 1000);
    }

    console.log('AutoReloadService: Manual reload triggered');
  }

  /**
   * Pause auto-reload due to performance issues
   */
  public pauseForPerformance(reason: string): void {
    if (this.timerState.isActive && !this.timerState.isPaused) {
      this.timerState.isPaused = true;
      this.callbacks.onPerformancePause(reason);
      console.log(`AutoReloadService: Paused due to performance - ${reason}`);
    }
  }

  /**
   * Resume auto-reload after performance issues resolved
   */
  public resumeFromPerformance(): void {
    if (this.timerState.isActive && this.timerState.isPaused) {
      this.timerState.isPaused = false;
      this.callbacks.onPerformanceResume();
      console.log('AutoReloadService: Resumed after performance issue resolved');
    }
  }

  /**
   * Get current timer state
   */
  public getTimerState(): Readonly<AutoReloadTimerState> {
    return { ...this.timerState };
  }

  /**
   * Check if service is currently active
   */
  public isActive(): boolean {
    return this.timerState.isActive && !this.isDestroyed;
  }

  /**
   * Destroy the service and cleanup all resources
   */
  public destroy(): void {
    this.stop();
    this.isDestroyed = true;
    console.log('AutoReloadService: Destroyed');
  }

  /**
   * Private: Start the global countdown timer
   */
  private startGlobalTimer(): void {
    this.globalTimer = setInterval(() => {
      if (this.timerState.isPaused) {
        return; // Skip tick if paused
      }

      this.timerState.remainingTime = Math.max(0, this.timerState.remainingTime - 1);
      this.callbacks.onCountdownTick(this.timerState.remainingTime);

      // Trigger reload when timer reaches 0
      if (this.timerState.remainingTime <= 0) {
        this.executeStaggeredReload();
        this.resetTimer();
      }
    }, 1000); // Tick every second
  }

  /**
   * Private: Start performance monitoring
   */
  private startPerformanceMonitoring(): void {
    this.performanceMonitorTimer = setInterval(() => {
      // This will be called by external performance monitoring
      // The actual performance check is done via checkPerformanceAndAdjust method
    }, 5000); // Check every 5 seconds
  }

  /**
   * Check performance metrics and adjust reload behavior
   */
  public checkPerformanceAndAdjust(performanceState: PerformanceState): void {
    if (!this.timerState.isActive || this.isDestroyed) {
      return;
    }

    const { memoryUsage, activeWebViews } = performanceState;

    // Check memory threshold
    if (memoryUsage > this.config.performanceThreshold) {
      this.pauseForPerformance(`High memory usage: ${memoryUsage}MB`);
      return;
    }

    // Check if too many WebViews are active
    if (activeWebViews > this.config.maxConcurrentReloads * 2) {
      this.pauseForPerformance(`Too many active WebViews: ${activeWebViews}`);
      return;
    }

    // Resume if previously paused and conditions are good
    if (this.timerState.isPaused && 
        memoryUsage < this.config.performanceThreshold * 0.8 && 
        activeWebViews <= this.config.maxConcurrentReloads) {
      this.resumeFromPerformance();
    }
  }

  /**
   * Private: Execute staggered reload of WebViews
   */
  private executeStaggeredReload(): void {
    if (this.timerState.staggeredReloads.length === 0) {
      return;
    }

    this.timerState.lastTrigger = new Date();
    
    // Create a copy of the WebView indices for staggered processing
    const webViewsToReload = [...this.timerState.staggeredReloads];
    this.timerState.staggeredReloads = webViewsToReload;
    
    // Start staggered reload process
    this.processStaggeredReloadQueue();
  }

  /**
   * Private: Process the staggered reload queue
   */
  private processStaggeredReloadQueue(): void {
    if (this.timerState.staggeredReloads.length === 0) {
      return;
    }

    // Take up to maxConcurrentReloads from the queue
    const batchSize = Math.min(this.config.maxConcurrentReloads, this.timerState.staggeredReloads.length);
    const currentBatch = this.timerState.staggeredReloads.splice(0, batchSize);

    // Trigger reload for current batch with staggered delays
    currentBatch.forEach((webViewIndex, index) => {
      const delay = index * this.config.staggerDelay;
      if (delay === 0) {
        // First one is immediate
        this.callbacks.onStaggeredReload(webViewIndex);
      } else {
        setTimeout(() => {
          this.callbacks.onStaggeredReload(webViewIndex);
        }, delay);
      }
    });

    // Schedule next batch if there are more WebViews to reload
    if (this.timerState.staggeredReloads.length > 0) {
      const nextBatchDelay = batchSize * this.config.staggerDelay + 1000; // Add 1 second buffer between batches
      this.staggerTimer = setTimeout(() => {
        this.processStaggeredReloadQueue();
      }, nextBatchDelay);
    }
  }

  /**
   * Private: Reset timer for next cycle
   */
  private resetTimer(): void {
    this.timerState.remainingTime = this.timerState.interval * 60;
    this.timerState.nextTrigger = new Date(Date.now() + this.timerState.interval * 60 * 1000);
  }

  /**
   * Private: Clear all timers
   */
  private clearAllTimers(): void {
    if (this.globalTimer) {
      clearInterval(this.globalTimer);
      this.globalTimer = null;
    }

    if (this.staggerTimer) {
      clearTimeout(this.staggerTimer);
      this.staggerTimer = null;
    }

    if (this.performanceMonitorTimer) {
      clearInterval(this.performanceMonitorTimer);
      this.performanceMonitorTimer = null;
    }
  }
}

/**
 * Default configuration for AutoReloadService
 */
export const defaultAutoReloadServiceConfig: AutoReloadServiceConfig = {
  minInterval: 1,
  maxInterval: 10,
  staggerDelay: 500,
  performanceThreshold: 400,
  maxConcurrentReloads: 3,
};

/**
 * Utility function to create AutoReloadService with default config
 */
export const createAutoReloadService = (
  callbacks: AutoReloadCallbacks,
  config?: Partial<AutoReloadServiceConfig>
): AutoReloadService => {
  return new AutoReloadService(config, callbacks);
};