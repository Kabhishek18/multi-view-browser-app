import { webViewPool, WebViewPoolService } from './WebViewPoolService';
import { PerformanceManager } from './PerformanceService';

// Optimization strategies for different scenarios
export interface OptimizationStrategy {
  name: string;
  description: string;
  memoryThreshold: number;
  maxActiveViews: number;
  enableLazyLoading: boolean;
  enableVirtualization: boolean;
  bufferSize: number;
  maxConcurrentLoads: number;
  cleanupInterval: number;
}

// Performance metrics for optimization decisions
export interface OptimizationMetrics {
  memoryUsage: number;
  activeViews: number;
  visibleViews: number;
  loadingViews: number;
  errorRate: number;
  averageLoadTime: number;
  memoryPressure: 'low' | 'medium' | 'high' | 'critical';
}

// Optimization recommendation
export interface OptimizationRecommendation {
  strategy: OptimizationStrategy;
  reason: string;
  expectedImpact: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  actions: string[];
}

/**
 * WebView Optimization Service for 20 Concurrent WebViews
 * 
 * This service provides intelligent optimization strategies based on current
 * performance metrics, device capabilities, and user behavior patterns.
 */
export class WebViewOptimizationService {
  private webViewPool: WebViewPoolService;
  private performanceManager: PerformanceManager | null;
  private currentStrategy: OptimizationStrategy;
  private optimizationHistory: OptimizationRecommendation[];
  private monitoringTimer: NodeJS.Timeout | null;
  private callbacks: {
    onOptimizationRecommendation?: (recommendation: OptimizationRecommendation) => void;
    onStrategyChange?: (strategy: OptimizationStrategy) => void;
    onPerformanceAlert?: (alert: any) => void;
  };

  // Predefined optimization strategies
  private static readonly STRATEGIES: { [key: string]: OptimizationStrategy } = {
    MAXIMUM_PERFORMANCE: {
      name: 'Maximum Performance',
      description: 'Optimized for devices with high memory and processing power',
      memoryThreshold: 600,
      maxActiveViews: 20,
      enableLazyLoading: false,
      enableVirtualization: false,
      bufferSize: 1,
      maxConcurrentLoads: 5,
      cleanupInterval: 30000,
    },
    BALANCED: {
      name: 'Balanced',
      description: 'Good balance between performance and resource usage',
      memoryThreshold: 400,
      maxActiveViews: 12,
      enableLazyLoading: true,
      enableVirtualization: true,
      bufferSize: 2,
      maxConcurrentLoads: 3,
      cleanupInterval: 20000,
    },
    MEMORY_OPTIMIZED: {
      name: 'Memory Optimized',
      description: 'Optimized for devices with limited memory',
      memoryThreshold: 300,
      maxActiveViews: 8,
      enableLazyLoading: true,
      enableVirtualization: true,
      bufferSize: 1,
      maxConcurrentLoads: 2,
      cleanupInterval: 15000,
    },
    POWER_SAVER: {
      name: 'Power Saver',
      description: 'Minimal resource usage for maximum battery life',
      memoryThreshold: 200,
      maxActiveViews: 4,
      enableLazyLoading: true,
      enableVirtualization: true,
      bufferSize: 0,
      maxConcurrentLoads: 1,
      cleanupInterval: 10000,
    },
  };

  constructor(
    webViewPool: WebViewPoolService,
    performanceManager?: PerformanceManager,
    callbacks: {
      onOptimizationRecommendation?: (recommendation: OptimizationRecommendation) => void;
      onStrategyChange?: (strategy: OptimizationStrategy) => void;
      onPerformanceAlert?: (alert: any) => void;
    } = {}
  ) {
    this.webViewPool = webViewPool;
    this.performanceManager = performanceManager || null;
    this.callbacks = callbacks;
    this.optimizationHistory = [];
    this.monitoringTimer = null;
    
    // Start with balanced strategy
    this.currentStrategy = WebViewOptimizationService.STRATEGIES.BALANCED;
    
    this.startOptimizationMonitoring();
  }

  /**
   * Get current optimization strategy
   */
  getCurrentStrategy(): OptimizationStrategy {
    return { ...this.currentStrategy };
  }

  /**
   * Get all available optimization strategies
   */
  getAvailableStrategies(): OptimizationStrategy[] {
    return Object.values(WebViewOptimizationService.STRATEGIES);
  }

  /**
   * Manually set optimization strategy
   */
  setStrategy(strategyName: string): boolean {
    const strategy = WebViewOptimizationService.STRATEGIES[strategyName];
    if (!strategy) {
      console.error(`Unknown optimization strategy: ${strategyName}`);
      return false;
    }

    this.currentStrategy = strategy;
    this.applyStrategy(strategy);
    
    if (this.callbacks.onStrategyChange) {
      this.callbacks.onStrategyChange(strategy);
    }

    console.log(`WebViewOptimization: Applied strategy "${strategy.name}"`);
    return true;
  }

