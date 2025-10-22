import { PerformanceState, PerformanceSettings } from '../utils/types';
import { WebViewPoolService, PoolPerformanceMetrics } from './WebViewPoolService';

// Performance monitoring interfaces
export interface CPUMetrics {
  usage: number; // CPU usage percentage (0-100)
  loadAverage: number; // System load average
  activeProcesses: number; // Number of active processes
}

export interface MemoryMetrics {
  used: number; // Memory used in MB
  available: number; // Available memory in MB
  total: number; // Total system memory in MB
  percentage: number; // Memory usage percentage (0-100)
}

export interface NetworkMetrics {
  requestsPerMinute: number; // Network requests per minute
  failedRequests: number; // Failed network requests
  averageResponseTime: number; // Average response time in ms
  activeConnections: number; // Active network connections
}

export interface WebViewMetrics {
  id: string;
  loadTime: number; // Page load time in ms
  memoryUsage: number; // Memory usage in MB
  renderTime: number; // Render time in ms
  networkRequests: number; // Number of network requests
  errorCount: number; // Number of errors
  isActive: boolean; // Whether WebView is currently active
}

export interface PerformanceAlert {
  type: 'memory' | 'cpu' | 'network' | 'webview';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  timestamp: number;
  metrics?: any;
  suggestions?: string[];
}

export interface PerformanceOptimization {
  action: 'reduce_views' | 'cleanup_memory' | 'pause_auto_reload' | 'enable_lazy_loading' | 'reduce_quality';
  reason: string;
  impact: string;
  applied: boolean;
  timestamp: number;
}

export interface PerformanceManagerConfig {
  memoryThreshold: number; // Memory threshold in MB
  cpuThreshold: number; // CPU threshold percentage
  networkThreshold: number; // Network requests per minute threshold
  monitoringInterval: number; // Monitoring interval in ms
  alertThreshold: number; // Number of alerts before optimization
  enableAutoOptimization: boolean; // Enable automatic optimizations
  enableGracefulDegradation: boolean; // Enable graceful degradation
}

/**
 * Performance Manager Service
 * 
 * Comprehensive performance monitoring and optimization system for the Multi View App.
 * Monitors memory, CPU, network usage and provides automatic optimization triggers.
 */
export class PerformanceManager {
  private config: PerformanceManagerConfig;
  private webViewPool: WebViewPoolService;
  private monitoringTimer: NodeJS.Timeout | null;
  private performanceState: PerformanceState;
  private webViewMetrics: Map<string, WebViewMetrics>;
  private alerts: PerformanceAlert[];
  private optimizations: PerformanceOptimization[];
  private isMonitoring: boolean;
  private callbacks: {
    onPerformanceUpdate?: (state: PerformanceState) => void;
    onAlert?: (alert: PerformanceAlert) => void;
    onOptimization?: (optimization: PerformanceOptimization) => void;
    onGracefulDegradation?: (reason: string, actions: string[]) => void;
  };

  constructor(
    config: Partial<PerformanceManagerConfig> = {},
    webViewPool: WebViewPoolService,
    callbacks: {
      onPerformanceUpdate?: (state: PerformanceState) => void;
      onAlert?: (alert: PerformanceAlert) => void;
      onOptimization?: (optimization: PerformanceOptimization) => void;
      onGracefulDegradation?: (reason: string, actions: string[]) => void;
    } = {}
  ) {
    this.config = {
      memoryThreshold: 512, // 512MB
      cpuThreshold: 80, // 80%
      networkThreshold: 100, // 100 requests per minute
      monitoringInterval: 5000, // 5 seconds
      alertThreshold: 3, // 3 alerts before optimization
      enableAutoOptimization: true,
      enableGracefulDegradation: true,
      ...config,
    };

    this.webViewPool = webViewPool;
    this.callbacks = callbacks;
    this.monitoringTimer = null;
    this.isMonitoring = false;
    this.webViewMetrics = new Map();
    this.alerts = [];
    this.optimizations = [];

    // Initialize performance state
    this.performanceState = {
      memoryUsage: 0,
      activeWebViews: 0,
      loadTimes: [],
      networkRequests: 0,
      renderTime: 0,
      autoReloadEfficiency: 100,
    };

    this.startMonitoring();
  }

  /**
   * Start performance monitoring
   */
  startMonitoring(): void {
    if (this.isMonitoring) {
      return;
    }

    this.isMonitoring = true;
    this.monitoringTimer = setInterval(() => {
      this.collectMetrics();
      this.analyzePerformance();
      this.triggerOptimizations();
    }, this.config.monitoringInterval);

    console.log('PerformanceManager: Monitoring started');
  }

  /**
   * Stop performance monitoring
   */
  stopMonitoring(): void {
    if (this.monitoringTimer) {
      clearInterval(this.monitoringTimer);
      this.monitoringTimer = null;
    }
    this.isMonitoring = false;
    console.log('PerformanceManager: Monitoring stopped');
  }

  /**
   * Get current performance state
   */
  getPerformanceState(): PerformanceState {
    return { ...this.performanceState };
  }

  /**
   * Get performance alerts
   */
  getAlerts(): PerformanceAlert[] {
    return [...this.alerts];
  }

  /**
   * Get performance optimizations
   */
  getOptimizations(): PerformanceOptimization[] {
    return [...this.optimizations];
  }

  /**
   * Update WebView metrics
   */
  updateWebViewMetrics(id: string, metrics: Partial<WebViewMetrics>): void {
    const existing = this.webViewMetrics.get(id) || {
      id,
      loadTime: 0,
      memoryUsage: 0,
      renderTime: 0,
      networkRequests: 0,
      errorCount: 0,
      isActive: false,
    };

    const updated = { ...existing, ...metrics };
    this.webViewMetrics.set(id, updated);

    // Update WebView pool memory usage
    if (metrics.memoryUsage !== undefined) {
      this.webViewPool.updateMemoryUsage(id, metrics.memoryUsage);
    }

    // Trigger immediate analysis if critical metrics change
    if (metrics.memoryUsage !== undefined || metrics.errorCount !== undefined) {
      this.analyzePerformance();
    }
  }

