import React from 'react';
import { WebView } from 'react-native-webview';

// WebView pool item interface
export interface WebViewPoolItem {
  id: string;
  webViewRef: React.RefObject<WebView>;
  isActive: boolean;
  lastUsed: number;
  memoryUsage: number;
  url?: string;
  proxy?: string;
  displayMode?: 'mobile' | 'desktop';
}

// Performance metrics interface
export interface PoolPerformanceMetrics {
  totalPoolSize: number;
  activeInstances: number;
  inactiveInstances: number;
  memoryUsage: number;
  cleanupCount: number;
  reuseCount: number;
}

// WebView pool configuration
export interface WebViewPoolConfig {
  maxPoolSize: number;
  memoryThreshold: number; // in MB
  cleanupInterval: number; // in milliseconds
  maxInactiveTime: number; // in milliseconds
}

/**
 * Enhanced WebView Pool Management Service for 20 Concurrent WebViews
 * 
 * Manages a pool of WebView instances with advanced memory management, recycling,
 * and performance optimizations. Implements intelligent LRU cleanup, memory pressure
 * detection, and progressive loading for optimal performance with up to 20 WebViews.
 */
export class WebViewPoolService {
  private pool: Map<string, WebViewPoolItem>;
  private activeViews: Set<string>;
  private recycledViews: Map<string, WebViewPoolItem>; // Recycled WebViews ready for reuse
  private config: WebViewPoolConfig;
  private cleanupTimer: NodeJS.Timeout | null;
  private memoryMonitorTimer: NodeJS.Timeout | null;
  private performanceMetrics: PoolPerformanceMetrics;
  private memoryPressureLevel: 'low' | 'medium' | 'high' | 'critical';

  constructor(config: Partial<WebViewPoolConfig> = {}) {
    this.config = {
      maxPoolSize: 30, // Increased for 20 concurrent views + buffer
      memoryThreshold: 400, // Reduced threshold for better performance
      cleanupInterval: 15000, // More frequent cleanup (15 seconds)
      maxInactiveTime: 180000, // Reduced to 3 minutes for faster recycling
      ...config,
    };

    this.pool = new Map();
    this.activeViews = new Set();
    this.recycledViews = new Map();
    this.cleanupTimer = null;
    this.memoryMonitorTimer = null;
    this.memoryPressureLevel = 'low';
    
    this.performanceMetrics = {
      totalPoolSize: 0,
      activeInstances: 0,
      inactiveInstances: 0,
      memoryUsage: 0,
      cleanupCount: 0,
      reuseCount: 0,
    };

    this.startCleanupTimer();
    this.startMemoryMonitoring();
  }

  /**
   * Get or create a WebView instance from the pool with intelligent recycling
   */
  getWebView(id: string): WebViewPoolItem {
    // Check if WebView already exists in pool
    if (this.pool.has(id)) {
      const item = this.pool.get(id)!;
      item.lastUsed = Date.now();
      item.isActive = true;
      this.activeViews.add(id);
      this.performanceMetrics.reuseCount++;
      this.updateMetrics();
      return item;
    }

    // Try to recycle an existing WebView first
    const recycledItem = this.tryRecycleWebView(id);
    if (recycledItem) {
      return recycledItem;
    }

    // Check memory pressure before creating new instance
    if (this.memoryPressureLevel === 'high' || this.memoryPressureLevel === 'critical') {
      this.performEmergencyCleanup();
    }

    // Check if we need to cleanup before creating new instance
    if (this.pool.size >= this.config.maxPoolSize) {
      this.forceCleanupForSpace();
    }

    // Create new WebView instance
    const webViewItem: WebViewPoolItem = {
      id,
      webViewRef: React.createRef<WebView>(),
      isActive: true,
      lastUsed: Date.now(),
      memoryUsage: 0,
    };

    this.pool.set(id, webViewItem);
    this.activeViews.add(id);
    this.updateMetrics();

    return webViewItem;
  }

  /**
   * Release a WebView instance (mark as inactive)
   */
  releaseWebView(id: string): void {
    const item = this.pool.get(id);
    if (item) {
      item.isActive = false;
      item.lastUsed = Date.now();
      this.activeViews.delete(id);
      this.updateMetrics();
    }
  }

  /**
   * Remove a WebView instance from the pool
   */
  removeWebView(id: string): void {
    if (this.pool.has(id)) {
      this.pool.delete(id);
      this.activeViews.delete(id);
      this.updateMetrics();
    }
  }