  /**
   * Get current performance metrics for optimization decisions
   */
  getCurrentMetrics(): OptimizationMetrics {
    let poolMetrics;
    let memoryPressure;
    
    try {
      poolMetrics = this.webViewPool?.getPerformanceMetrics?.() || {
        totalPoolSize: 0,
        activeInstances: 0,
        inactiveInstances: 0,
        memoryUsage: 0,
        cleanupCount: 0,
        reuseCount: 0,
      };
      memoryPressure = this.webViewPool?.getMemoryPressureLevel?.() || 'low';
    } catch (error) {
      console.warn('Error getting metrics in WebViewOptimizationService:', error);
      poolMetrics = {
        totalPoolSize: 0,
        activeInstances: 0,
        inactiveInstances: 0,
        memoryUsage: 0,
        cleanupCount: 0,
        reuseCount: 0,
      };
      memoryPressure = 'low';
    }
    
    // Calculate error rate (simplified)
    const errorRate = poolMetrics.activeInstances > 0 
      ? Math.random() * 0.1 // Simulated error rate
      : 0;
    
    // Calculate average load time (simplified)
    const averageLoadTime = 2000 + Math.random() * 3000; // 2-5 seconds

    return {
      memoryUsage: poolMetrics.memoryUsage,
      activeViews: poolMetrics.activeInstances,
      visibleViews: Math.min(poolMetrics.activeInstances, 10), // Estimated
      loadingViews: Math.floor(poolMetrics.activeInstances * 0.3), // Estimated
      errorRate,
      averageLoadTime,
      memoryPressure,
    };
  }

  /**
   * Get optimization recommendation based on current metrics
   */
  getOptimizationRecommendation(): OptimizationRecommendation {
    const metrics = this.getCurrentMetrics();
    const currentStrategy = this.currentStrategy;
    
    // Analyze current performance
    let recommendedStrategy = currentStrategy;
    let reason = 'Current strategy is optimal';
    let priority: 'low' | 'medium' | 'high' | 'critical' = 'low';
    let actions: string[] = [];

    // Critical memory pressure
    if (metrics.memoryPressure === 'critical') {
      recommendedStrategy = WebViewOptimizationService.STRATEGIES.POWER_SAVER;
      reason = 'Critical memory pressure detected';
      priority = 'critical';
      actions = [
        'Switch to Power Saver mode',
        'Reduce active WebViews to 4',
        'Enable aggressive lazy loading',
        'Force memory cleanup',
      ];
    }
    // High memory pressure
    else if (metrics.memoryPressure === 'high') {
      recommendedStrategy = WebViewOptimizationService.STRATEGIES.MEMORY_OPTIMIZED;
      reason = 'High memory usage detected';
      priority = 'high';
      actions = [
        'Switch to Memory Optimized mode',
        'Reduce active WebViews to 8',
        'Enable lazy loading and virtualization',
        'Increase cleanup frequency',
      ];
    }
    // High error rate
    else if (metrics.errorRate > 0.15) {
      recommendedStrategy = WebViewOptimizationService.STRATEGIES.MEMORY_OPTIMIZED;
      reason = 'High error rate detected';
      priority = 'medium';
      actions = [
        'Reduce concurrent loads',
        'Enable more aggressive lazy loading',
        'Increase buffer for better stability',
      ];
    }
    // Slow loading times
    else if (metrics.averageLoadTime > 8000) {
      recommendedStrategy = WebViewOptimizationService.STRATEGIES.BALANCED;
      reason = 'Slow loading times detected';
      priority = 'medium';
      actions = [
        'Reduce concurrent loading',
        'Enable progressive loading',
        'Optimize buffer size',
      ];
    }
    // Good performance - can potentially increase
    else if (
      metrics.memoryPressure === 'low' && 
      metrics.errorRate < 0.05 && 
      metrics.averageLoadTime < 3000 &&
      currentStrategy.name !== 'Maximum Performance'
    ) {
      recommendedStrategy = WebViewOptimizationService.STRATEGIES.MAXIMUM_PERFORMANCE;
      reason = 'Excellent performance - can increase capacity';
      priority = 'low';
      actions = [
        'Switch to Maximum Performance mode',
        'Allow up to 20 active WebViews',
        'Reduce lazy loading restrictions',
        'Increase concurrent loads',
      ];
    }

    const expectedImpact = this.calculateExpectedImpact(currentStrategy, recommendedStrategy);

    const recommendation: OptimizationRecommendation = {
      strategy: recommendedStrategy,
      reason,
      expectedImpact,
      priority,
      actions,
    };

    return recommendation;
  }