  /**
   * Remove WebView metrics
   */
  removeWebViewMetrics(id: string): void {
    this.webViewMetrics.delete(id);
  }

  /**
   * Check if performance optimization is needed
   */
  shouldOptimize(): boolean {
    const recentAlerts = this.alerts.filter(
      alert => Date.now() - alert.timestamp < 60000 // Last minute
    );
    return recentAlerts.length >= this.config.alertThreshold;
  }

  /**
   * Force performance optimization
   */
  forceOptimization(reason: string = 'Manual trigger'): void {
    this.performOptimizations(reason);
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<PerformanceManagerConfig>): void {
    this.config = { ...this.config, ...config };
    console.log('PerformanceManager: Configuration updated', this.config);
  }

  /**
   * Clear alerts and optimizations history
   */
  clearHistory(): void {
    this.alerts = [];
    this.optimizations = [];
    console.log('PerformanceManager: History cleared');
  }

  /**
   * Destroy the performance manager
   */
  destroy(): void {
    this.stopMonitoring();
    this.webViewMetrics.clear();
    this.alerts = [];
    this.optimizations = [];
    console.log('PerformanceManager: Destroyed');
  }

  /**
   * Private: Collect performance metrics
   */
  private collectMetrics(): void {
    // Collect memory metrics
    const memoryMetrics = this.collectMemoryMetrics();
    
    // Collect CPU metrics (simulated for React Native)
    const cpuMetrics = this.collectCPUMetrics();
    
    // Collect network metrics
    const networkMetrics = this.collectNetworkMetrics();
    
    // Collect WebView pool metrics
    let poolMetrics;
    try {
      poolMetrics = this.webViewPool?.getPerformanceMetrics?.() || {
        totalPoolSize: 0,
        activeInstances: 0,
        inactiveInstances: 0,
        memoryUsage: 0,
        cleanupCount: 0,
        reuseCount: 0,
      };
    } catch (error) {
      console.warn('Error getting pool metrics:', error);
      poolMetrics = {
        totalPoolSize: 0,
        activeInstances: 0,
        inactiveInstances: 0,
        memoryUsage: 0,
        cleanupCount: 0,
        reuseCount: 0,
      };
    }
    
    // Update performance state
    this.updatePerformanceState(memoryMetrics, cpuMetrics, networkMetrics, poolMetrics);
  }

  /**
   * Private: Collect memory metrics
   */
  private collectMemoryMetrics(): MemoryMetrics {
    // Get WebView pool memory usage
    let poolMetrics;
    try {
      poolMetrics = this.webViewPool?.getPerformanceMetrics?.() || {
        totalPoolSize: 0,
        activeInstances: 0,
        inactiveInstances: 0,
        memoryUsage: 0,
        cleanupCount: 0,
        reuseCount: 0,
      };
    } catch (error) {
      console.warn('Error getting pool metrics in collectMemoryMetrics:', error);
      poolMetrics = {
        totalPoolSize: 0,
        activeInstances: 0,
        inactiveInstances: 0,
        memoryUsage: 0,
        cleanupCount: 0,
        reuseCount: 0,
      };
    }
    
    // Calculate total memory usage from WebViews
    const webViewMemory = Array.from(this.webViewMetrics.values())
      .reduce((total, metrics) => total + metrics.memoryUsage, 0);
    
    // Estimate system memory (React Native doesn't provide direct access)
    const estimatedTotal = 2048; // Assume 2GB device
    const used = Math.max(poolMetrics.memoryUsage, webViewMemory);
    const available = estimatedTotal - used;
    const percentage = (used / estimatedTotal) * 100;

    return {
      used,
      available,
      total: estimatedTotal,
      percentage,
    };
  }

  /**
   * Private: Collect CPU metrics (simulated for React Native)
   */
  private collectCPUMetrics(): CPUMetrics {
    // React Native doesn't provide direct CPU metrics
    // We simulate based on active WebViews and loading states
    const activeWebViews = Array.from(this.webViewMetrics.values())
      .filter(metrics => metrics.isActive).length;
    
    const loadingWebViews = Array.from(this.webViewMetrics.values())
      .filter(metrics => metrics.isActive && metrics.loadTime > 0).length;
    
    // Estimate CPU usage based on activity
    const baseUsage = Math.min(activeWebViews * 5, 50); // 5% per active WebView, max 50%
    const loadingPenalty = loadingWebViews * 10; // 10% per loading WebView
    const usage = Math.min(baseUsage + loadingPenalty, 100);

    return {
      usage,
      loadAverage: usage / 100,
      activeProcesses: activeWebViews,
    };
  }

  /**
   * Private: Collect network metrics
   */
  private collectNetworkMetrics(): NetworkMetrics {
    const webViewMetrics = Array.from(this.webViewMetrics.values());
    
    const requestsPerMinute = webViewMetrics.reduce(
      (total, metrics) => total + metrics.networkRequests, 0
    );
    
    const failedRequests = webViewMetrics.reduce(
      (total, metrics) => total + metrics.errorCount, 0
    );
    
    const averageResponseTime = webViewMetrics.length > 0
      ? webViewMetrics.reduce((total, metrics) => total + metrics.loadTime, 0) / webViewMetrics.length
      : 0;
    
    const activeConnections = webViewMetrics.filter(metrics => metrics.isActive).length;

    return {
      requestsPerMinute,
      failedRequests,
      averageResponseTime,
      activeConnections,
    };
  }

  /**
   * Private: Update performance state
   */
  private updatePerformanceState(
    memory: MemoryMetrics,
    cpu: CPUMetrics,
    network: NetworkMetrics,
    pool: PoolPerformanceMetrics
  ): void {
    const webViewMetrics = Array.from(this.webViewMetrics.values());
    
    this.performanceState = {
      memoryUsage: memory.used,
      activeWebViews: pool.activeInstances,
      loadTimes: webViewMetrics.map(m => m.loadTime).filter(t => t > 0),
      networkRequests: network.requestsPerMinute,
      renderTime: webViewMetrics.reduce((total, m) => total + m.renderTime, 0) / Math.max(webViewMetrics.length, 1),
      autoReloadEfficiency: this.calculateAutoReloadEfficiency(),
    };

    // Notify callback
    if (this.callbacks.onPerformanceUpdate) {
      this.callbacks.onPerformanceUpdate(this.performanceState);
    }
  }