  /**
   * Update WebView configuration (URL, proxy, display mode)
   */
  updateWebViewConfig(
    id: string, 
    config: { 
      url?: string; 
      proxy?: string; 
      displayMode?: 'mobile' | 'desktop' 
    }
  ): void {
    const item = this.pool.get(id);
    if (item) {
      if (config.url !== undefined) item.url = config.url;
      if (config.proxy !== undefined) item.proxy = config.proxy;
      if (config.displayMode !== undefined) item.displayMode = config.displayMode;
      item.lastUsed = Date.now();
    }
  }

  /**
   * Update memory usage for a specific WebView
   */
  updateMemoryUsage(id: string, memoryUsage: number): void {
    const item = this.pool.get(id);
    if (item) {
      item.memoryUsage = memoryUsage;
      this.updateMetrics();
      
      // Check if memory threshold is exceeded
      if (this.performanceMetrics.memoryUsage > this.config.memoryThreshold) {
        this.performMemoryCleanup();
      }
    }
  }

  /**
   * Get all active WebView instances
   */
  getActiveWebViews(): WebViewPoolItem[] {
    return Array.from(this.pool.values()).filter(item => item.isActive);
  }

  /**
   * Get all inactive WebView instances
   */
  getInactiveWebViews(): WebViewPoolItem[] {
    return Array.from(this.pool.values()).filter(item => !item.isActive);
  }

  /**
   * Check if a WebView is in the viewport (for lazy loading)
   */
  isWebViewInViewport(
    id: string, 
    viewportInfo: { 
      scrollY: number; 
      viewportHeight: number; 
      itemHeight: number; 
      itemIndex: number; 
    }
  ): boolean {
    const { scrollY, viewportHeight, itemHeight, itemIndex } = viewportInfo;
    const itemTop = itemIndex * itemHeight;
    const itemBottom = itemTop + itemHeight;
    
    // Add buffer for smooth scrolling
    const buffer = itemHeight * 0.5;
    const viewportTop = scrollY - buffer;
    const viewportBottom = scrollY + viewportHeight + buffer;
    
    return itemBottom >= viewportTop && itemTop <= viewportBottom;
  }

  /**
   * Activate WebView for lazy loading
   */
  activateWebView(id: string): void {
    const item = this.pool.get(id);
    if (item && !item.isActive) {
      item.isActive = true;
      item.lastUsed = Date.now();
      this.activeViews.add(id);
      this.updateMetrics();
    }
  }

  /**
   * Deactivate WebView for lazy loading
   */
  deactivateWebView(id: string): void {
    const item = this.pool.get(id);
    if (item && item.isActive) {
      item.isActive = false;
      this.activeViews.delete(id);
      this.updateMetrics();
    }
  }

  /**
   * Get current performance metrics
   */
  getPerformanceMetrics(): PoolPerformanceMetrics {
    return { ...this.performanceMetrics };
  }

  /**
   * Force cleanup of inactive WebViews
   */
  forceCleanup(): void {
    this.cleanupInactiveViews();
  }

  /**
   * Try to recycle an existing inactive WebView for reuse
   */
  private tryRecycleWebView(newId: string): WebViewPoolItem | null {
    // Find the best candidate for recycling (LRU inactive WebView)
    const inactiveViews = this.getInactiveWebViews()
      .sort((a, b) => a.lastUsed - b.lastUsed);

    if (inactiveViews.length === 0) {
      return null;
    }

    // Prefer WebViews with lower memory usage for recycling
    const bestCandidate = inactiveViews.find(item => item.memoryUsage < 50) || inactiveViews[0];
    
    // Remove from pool and recycled views
    this.pool.delete(bestCandidate.id);
    this.recycledViews.delete(bestCandidate.id);

    // Reset and reassign the WebView
    const recycledItem: WebViewPoolItem = {
      ...bestCandidate,
      id: newId,
      isActive: true,
      lastUsed: Date.now(),
      memoryUsage: 0, // Reset memory usage
    };

    this.pool.set(newId, recycledItem);
    this.activeViews.add(newId);
    this.performanceMetrics.reuseCount++;
    this.updateMetrics();

    console.log(`WebViewPool: Recycled WebView ${bestCandidate.id} -> ${newId}`);
    return recycledItem;
  }

  /**
   * Start memory monitoring for proactive management
   */
  private startMemoryMonitoring(): void {
    this.memoryMonitorTimer = setInterval(() => {
      this.updateMemoryPressureLevel();
      this.handleMemoryPressure();
    }, 10000); // Check every 10 seconds
  }