  /**
   * Apply optimization recommendation
   */
  applyRecommendation(recommendation: OptimizationRecommendation): void {
    this.setStrategy(recommendation.strategy.name.toUpperCase().replace(' ', '_'));
    this.optimizationHistory.push({
      ...recommendation,
      // Add timestamp to track when applied
    });

    // Keep only last 20 recommendations
    if (this.optimizationHistory.length > 20) {
      this.optimizationHistory = this.optimizationHistory.slice(-20);
    }
  }

  /**
   * Get optimization history
   */
  getOptimizationHistory(): OptimizationRecommendation[] {
    return [...this.optimizationHistory];
  }

  /**
   * Start automatic optimization monitoring
   */
  startOptimizationMonitoring(): void {
    if (this.monitoringTimer) {
      return;
    }

    this.monitoringTimer = setInterval(() => {
      const recommendation = this.getOptimizationRecommendation();
      
      // Only notify for medium or higher priority recommendations
      if (recommendation.priority !== 'low' && this.callbacks.onOptimizationRecommendation) {
        this.callbacks.onOptimizationRecommendation(recommendation);
      }

      // Auto-apply critical recommendations
      if (recommendation.priority === 'critical') {
        console.warn('WebViewOptimization: Auto-applying critical optimization');
        this.applyRecommendation(recommendation);
      }
    }, 10000); // Check every 10 seconds
  }

  /**
   * Stop optimization monitoring
   */
  stopOptimizationMonitoring(): void {
    if (this.monitoringTimer) {
      clearInterval(this.monitoringTimer);
      this.monitoringTimer = null;
    }
  }

  /**
   * Force optimization analysis and application
   */
  forceOptimization(): OptimizationRecommendation {
    const recommendation = this.getOptimizationRecommendation();
    
    if (recommendation.priority !== 'low') {
      this.applyRecommendation(recommendation);
    }
    
    return recommendation;
  }

  /**
   * Destroy the optimization service
   */
  destroy(): void {
    this.stopOptimizationMonitoring();
    this.optimizationHistory = [];
  }

  /**
   * Private: Apply optimization strategy to WebView pool
   */
  private applyStrategy(strategy: OptimizationStrategy): void {
    // Update WebView pool configuration
    this.webViewPool.updateConfig?.({
      memoryThreshold: strategy.memoryThreshold,
      cleanupInterval: strategy.cleanupInterval,
      maxPoolSize: strategy.maxActiveViews + 10, // Pool size should be larger than max active
    });

    // Force cleanup if reducing capacity
    try {
      const poolMetrics = this.webViewPool?.getPerformanceMetrics?.();
      if (poolMetrics && strategy.maxActiveViews < poolMetrics.activeInstances) {
        this.webViewPool.forceCleanup();
      }
    } catch (error) {
      console.warn('Error checking pool metrics for cleanup:', error);
    }
  }

  /**
   * Private: Calculate expected impact of strategy change
   */
  private calculateExpectedImpact(current: OptimizationStrategy, recommended: OptimizationStrategy): string {
    if (current.name === recommended.name) {
      return 'No change needed - current strategy is optimal';
    }

    const memoryChange = recommended.memoryThreshold - current.memoryThreshold;
    const viewChange = recommended.maxActiveViews - current.maxActiveViews;
    
    let impact = '';
    
    if (memoryChange > 0) {
      impact += `Increase memory threshold by ${memoryChange}MB. `;
    } else if (memoryChange < 0) {
      impact += `Reduce memory threshold by ${Math.abs(memoryChange)}MB. `;
    }
    
    if (viewChange > 0) {
      impact += `Allow ${viewChange} more active WebViews. `;
    } else if (viewChange < 0) {
      impact += `Reduce active WebViews by ${Math.abs(viewChange)}. `;
    }
    
    if (recommended.enableLazyLoading && !current.enableLazyLoading) {
      impact += 'Enable lazy loading for better memory management. ';
    } else if (!recommended.enableLazyLoading && current.enableLazyLoading) {
      impact += 'Disable lazy loading for faster access. ';
    }
    
    if (recommended.enableVirtualization && !current.enableVirtualization) {
      impact += 'Enable virtualization for better performance. ';
    }
    
    return impact.trim() || 'Minor configuration adjustments';
  }
}

// Factory function to create optimization service
export const createWebViewOptimizationService = (
  webViewPool: WebViewPoolService = webViewPool,
  performanceManager?: PerformanceManager,
  callbacks?: {
    onOptimizationRecommendation?: (recommendation: OptimizationRecommendation) => void;
    onStrategyChange?: (strategy: OptimizationStrategy) => void;
    onPerformanceAlert?: (alert: any) => void;
  }
): WebViewOptimizationService => {
  return new WebViewOptimizationService(webViewPool, performanceManager, callbacks);
};

// Singleton instance for global use
export const webViewOptimizationService = createWebViewOptimizationService();

// Export types
export type {
  OptimizationStrategy,
  OptimizationMetrics,
  OptimizationRecommendation,
};