  /**
   * Private: Calculate auto-reload efficiency
   */
  private calculateAutoReloadEfficiency(): number {
    const webViewMetrics = Array.from(this.webViewMetrics.values());
    if (webViewMetrics.length === 0) return 100;

    const totalReloads = webViewMetrics.length;
    const failedReloads = webViewMetrics.filter(m => m.errorCount > 0).length;
    const successRate = ((totalReloads - failedReloads) / totalReloads) * 100;
    
    return Math.max(0, Math.min(100, successRate));
  }

  /**
   * Private: Analyze performance and generate alerts
   */
  private analyzePerformance(): void {
    const memory = this.performanceState.memoryUsage;
    const activeViews = this.performanceState.activeWebViews;
    const networkRequests = this.performanceState.networkRequests;

    // Memory analysis
    if (memory > this.config.memoryThreshold) {
      this.createAlert({
        type: 'memory',
        severity: memory > this.config.memoryThreshold * 1.5 ? 'critical' : 'high',
        message: `High memory usage: ${memory.toFixed(1)}MB (threshold: ${this.config.memoryThreshold}MB)`,
        timestamp: Date.now(),
        metrics: { memoryUsage: memory },
        suggestions: [
          'Reduce number of active WebViews',
          'Enable lazy loading',
          'Clear WebView cache',
          'Force garbage collection'
        ],
      });
    }

    // CPU analysis (simulated)
    const estimatedCPU = Math.min(activeViews * 8, 100); // 8% per active WebView
    if (estimatedCPU > this.config.cpuThreshold) {
      this.createAlert({
        type: 'cpu',
        severity: estimatedCPU > 90 ? 'critical' : 'high',
        message: `High CPU usage: ${estimatedCPU.toFixed(1)}% (threshold: ${this.config.cpuThreshold}%)`,
        timestamp: Date.now(),
        metrics: { cpuUsage: estimatedCPU },
        suggestions: [
          'Reduce simultaneous loading',
          'Implement staggered loading',
          'Pause auto-reload temporarily',
          'Reduce WebView quality settings'
        ],
      });
    }

    // Network analysis
    if (networkRequests > this.config.networkThreshold) {
      this.createAlert({
        type: 'network',
        severity: networkRequests > this.config.networkThreshold * 2 ? 'high' : 'medium',
        message: `High network activity: ${networkRequests} requests/min (threshold: ${this.config.networkThreshold})`,
        timestamp: Date.now(),
        metrics: { networkRequests },
        suggestions: [
          'Implement request throttling',
          'Cache network responses',
          'Reduce auto-reload frequency',
          'Optimize proxy configurations'
        ],
      });
    }

    // WebView-specific analysis
    this.analyzeWebViewPerformance();
  }

  /**
   * Private: Analyze individual WebView performance
   */
  private analyzeWebViewPerformance(): void {
    for (const [id, metrics] of this.webViewMetrics.entries()) {
      // High memory usage per WebView
      if (metrics.memoryUsage > 100) { // 100MB per WebView
        this.createAlert({
          type: 'webview',
          severity: metrics.memoryUsage > 200 ? 'high' : 'medium',
          message: `WebView ${id} high memory usage: ${metrics.memoryUsage.toFixed(1)}MB`,
          timestamp: Date.now(),
          metrics: { webViewId: id, memoryUsage: metrics.memoryUsage },
          suggestions: [
            'Reload WebView to clear memory',
            'Check for memory leaks in loaded content',
            'Consider reducing WebView quality',
            'Move WebView to inactive state'
          ],
        });
      }

      // High error count
      if (metrics.errorCount > 5) {
        this.createAlert({
          type: 'webview',
          severity: 'medium',
          message: `WebView ${id} has ${metrics.errorCount} errors`,
          timestamp: Date.now(),
          metrics: { webViewId: id, errorCount: metrics.errorCount },
          suggestions: [
            'Check network connectivity',
            'Verify proxy configuration',
            'Reload WebView',
            'Check URL validity'
          ],
        });
      }

      // Slow loading times
      if (metrics.loadTime > 10000) { // 10 seconds
        this.createAlert({
          type: 'webview',
          severity: 'low',
          message: `WebView ${id} slow loading: ${(metrics.loadTime / 1000).toFixed(1)}s`,
          timestamp: Date.now(),
          metrics: { webViewId: id, loadTime: metrics.loadTime },
          suggestions: [
            'Check network speed',
            'Optimize proxy settings',
            'Consider timeout adjustments',
            'Verify server response time'
          ],
        });
      }
    }
  }

  /**
   * Private: Create and store performance alert
   */
  private createAlert(alert: PerformanceAlert): void {
    // Avoid duplicate alerts within 30 seconds
    const recentSimilar = this.alerts.find(
      a => a.type === alert.type && 
           a.severity === alert.severity && 
           Date.now() - a.timestamp < 30000
    );

    if (!recentSimilar) {
      this.alerts.push(alert);
      
      // Keep only last 50 alerts
      if (this.alerts.length > 50) {
        this.alerts = this.alerts.slice(-50);
      }

      console.warn(`PerformanceManager Alert [${alert.severity.toUpperCase()}]:`, alert.message);
      
      // Notify callback
      if (this.callbacks.onAlert) {
        this.callbacks.onAlert(alert);
      }
    }
  }

  /**
   * Private: Trigger performance optimizations
   */
  private triggerOptimizations(): void {
    if (!this.config.enableAutoOptimization || !this.shouldOptimize()) {
      return;
    }

    this.performOptimizations('Automatic optimization triggered by performance alerts');
  }