  /**
   * Update memory pressure level based on current usage
   */
  private updateMemoryPressureLevel(): void {
    const memoryUsage = this.performanceMetrics.memoryUsage;
    const threshold = this.config.memoryThreshold;

    if (memoryUsage > threshold * 1.2) {
      this.memoryPressureLevel = 'critical';
    } else if (memoryUsage > threshold) {
      this.memoryPressureLevel = 'high';
    } else if (memoryUsage > threshold * 0.7) {
      this.memoryPressureLevel = 'medium';
    } else {
      this.memoryPressureLevel = 'low';
    }
  }

  /**
   * Handle memory pressure with appropriate actions
   */
  private handleMemoryPressure(): void {
    switch (this.memoryPressureLevel) {
      case 'critical':
        this.performEmergencyCleanup();
        break;
      case 'high':
        this.performAggressiveCleanup();
        break;
      case 'medium':
        this.performStandardCleanup();
        break;
      case 'low':
        // No action needed
        break;
    }
  }

  /**
   * Perform emergency cleanup for critical memory pressure
   */
  private performEmergencyCleanup(): void {
    console.warn('WebViewPool: Emergency cleanup - critical memory pressure');
    
    // Remove all inactive WebViews immediately
    const inactiveViews = this.getInactiveWebViews();
    inactiveViews.forEach(item => {
      this.pool.delete(item.id);
      this.recycledViews.delete(item.id);
    });

    // Force garbage collection if available
    if (global.gc) {
      global.gc();
    }

    this.performanceMetrics.cleanupCount += inactiveViews.length;
    this.updateMetrics();
  }

  /**
   * Perform aggressive cleanup for high memory pressure
   */
  private performAggressiveCleanup(): void {
    console.warn('WebViewPool: Aggressive cleanup - high memory pressure');
    
    // Remove high-memory inactive WebViews
    const inactiveViews = this.getInactiveWebViews()
      .filter(item => item.memoryUsage > 30) // Remove views using more than 30MB
      .sort((a, b) => b.memoryUsage - a.memoryUsage); // Highest memory first

    let cleanupCount = 0;
    for (const item of inactiveViews) {
      this.pool.delete(item.id);
      this.recycledViews.delete(item.id);
      cleanupCount++;
      
      // Stop if we've freed enough memory
      if (cleanupCount >= 5) break;
    }

    this.performanceMetrics.cleanupCount += cleanupCount;
    this.updateMetrics();
  }

  /**
   * Perform standard cleanup for medium memory pressure
   */
  private performStandardCleanup(): void {
    // Remove oldest inactive WebViews
    const inactiveViews = this.getInactiveWebViews()
      .sort((a, b) => a.lastUsed - b.lastUsed)
      .slice(0, 3); // Remove up to 3 oldest

    inactiveViews.forEach(item => {
      this.pool.delete(item.id);
      this.recycledViews.delete(item.id);
    });

    if (inactiveViews.length > 0) {
      this.performanceMetrics.cleanupCount += inactiveViews.length;
      this.updateMetrics();
    }
  }

  /**
   * Get memory pressure level
   */
  getMemoryPressureLevel(): 'low' | 'medium' | 'high' | 'critical' {
    return this.memoryPressureLevel;
  }

  /**
   * Get optimal number of active WebViews based on current memory pressure
   */
  getOptimalActiveViewCount(): number {
    switch (this.memoryPressureLevel) {
      case 'critical':
        return 3; // Severely limit active views
      case 'high':
        return 6; // Moderately limit active views
      case 'medium':
        return 10; // Slightly limit active views
      case 'low':
        return 20; // Allow full capacity
      default:
        return 10;
    }
  }

  /**
   * Preload WebViews for better performance
   */
  preloadWebViews(ids: string[], priority: 'high' | 'medium' | 'low' = 'medium'): void {
    // Only preload if memory pressure is low
    if (this.memoryPressureLevel !== 'low') {
      return;
    }

    const preloadCount = Math.min(ids.length, 3); // Limit preloading
    const idsToPreload = ids.slice(0, preloadCount);

    idsToPreload.forEach(id => {
      if (!this.pool.has(id)) {
        const webViewItem: WebViewPoolItem = {
          id,
          webViewRef: React.createRef<WebView>(),
          isActive: false,
          lastUsed: Date.now(),
          memoryUsage: 0,
        };

        this.pool.set(id, webViewItem);
        this.recycledViews.set(id, webViewItem);
      }
    });

    this.updateMetrics();
  }