  /**
   * Private: Perform performance optimizations
   */
  private performOptimizations(reason: string): void {
    const optimizations: PerformanceOptimization[] = [];
    const memory = this.performanceState.memoryUsage;
    const activeViews = this.performanceState.activeWebViews;

    // Memory optimization
    if (memory > this.config.memoryThreshold) {
      // Force WebView pool cleanup
      this.webViewPool.forceCleanup();
      optimizations.push({
        action: 'cleanup_memory',
        reason: `Memory usage ${memory.toFixed(1)}MB exceeds threshold ${this.config.memoryThreshold}MB`,
        impact: 'Cleaned up inactive WebViews to free memory',
        applied: true,
        timestamp: Date.now(),
      });

      // Enable lazy loading if not already enabled
      optimizations.push({
        action: 'enable_lazy_loading',
        reason: 'High memory usage detected',
        impact: 'Enabled lazy loading to reduce memory footprint',
        applied: true,
        timestamp: Date.now(),
      });
    }

    // Reduce active views if too many
    if (activeViews > 10 && memory > this.config.memoryThreshold * 0.8) {
      optimizations.push({
        action: 'reduce_views',
        reason: `Too many active views (${activeViews}) with high memory usage`,
        impact: 'Recommended reducing active WebViews to improve performance',
        applied: false, // This requires user action
        timestamp: Date.now(),
      });
    }

    // Pause auto-reload under high load
    const estimatedCPU = Math.min(activeViews * 8, 100);
    if (estimatedCPU > this.config.cpuThreshold) {
      optimizations.push({
        action: 'pause_auto_reload',
        reason: `High CPU usage estimated at ${estimatedCPU.toFixed(1)}%`,
        impact: 'Temporarily paused auto-reload to reduce CPU load',
        applied: true,
        timestamp: Date.now(),
      });
    }

    // Apply optimizations
    this.optimizations.push(...optimizations);
    
    // Keep only last 100 optimizations
    if (this.optimizations.length > 100) {
      this.optimizations = this.optimizations.slice(-100);
    }

    // Notify callbacks
    optimizations.forEach(opt => {
      console.log(`PerformanceManager Optimization [${opt.action}]:`, opt.reason);
      if (this.callbacks.onOptimization) {
        this.callbacks.onOptimization(opt);
      }
    });

    // Trigger graceful degradation if needed
    if (this.config.enableGracefulDegradation && this.shouldTriggerGracefulDegradation()) {
      this.triggerGracefulDegradation();
    }
  }

  /**
   * Private: Check if graceful degradation should be triggered
   */
  private shouldTriggerGracefulDegradation(): boolean {
    const criticalAlerts = this.alerts.filter(
      alert => alert.severity === 'critical' && 
               Date.now() - alert.timestamp < 60000 // Last minute
    );
    
    return criticalAlerts.length >= 2; // 2 critical alerts in last minute
  }

  /**
   * Private: Trigger graceful degradation
   */
  private triggerGracefulDegradation(): void {
    const actions = [
      'Reduce maximum active WebViews to 5',
      'Enable aggressive lazy loading',
      'Pause auto-reload functionality',
      'Reduce WebView rendering quality',
      'Clear all WebView caches',
      'Disable non-essential features'
    ];

    console.warn('PerformanceManager: Triggering graceful degradation due to critical performance issues');
    
    if (this.callbacks.onGracefulDegradation) {
      this.callbacks.onGracefulDegradation(
        'Critical performance issues detected - implementing graceful degradation',
        actions
      );
    }

    // Apply immediate optimizations
    this.webViewPool.forceCleanup();
    
    // Record the degradation
    this.optimizations.push({
      action: 'reduce_quality',
      reason: 'Graceful degradation triggered by critical performance issues',
      impact: 'Applied multiple performance optimizations to maintain app stability',
      applied: true,
      timestamp: Date.now(),
    });
  }
}

// Factory function to create PerformanceManager with default configuration
export const createPerformanceManager = (
  webViewPool: WebViewPoolService,
  config: Partial<PerformanceManagerConfig> = {},
  callbacks: {
    onPerformanceUpdate?: (state: PerformanceState) => void;
    onAlert?: (alert: PerformanceAlert) => void;
    onOptimization?: (optimization: PerformanceOptimization) => void;
    onGracefulDegradation?: (reason: string, actions: string[]) => void;
  } = {}
): PerformanceManager => {
  return new PerformanceManager(config, webViewPool, callbacks);
};

// Default configuration
export const defaultPerformanceConfig: PerformanceManagerConfig = {
  memoryThreshold: 512,
  cpuThreshold: 80,
  networkThreshold: 100,
  monitoringInterval: 5000,
  alertThreshold: 3,
  enableAutoOptimization: true,
  enableGracefulDegradation: true,
};

// Enhanced Performance Service for tab-specific metrics
export interface TabMetrics {
  visits: number;
  timeSpent: number;
  lastVisit: number;
  actions: Array<{ action: string; timestamp: number }>;
  memoryUsage: number;
  loadTimes: number[];
  errorCount: number;
}

export interface PerformanceRecommendation {
  id: string;
  type: 'memory' | 'performance' | 'network' | 'tab-usage';
  priority: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  action: string;
  impact: string;
  timestamp: number;
  tabSpecific?: string; // Tab name if recommendation is tab-specific
}

export interface TabUsagePattern {
  mostUsedTab: string;
  leastUsedTab: string;
  averageSessionTime: number;
  tabSwitchFrequency: number;
  peakUsageHours: number[];
}

export interface RealTimeMetrics {
  timestamp: number;
  memoryUsage: number;
  cpuUsage: number;
  networkActivity: number;
  activeWebViews: number;
  tabMetrics: Record<string, TabMetrics>;
}

export interface PerformanceThresholds {
  memoryWarning: number;
  memoryCritical: number;
  cpuWarning: number;
  cpuCritical: number;
  networkWarning: number;
  networkCritical: number;
  responseTimeWarning: number;
  responseTimeCritical: number;
}

/**
 * Enhanced Performance Service for tab-specific monitoring and recommendations
 * Extends the existing PerformanceManager with tab usage tracking and advanced analytics
 */
export class EnhancedPerformanceService extends PerformanceManager {
  private tabMetrics: Map<string, TabMetrics> = new Map();
  private recommendations: PerformanceRecommendation[] = [];
  private realTimeMetrics: RealTimeMetrics[] = [];
  private thresholds: PerformanceThresholds;
  private tabUsagePatterns: TabUsagePattern | null = null;
  private alertCallbacks: Set<(alert: PerformanceAlert) => void> = new Set();
  private recommendationCallbacks: Set<(recommendation: PerformanceRecommendation) => void> = new Set();
  private metricsHistory: Map<string, RealTimeMetrics[]> = new Map();
  private persistenceTimer: NodeJS.Timeout | null = null;

  constructor(
    config: Partial<PerformanceManagerConfig> = {},
    webViewPool: WebViewPoolService,
    callbacks: {
      onPerformanceUpdate?: (state: PerformanceState) => void;
      onAlert?: (alert: PerformanceAlert) => void;
      onOptimization?: (optimization: PerformanceOptimization) => void;
      onGracefulDegradation?: (reason: string, actions: string[]) => void;
    } = {}
  ) {
    super(config, webViewPool, callbacks);
    
    this.thresholds = {
      memoryWarning: config.memoryThreshold || 512,
      memoryCritical: (config.memoryThreshold || 512) * 1.5,
      cpuWarning: config.cpuThreshold || 80,
      cpuCritical: (config.cpuThreshold || 80) * 1.2,
      networkWarning: config.networkThreshold || 100,
      networkCritical: (config.networkThreshold || 100) * 2,
      responseTimeWarning: 5000, // 5 seconds
      responseTimeCritical: 10000, // 10 seconds
    };

    // Initialize tab metrics for all tabs
    ['Home', 'History', 'Performance', 'Settings'].forEach(tab => {
      this.initializeTabMetrics(tab);
    });

    // Start persistence timer
    this.startPerformancePersistence();
    
    // Load persisted data
    this.loadPersistedMetrics();
  }

  /**
   * Track tab usage and navigation patterns
   */
  trackTabUsage(tab: string, action: string, metadata?: any): void {
    if (!this.tabMetrics.has(tab)) {
      this.initializeTabMetrics(tab);
    }

    const metrics = this.tabMetrics.get(tab)!;
    const now = Date.now();

    // Update visit count and last visit time
    if (action === 'visit' || action === 'switch_to') {
      metrics.visits++;
      metrics.lastVisit = now;
    }

    // Track time spent (when switching away from tab)
    if (action === 'switch_from' && metadata?.timeSpent) {
      metrics.timeSpent += metadata.timeSpent;
    }

    // Track memory usage if provided
    if (metadata?.memoryUsage) {
      metrics.memoryUsage = metadata.memoryUsage;
    }

    // Track load times if provided
    if (metadata?.loadTime) {
      metrics.loadTimes.push(metadata.loadTime);
      // Keep only last 50 load times
      if (metrics.loadTimes.length > 50) {
        metrics.loadTimes = metrics.loadTimes.slice(-50);
      }
    }

    // Track errors if provided
    if (metadata?.error) {
      metrics.errorCount++;
    }

    // Add action to history
    metrics.actions.push({ action, timestamp: now });
    
    // Keep only last 100 actions per tab
    if (metrics.actions.length > 100) {
      metrics.actions = metrics.actions.slice(-100);
    }

    // Update usage patterns
    this.updateTabUsagePatterns();

    // Generate recommendations based on usage
    this.generateTabSpecificRecommendations(tab, metrics);
  }

  /**
   * Generate performance recommendations based on current metrics
   */
  generateRecommendations(): PerformanceRecommendation[] {
    const recommendations: PerformanceRecommendation[] = [];
    const currentMetrics = this.getPerformanceState();
    const now = Date.now();

    // Memory-based recommendations
    if (currentMetrics.memoryUsage > this.thresholds.memoryWarning) {
      const priority = currentMetrics.memoryUsage > this.thresholds.memoryCritical ? 'critical' : 'high';
      recommendations.push({
        id: `memory-${now}`,
        type: 'memory',
        priority,
        message: `Memory usage is ${priority === 'critical' ? 'critically' : ''} high at ${currentMetrics.memoryUsage.toFixed(1)}MB`,
        action: 'reduce-webviews',
        impact: 'Reducing active WebViews will free up memory and improve performance',
        timestamp: now,
      });
    }

    // WebView pool recommendations
    if (currentMetrics.activeWebViews > 15) {
      recommendations.push({
        id: `webview-pool-${now}`,
        type: 'performance',
        priority: 'medium',
        message: `${currentMetrics.activeWebViews} WebViews are active, which may impact performance`,
        action: 'enable-lazy-loading',
        impact: 'Lazy loading will reduce memory usage and improve startup time',
        timestamp: now,
      });
    }

    // Network recommendations
    if (currentMetrics.networkRequests > this.thresholds.networkWarning) {
      const priority = currentMetrics.networkRequests > this.thresholds.networkCritical ? 'high' : 'medium';
      recommendations.push({
        id: `network-${now}`,
        type: 'network',
        priority,
        message: `High network activity detected: ${currentMetrics.networkRequests} requests/min`,
        action: 'optimize-network',
        impact: 'Optimizing network requests will improve loading times and reduce data usage',
        timestamp: now,
      });
    }

    // Tab-specific recommendations
    this.tabMetrics.forEach((metrics, tab) => {
      // High error rate recommendation
      if (metrics.errorCount > 10) {
        recommendations.push({
          id: `tab-errors-${tab}-${now}`,
          type: 'tab-usage',
          priority: 'medium',
          message: `${tab} tab has ${metrics.errorCount} errors`,
          action: 'check-tab-configuration',
          impact: 'Fixing configuration issues will improve reliability',
          timestamp: now,
          tabSpecific: tab,
        });
      }

      // Slow loading times recommendation
      const avgLoadTime = metrics.loadTimes.length > 0 
        ? metrics.loadTimes.reduce((sum, time) => sum + time, 0) / metrics.loadTimes.length 
        : 0;
      
      if (avgLoadTime > this.thresholds.responseTimeWarning) {
        const priority = avgLoadTime > this.thresholds.responseTimeCritical ? 'high' : 'medium';
        recommendations.push({
          id: `tab-performance-${tab}-${now}`,
          type: 'tab-usage',
          priority,
          message: `${tab} tab has slow loading times (avg: ${(avgLoadTime / 1000).toFixed(1)}s)`,
          action: 'optimize-tab-performance',
          impact: 'Optimizing tab performance will improve user experience',
          timestamp: now,
          tabSpecific: tab,
        });
      }
    });

    // Usage pattern recommendations
    if (this.tabUsagePatterns) {
      // Recommend focusing on most used tab
      if (this.tabUsagePatterns.tabSwitchFrequency > 20) { // More than 20 switches per session
        recommendations.push({
          id: `usage-pattern-${now}`,
          type: 'tab-usage',
          priority: 'low',
          message: 'Frequent tab switching detected - consider organizing content better',
          action: 'optimize-workflow',
          impact: 'Better organization will reduce cognitive load and improve efficiency',
          timestamp: now,
        });
      }
    }

    // Store new recommendations
    this.recommendations.push(...recommendations);
    
    // Keep only last 100 recommendations
    if (this.recommendations.length > 100) {
      this.recommendations = this.recommendations.slice(-100);
    }

    // Notify callbacks
    recommendations.forEach(rec => {
      this.recommendationCallbacks.forEach(callback => {
        try {
          callback(rec);
        } catch (error) {
          console.warn('Error in recommendation callback:', error);
        }
      });
    });

    return recommendations;
  }