  /**
   * Cleanup all WebViews and stop timers
   */
  destroy(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
    
    if (this.memoryMonitorTimer) {
      clearInterval(this.memoryMonitorTimer);
      this.memoryMonitorTimer = null;
    }
    
    this.pool.clear();
    this.activeViews.clear();
    this.recycledViews.clear();
    this.updateMetrics();
  }

  /**
   * Private: Start automatic cleanup timer
   */
  private startCleanupTimer(): void {
    this.cleanupTimer = setInterval(() => {
      this.cleanupInactiveViews();
    }, this.config.cleanupInterval);
  }

  /**
   * Private: Cleanup inactive WebViews using LRU algorithm
   */
  private cleanupInactiveViews(): void {
    const now = Date.now();
    const inactiveViews = this.getInactiveWebViews();
    
    // Sort by last used time (LRU - Least Recently Used first)
    inactiveViews.sort((a, b) => a.lastUsed - b.lastUsed);
    
    let cleanupCount = 0;
    
    for (const item of inactiveViews) {
      // Remove views that have been inactive for too long
      if (now - item.lastUsed > this.config.maxInactiveTime) {
        this.pool.delete(item.id);
        cleanupCount++;
      }
      
      // Stop if we've cleaned up enough to stay under the limit
      if (this.pool.size <= this.config.maxPoolSize * 0.8) {
        break;
      }
    }
    
    if (cleanupCount > 0) {
      this.performanceMetrics.cleanupCount += cleanupCount;
      this.updateMetrics();
      console.log(`WebViewPool: Cleaned up ${cleanupCount} inactive WebViews`);
    }
  }

  /**
   * Private: Perform memory-based cleanup
   */
  private performMemoryCleanup(): void {
    console.warn('WebViewPool: Memory threshold exceeded, performing cleanup');
    
    // Get inactive views sorted by memory usage (highest first)
    const inactiveViews = this.getInactiveWebViews()
      .sort((a, b) => b.memoryUsage - a.memoryUsage);
    
    // Remove high-memory inactive views
    let cleanupCount = 0;
    for (const item of inactiveViews) {
      if (item.memoryUsage > 50) { // Remove views using more than 50MB
        this.pool.delete(item.id);
        cleanupCount++;
      }
      
      // Check if we're back under the threshold
      this.updateMetrics();
      if (this.performanceMetrics.memoryUsage <= this.config.memoryThreshold * 0.8) {
        break;
      }
    }
    
    if (cleanupCount > 0) {
      this.performanceMetrics.cleanupCount += cleanupCount;
      console.log(`WebViewPool: Memory cleanup removed ${cleanupCount} WebViews`);
    }
  }

  /**
   * Private: Force cleanup to make space for new WebViews
   */
  private forceCleanupForSpace(): void {
    const targetSize = Math.floor(this.config.maxPoolSize * 0.8);
    const inactiveViews = this.getInactiveWebViews()
      .sort((a, b) => a.lastUsed - b.lastUsed); // LRU first
    
    let cleanupCount = 0;
    for (const item of inactiveViews) {
      if (this.pool.size <= targetSize) {
        break;
      }
      
      this.pool.delete(item.id);
      cleanupCount++;
    }
    
    if (cleanupCount > 0) {
      this.performanceMetrics.cleanupCount += cleanupCount;
      this.updateMetrics();
      console.log(`WebViewPool: Force cleanup removed ${cleanupCount} WebViews to make space`);
    }
  }

  /**
   * Private: Update performance metrics
   */
  private updateMetrics(): void {
    const allViews = Array.from(this.pool.values());
    
    this.performanceMetrics.totalPoolSize = this.pool.size;
    this.performanceMetrics.activeInstances = this.activeViews.size;
    this.performanceMetrics.inactiveInstances = this.pool.size - this.activeViews.size;
    this.performanceMetrics.memoryUsage = allViews.reduce(
      (total, item) => total + item.memoryUsage, 
      0
    );
  }
}

// Singleton instance for global use
export const webViewPool = new WebViewPoolService();

// Export default configuration
export const defaultPoolConfig: WebViewPoolConfig = {
  maxPoolSize: 25,
  memoryThreshold: 512,
  cleanupInterval: 30000,
  maxInactiveTime: 300000,
};