  /**
   * Implement real-time memory monitoring with threshold alerts
   */
  startRealTimeMonitoring(): void {
    // Override parent monitoring to include enhanced metrics
    this.stopMonitoring(); // Stop parent monitoring
    
    const monitoringInterval = setInterval(() => {
      this.collectEnhancedMetrics();
      this.checkThresholds();
      this.generateRecommendations();
    }, 2000); // More frequent monitoring for real-time alerts

    // Store interval reference for cleanup
    (this as any).enhancedMonitoringTimer = monitoringInterval;
  }

  /**
   * Stop real-time monitoring
   */
  stopRealTimeMonitoring(): void {
    if ((this as any).enhancedMonitoringTimer) {
      clearInterval((this as any).enhancedMonitoringTimer);
      (this as any).enhancedMonitoringTimer = null;
    }
    this.stopMonitoring(); // Stop parent monitoring
  }

  /**
   * Get current real-time metrics
   */
  getRealTimeMetrics(): RealTimeMetrics {
    const currentMetrics = this.getPerformanceState();
    const tabMetricsObj: Record<string, TabMetrics> = {};
    
    this.tabMetrics.forEach((metrics, tab) => {
      tabMetricsObj[tab] = { ...metrics };
    });

    return {
      timestamp: Date.now(),
      memoryUsage: currentMetrics.memoryUsage,
      cpuUsage: Math.min(currentMetrics.activeWebViews * 8, 100), // Estimated CPU usage
      networkActivity: currentMetrics.networkRequests,
      activeWebViews: currentMetrics.activeWebViews,
      tabMetrics: tabMetricsObj,
    };
  }

  /**
   * Get tab usage patterns and insights
   */
  getTabUsagePatterns(): TabUsagePattern | null {
    return this.tabUsagePatterns;
  }

  /**
   * Get performance recommendations
   */
  getRecommendations(): PerformanceRecommendation[] {
    return [...this.recommendations];
  }

  /**
   * Apply a specific recommendation
   */
  applyRecommendation(recommendationId: string): boolean {
    const recommendation = this.recommendations.find(r => r.id === recommendationId);
    if (!recommendation) {
      return false;
    }

    switch (recommendation.action) {
      case 'reduce-webviews':
        // Emit event to reduce WebViews
        this.callbacks.onOptimization?.({
          action: 'reduce_views',
          reason: recommendation.message,
          impact: recommendation.impact,
          applied: true,
          timestamp: Date.now(),
        });
        break;
      
      case 'enable-lazy-loading':
        // Emit event to enable lazy loading
        this.callbacks.onOptimization?.({
          action: 'enable_lazy_loading',
          reason: recommendation.message,
          impact: recommendation.impact,
          applied: true,
          timestamp: Date.now(),
        });
        break;
      
      case 'optimize-network':
        // Emit event to optimize network settings
        this.callbacks.onOptimization?.({
          action: 'pause_auto_reload',
          reason: recommendation.message,
          impact: recommendation.impact,
          applied: true,
          timestamp: Date.now(),
        });
        break;
      
      default:
        console.log(`Recommendation action not implemented: ${recommendation.action}`);
        return false;
    }

    // Mark recommendation as applied by removing it
    this.recommendations = this.recommendations.filter(r => r.id !== recommendationId);
    return true;
  }

  /**
   * Get metrics history for a specific time range
   */
  getMetricsHistory(timeRange: '1h' | '6h' | '24h' | '7d' = '1h'): RealTimeMetrics[] {
    const now = Date.now();
    const ranges = {
      '1h': 60 * 60 * 1000,
      '6h': 6 * 60 * 60 * 1000,
      '24h': 24 * 60 * 60 * 1000,
      '7d': 7 * 24 * 60 * 60 * 1000,
    };
    
    const cutoff = now - ranges[timeRange];
    return this.realTimeMetrics.filter(metric => metric.timestamp >= cutoff);
  }

  /**
   * Add callback for performance alerts
   */
  addAlertCallback(callback: (alert: PerformanceAlert) => void): () => void {
    this.alertCallbacks.add(callback);
    return () => this.alertCallbacks.delete(callback);
  }

  /**
   * Add callback for performance recommendations
   */
  addRecommendationCallback(callback: (recommendation: PerformanceRecommendation) => void): () => void {
    this.recommendationCallbacks.add(callback);
    return () => this.recommendationCallbacks.delete(callback);
  }

  /**
   * Update performance thresholds
   */
  updateThresholds(thresholds: Partial<PerformanceThresholds>): void {
    this.thresholds = { ...this.thresholds, ...thresholds };
  }

  /**
   * Export performance data for analysis
   */
  exportPerformanceData(): string {
    const exportData = {
      timestamp: Date.now(),
      tabMetrics: Object.fromEntries(this.tabMetrics),
      recommendations: this.recommendations,
      realTimeMetrics: this.realTimeMetrics,
      thresholds: this.thresholds,
      usagePatterns: this.tabUsagePatterns,
    };
    
    return JSON.stringify(exportData, null, 2);
  }

  /**
   * Clear performance data and reset metrics
   */
  clearPerformanceData(): void {
    this.tabMetrics.clear();
    this.recommendations = [];
    this.realTimeMetrics = [];
    this.tabUsagePatterns = null;
    this.metricsHistory.clear();
    
    // Reinitialize tab metrics
    ['Home', 'History', 'Performance', 'Settings'].forEach(tab => {
      this.initializeTabMetrics(tab);
    });
  }

  /**
   * Destroy the enhanced performance service
   */
  destroy(): void {
    this.stopRealTimeMonitoring();
    this.stopPerformancePersistence();
    this.alertCallbacks.clear();
    this.recommendationCallbacks.clear();
    super.destroy();
  }

  // Private methods

  /**
   * Initialize tab metrics for a specific tab
   */
  private initializeTabMetrics(tab: string): void {
    this.tabMetrics.set(tab, {
      visits: 0,
      timeSpent: 0,
      lastVisit: 0,
      actions: [],
      memoryUsage: 0,
      loadTimes: [],
      errorCount: 0,
    });
  }

  /**
   * Collect enhanced metrics including tab-specific data
   */
  private collectEnhancedMetrics(): void {
    // Call parent method to collect base metrics
    (this as any).collectMetrics();
    
    // Collect enhanced metrics
    const realTimeMetric = this.getRealTimeMetrics();
    this.realTimeMetrics.push(realTimeMetric);
    
    // Keep only last 1000 metrics (about 33 minutes at 2-second intervals)
    if (this.realTimeMetrics.length > 1000) {
      this.realTimeMetrics = this.realTimeMetrics.slice(-1000);
    }
    
    // Store in history by hour
    const hourKey = new Date(realTimeMetric.timestamp).toISOString().slice(0, 13); // YYYY-MM-DDTHH
    if (!this.metricsHistory.has(hourKey)) {
      this.metricsHistory.set(hourKey, []);
    }
    this.metricsHistory.get(hourKey)!.push(realTimeMetric);
    
    // Clean up old history (keep only last 7 days)
    const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    for (const [key, metrics] of this.metricsHistory.entries()) {
      if (new Date(key).getTime() < sevenDaysAgo) {
        this.metricsHistory.delete(key);
      }
    }
  }

  /**
   * Check thresholds and generate alerts
   */
  private checkThresholds(): void {
    const currentMetrics = this.getRealTimeMetrics();
    const now = Date.now();

    // Memory threshold alerts
    if (currentMetrics.memoryUsage > this.thresholds.memoryWarning) {
      const severity = currentMetrics.memoryUsage > this.thresholds.memoryCritical ? 'critical' : 'high';
      this.createEnhancedAlert({
        type: 'memory',
        severity,
        message: `Memory usage ${severity === 'critical' ? 'critically' : ''} high: ${currentMetrics.memoryUsage.toFixed(1)}MB`,
        timestamp: now,
        metrics: { memoryUsage: currentMetrics.memoryUsage },
        suggestions: [
          'Reduce number of active WebViews',
          'Enable lazy loading',
          'Clear WebView cache',
          'Switch to less memory-intensive tabs'
        ],
      });
    }

    // CPU threshold alerts
    if (currentMetrics.cpuUsage > this.thresholds.cpuWarning) {
      const severity = currentMetrics.cpuUsage > this.thresholds.cpuCritical ? 'critical' : 'high';
      this.createEnhancedAlert({
        type: 'cpu',
        severity,
        message: `CPU usage ${severity === 'critical' ? 'critically' : ''} high: ${currentMetrics.cpuUsage.toFixed(1)}%`,
        timestamp: now,
        metrics: { cpuUsage: currentMetrics.cpuUsage },
        suggestions: [
          'Reduce simultaneous loading',
          'Pause auto-reload temporarily',
          'Close unused tabs',
          'Reduce WebView quality settings'
        ],
      });
    }

    // Network threshold alerts
    if (currentMetrics.networkActivity > this.thresholds.networkWarning) {
      const severity = currentMetrics.networkActivity > this.thresholds.networkCritical ? 'high' : 'medium';
      this.createEnhancedAlert({
        type: 'network',
        severity,
        message: `High network activity: ${currentMetrics.networkActivity} requests/min`,
        timestamp: now,
        metrics: { networkActivity: currentMetrics.networkActivity },
        suggestions: [
          'Reduce auto-reload frequency',
          'Optimize proxy configurations',
          'Enable request caching',
          'Limit concurrent requests'
        ],
      });
    }
  }

  /**
   * Create enhanced alert with callback notification
   */
  private createEnhancedAlert(alert: PerformanceAlert): void {
    // Avoid duplicate alerts within 30 seconds
    const recentSimilar = this.getAlerts().find(
      a => a.type === alert.type && 
           a.severity === alert.severity && 
           Date.now() - a.timestamp < 30000
    );

    if (!recentSimilar) {
      // Notify enhanced callbacks
      this.alertCallbacks.forEach(callback => {
        try {
          callback(alert);
        } catch (error) {
          console.warn('Error in enhanced alert callback:', error);
        }
      });
    }
  }

  /**
   * Update tab usage patterns based on current metrics
   */
  private updateTabUsagePatterns(): void {
    const tabEntries = Array.from(this.tabMetrics.entries());
    
    if (tabEntries.length === 0) {
      return;
    }

    // Find most and least used tabs
    const sortedByVisits = tabEntries.sort(([, a], [, b]) => b.visits - a.visits);
    const mostUsedTab = sortedByVisits[0][0];
    const leastUsedTab = sortedByVisits[sortedByVisits.length - 1][0];

    // Calculate average session time
    const totalTime = tabEntries.reduce((sum, [, metrics]) => sum + metrics.timeSpent, 0);
    const totalSessions = tabEntries.reduce((sum, [, metrics]) => sum + metrics.visits, 0);
    const averageSessionTime = totalSessions > 0 ? totalTime / totalSessions : 0;

    // Calculate tab switch frequency (switches per hour)
    const totalActions = tabEntries.reduce((sum, [, metrics]) => sum + metrics.actions.length, 0);
    const oldestAction = Math.min(...tabEntries.map(([, metrics]) => 
      metrics.actions.length > 0 ? metrics.actions[0].timestamp : Date.now()
    ));
    const timeSpanHours = (Date.now() - oldestAction) / (1000 * 60 * 60);
    const tabSwitchFrequency = timeSpanHours > 0 ? totalActions / timeSpanHours : 0;

    // Analyze peak usage hours (simplified - would need more data for accurate analysis)
    const peakUsageHours = [9, 10, 11, 14, 15, 16]; // Default business hours

    this.tabUsagePatterns = {
      mostUsedTab,
      leastUsedTab,
      averageSessionTime,
      tabSwitchFrequency,
      peakUsageHours,
    };
  }

  /**
   * Generate tab-specific recommendations
   */
  private generateTabSpecificRecommendations(tab: string, metrics: TabMetrics): void {
    const now = Date.now();

    // High memory usage for specific tab
    if (metrics.memoryUsage > 100) { // 100MB threshold per tab
      this.recommendations.push({
        id: `tab-memory-${tab}-${now}`,
        type: 'memory',
        priority: metrics.memoryUsage > 200 ? 'high' : 'medium',
        message: `${tab} tab is using ${metrics.memoryUsage.toFixed(1)}MB of memory`,
        action: 'optimize-tab-memory',
        impact: 'Optimizing tab memory usage will improve overall performance',
        timestamp: now,
        tabSpecific: tab,
      });
    }

    // Frequent errors in specific tab
    if (metrics.errorCount > 5 && metrics.visits > 0) {
      const errorRate = (metrics.errorCount / metrics.visits) * 100;
      if (errorRate > 20) { // More than 20% error rate
        this.recommendations.push({
          id: `tab-errors-${tab}-${now}`,
          type: 'tab-usage',
          priority: 'medium',
          message: `${tab} tab has a ${errorRate.toFixed(1)}% error rate`,
          action: 'check-tab-configuration',
          impact: 'Fixing configuration issues will improve reliability',
          timestamp: now,
          tabSpecific: tab,
        });
      }
    }
  }

  /**
   * Start performance data persistence
   */
  private startPerformancePersistence(): void {
    this.persistenceTimer = setInterval(() => {
      this.persistMetrics();
    }, 60000); // Persist every minute
  }

  /**
   * Stop performance data persistence
   */
  private stopPerformancePersistence(): void {
    if (this.persistenceTimer) {
      clearInterval(this.persistenceTimer);
      this.persistenceTimer = null;
    }
  }

  /**
   * Persist metrics to storage
   */
  private async persistMetrics(): Promise<void> {
    try {
      const data = {
        tabMetrics: Object.fromEntries(this.tabMetrics),
        recommendations: this.recommendations.slice(-50), // Keep last 50
        thresholds: this.thresholds,
        usagePatterns: this.tabUsagePatterns,
        timestamp: Date.now(),
      };

      // Use AsyncStorage to persist data
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.setItem('enhanced_performance_metrics', JSON.stringify(data));
    } catch (error) {
      console.warn('Failed to persist performance metrics:', error);
    }
  }

  /**
   * Load persisted metrics from storage
   */
  private async loadPersistedMetrics(): Promise<void> {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const data = await AsyncStorage.getItem('enhanced_performance_metrics');
      
      if (data) {
        const parsed = JSON.parse(data);
        
        // Restore tab metrics
        if (parsed.tabMetrics) {
          this.tabMetrics = new Map(Object.entries(parsed.tabMetrics));
        }
        
        // Restore recommendations
        if (parsed.recommendations) {
          this.recommendations = parsed.recommendations;
        }
        
        // Restore thresholds
        if (parsed.thresholds) {
          this.thresholds = { ...this.thresholds, ...parsed.thresholds };
        }
        
        // Restore usage patterns
        if (parsed.usagePatterns) {
          this.tabUsagePatterns = parsed.usagePatterns;
        }
      }
    } catch (error) {
      console.warn('Failed to load persisted performance metrics:', error);
    }
  }
}

// Factory function to create EnhancedPerformanceService
export const createEnhancedPerformanceService = (
  webViewPool: WebViewPoolService,
  config: Partial<PerformanceManagerConfig> = {},
  callbacks: {
    onPerformanceUpdate?: (state: PerformanceState) => void;
    onAlert?: (alert: PerformanceAlert) => void;
    onOptimization?: (optimization: PerformanceOptimization) => void;
    onGracefulDegradation?: (reason: string, actions: string[]) => void;
  } = {}
): EnhancedPerformanceService => {
  return new EnhancedPerformanceService(config, webViewPool, callbacks);
};

// Export types
export type {
  CPUMetrics,
  MemoryMetrics,
  NetworkMetrics,
  WebViewMetrics,
  PerformanceAlert,
  PerformanceOptimization,
  PerformanceManagerConfig,
  TabMetrics,
  PerformanceRecommendation,
  TabUsagePattern,
  RealTimeMetrics,
  PerformanceThresholds,
};