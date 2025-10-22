import { useState, useEffect, useRef, useCallback } from 'react';
import { Dimensions } from 'react-native';

// Viewport detection configuration
export interface ViewportConfig {
  containerHeight: number;
  itemHeight: number;
  scrollY: number;
  bufferSize?: number; // Number of items to preload outside viewport
  throttleMs?: number; // Throttle scroll events
}

// Individual item visibility state
export interface ItemVisibility {
  index: number;
  isVisible: boolean;
  isInBuffer: boolean;
  distanceFromViewport: number;
  priority: 'high' | 'medium' | 'low';
}

// Hook return type
export interface ViewportLazyLoadingReturn {
  visibleItems: Set<number>;
  itemVisibilities: Map<number, ItemVisibility>;
  updateScrollPosition: (scrollY: number) => void;
  updateContainerHeight: (height: number) => void;
  forceUpdate: () => void;
  getItemPriority: (index: number) => 'high' | 'medium' | 'low';
  shouldRenderItem: (index: number) => boolean;
}

/**
 * Enhanced viewport-based lazy loading hook for 20 concurrent WebViews
 * 
 * This hook provides intelligent viewport detection with priority-based loading,
 * scroll throttling, and performance optimizations for large grids.
 */
export const useViewportLazyLoading = (
  totalItems: number,
  gridDimensions: { rows: number; cols: number },
  config: ViewportConfig
): ViewportLazyLoadingReturn => {
  const {
    containerHeight,
    itemHeight,
    scrollY,
    bufferSize = 2,
    throttleMs = 16, // 60fps
  } = config;

  const [visibleItems, setVisibleItems] = useState<Set<number>>(new Set());
  const [itemVisibilities, setItemVisibilities] = useState<Map<number, ItemVisibility>>(new Map());

  const scrollThrottleRef = useRef<NodeJS.Timeout | null>(null);
  const lastScrollY = useRef(scrollY);
  const lastUpdateTime = useRef(Date.now());

  /**
   * Calculate which items should be visible based on viewport and buffer
   */
  const calculateVisibleItems = useCallback((currentScrollY: number) => {
    const { rows, cols } = gridDimensions;
    const rowHeight = itemHeight;

    // Calculate viewport bounds
    const viewportTop = currentScrollY;
    const viewportBottom = currentScrollY + containerHeight;

    // Calculate buffer bounds
    const bufferTop = viewportTop - (bufferSize * rowHeight);
    const bufferBottom = viewportBottom + (bufferSize * rowHeight);

    const newVisibleItems = new Set<number>();
    const newItemVisibilities = new Map<number, ItemVisibility>();

    // Check each row
    for (let row = 0; row < rows; row++) {
      const rowTop = row * rowHeight;
      const rowBottom = rowTop + rowHeight;

      // Determine row visibility
      const isRowInViewport = rowBottom >= viewportTop && rowTop <= viewportBottom;
      const isRowInBuffer = rowBottom >= bufferTop && rowTop <= bufferBottom;

      if (isRowInBuffer) {
        // Add all items in this row
        const startIndex = row * cols;
        const endIndex = Math.min(startIndex + cols, totalItems);

        for (let i = startIndex; i < endIndex; i++) {
          newVisibleItems.add(i);

          // Calculate distance from viewport center for priority
          const itemCenterY = rowTop + (rowHeight / 2);
          const viewportCenterY = viewportTop + (containerHeight / 2);
          const distanceFromViewport = Math.abs(itemCenterY - viewportCenterY);

          // Determine priority based on visibility and distance
          let priority: 'high' | 'medium' | 'low' = 'low';
          if (isRowInViewport) {
            priority = distanceFromViewport < containerHeight / 4 ? 'high' : 'medium';
          } else if (isRowInBuffer) {
            priority = 'low';
          }

          newItemVisibilities.set(i, {
            index: i,
            isVisible: isRowInViewport,
            isInBuffer: isRowInBuffer,
            distanceFromViewport,
            priority,
          });
        }
      }
    }

    return { newVisibleItems, newItemVisibilities };
  }, [totalItems, gridDimensions, itemHeight, containerHeight, bufferSize]);

  /**
   * Throttled scroll position update
   */
  const updateScrollPosition = useCallback((newScrollY: number) => {
    // Clear existing throttle
    if (scrollThrottleRef.current) {
      clearTimeout(scrollThrottleRef.current);
    }

    // Throttle scroll updates for performance
    scrollThrottleRef.current = setTimeout(() => {
      const now = Date.now();
      const timeDelta = now - lastUpdateTime.current;
      const scrollDelta = Math.abs(newScrollY - lastScrollY.current);

      // Only update if significant scroll change or enough time has passed
      if (scrollDelta > itemHeight / 4 || timeDelta > 100) {
        const { newVisibleItems, newItemVisibilities } = calculateVisibleItems(newScrollY);

        setVisibleItems(newVisibleItems);
        setItemVisibilities(newItemVisibilities);

        lastScrollY.current = newScrollY;
        lastUpdateTime.current = now;
      }
    }, throttleMs);
  }, [calculateVisibleItems, itemHeight, throttleMs]);

  /**
   * Update container height and recalculate visibility
   */
  const updateContainerHeight = useCallback((height: number) => {
    // Recalculate with new container height
    const { newVisibleItems, newItemVisibilities } = calculateVisibleItems(lastScrollY.current);
    setVisibleItems(newVisibleItems);
    setItemVisibilities(newItemVisibilities);
  }, [calculateVisibleItems]);

  /**
   * Force update visibility calculations
   */
  const forceUpdate = useCallback(() => {
    const { newVisibleItems, newItemVisibilities } = calculateVisibleItems(lastScrollY.current);
    setVisibleItems(newVisibleItems);
    setItemVisibilities(newItemVisibilities);
  }, [calculateVisibleItems]);

  /**
   * Get item priority for loading optimization
   */
  const getItemPriority = useCallback((index: number): 'high' | 'medium' | 'low' => {
    const visibility = itemVisibilities.get(index);
    return visibility?.priority || 'low';
  }, [itemVisibilities]);

  /**
   * Determine if item should be rendered based on performance considerations
   */
  const shouldRenderItem = useCallback((index: number): boolean => {
    const visibility = itemVisibilities.get(index);
    if (!visibility) return false;

    // Always render high priority items
    if (visibility.priority === 'high') return true;

    // Render medium priority items if not too many are already visible
    if (visibility.priority === 'medium') {
      const highPriorityCount = Array.from(itemVisibilities.values())
        .filter(v => v.priority === 'high').length;
      return highPriorityCount < 6; // Limit concurrent high-priority items
    }

    // Render low priority items only if very few are active
    const activePriorityCount = Array.from(itemVisibilities.values())
      .filter(v => v.priority === 'high' || v.priority === 'medium').length;
    return activePriorityCount < 4;
  }, [itemVisibilities]);

  /**
   * Initialize visibility on mount and when dependencies change
   */
  useEffect(() => {
    const { newVisibleItems, newItemVisibilities } = calculateVisibleItems(scrollY);
    setVisibleItems(newVisibleItems);
    setItemVisibilities(newItemVisibilities);
    lastScrollY.current = scrollY;
  }, [calculateVisibleItems, scrollY]);

  /**
   * Cleanup throttle on unmount
   */
  useEffect(() => {
    return () => {
      if (scrollThrottleRef.current) {
        clearTimeout(scrollThrottleRef.current);
      }
    };
  }, []);

  return {
    visibleItems,
    itemVisibilities,
    updateScrollPosition,
    updateContainerHeight,
    forceUpdate,
    getItemPriority,
    shouldRenderItem,
  };
};

/**
 * Progressive loading manager for staggered WebView activation
 */
export interface ProgressiveLoadingConfig {
  maxConcurrentLoads: number;
  loadDelay: number; // Delay between loads in ms
  priorityLoadDelay: number; // Faster delay for high priority items
}

export const useProgressiveLoading = (
  visibleItems: Set<number>,
  itemVisibilities: Map<number, ItemVisibility>,
  config: ProgressiveLoadingConfig = {
    maxConcurrentLoads: 3,
    loadDelay: 500,
    priorityLoadDelay: 100,
  }
) => {
  const [loadingQueue, setLoadingQueue] = useState<number[]>([]);
  const [currentlyLoading, setCurrentlyLoading] = useState<Set<number>>(new Set());
  const [loadedItems, setLoadedItems] = useState<Set<number>>(new Set());

  const loadTimerRef = useRef<NodeJS.Timeout | null>(null);

  /**
   * Process loading queue with priority and concurrency limits
   */
  const processLoadingQueue = useCallback(() => {
    if (loadTimerRef.current) {
      clearTimeout(loadTimerRef.current);
    }

    const processNext = () => {
      setLoadingQueue(currentQueue => {
        setCurrentlyLoading(currentLoading => {
          // Check if we can start more loads
          if (currentLoading.size >= config.maxConcurrentLoads || currentQueue.length === 0) {
            return currentLoading;
          }

          // Sort queue by priority
          const sortedQueue = [...currentQueue].sort((a, b) => {
            const aVisibility = itemVisibilities.get(a);
            const bVisibility = itemVisibilities.get(b);

            const priorityOrder = { high: 3, medium: 2, low: 1 };
            const aPriority = priorityOrder[aVisibility?.priority || 'low'];
            const bPriority = priorityOrder[bVisibility?.priority || 'low'];

            if (aPriority !== bPriority) {
              return bPriority - aPriority; // Higher priority first
            }

            // Same priority - sort by distance from viewport
            const aDistance = aVisibility?.distanceFromViewport || Infinity;
            const bDistance = bVisibility?.distanceFromViewport || Infinity;
            return aDistance - bDistance;
          });

          // Start loading the next item
          const nextItem = sortedQueue[0];
          const nextVisibility = itemVisibilities.get(nextItem);
          const delay = nextVisibility?.priority === 'high'
            ? config.priorityLoadDelay
            : config.loadDelay;

          // Schedule next load
          loadTimerRef.current = setTimeout(() => {
            setCurrentlyLoading(prev => new Set([...prev, nextItem]));
            processNext(); // Continue processing queue
          }, delay);

          return currentLoading;
        });

        // Remove processed item from queue
        return currentQueue.slice(1);
      });
    };

    processNext();
  }, [config.maxConcurrentLoads, config.loadDelay, config.priorityLoadDelay, itemVisibilities]);

  /**
   * Add items to loading queue
   */
  const queueItemsForLoading = useCallback((items: number[]) => {
    setLoadingQueue(currentQueue => {
      const newItems = items.filter(item =>
        !currentQueue.includes(item) &&
        !currentlyLoading.has(item) &&
        !loadedItems.has(item)
      );
      return [...currentQueue, ...newItems];
    });
  }, [currentlyLoading, loadedItems]);

  /**
   * Mark item as loaded
   */
  const markItemLoaded = useCallback((item: number) => {
    setCurrentlyLoading(prev => {
      const newSet = new Set(prev);
      newSet.delete(item);
      return newSet;
    });
    setLoadedItems(prev => new Set([...prev, item]));
  }, []);

  /**
   * Mark item as failed (remove from loading, don't add to loaded)
   */
  const markItemFailed = useCallback((item: number) => {
    setCurrentlyLoading(prev => {
      const newSet = new Set(prev);
      newSet.delete(item);
      return newSet;
    });
  }, []);

  /**
   * Update queue when visible items change
   */
  useEffect(() => {
    const itemsToQueue = Array.from(visibleItems);
    queueItemsForLoading(itemsToQueue);
    processLoadingQueue();
  }, [visibleItems, queueItemsForLoading, processLoadingQueue]);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      if (loadTimerRef.current) {
        clearTimeout(loadTimerRef.current);
      }
    };
  }, []);

  return {
    loadingQueue: Array.from(loadingQueue),
    currentlyLoading,
    loadedItems,
    markItemLoaded,
    markItemFailed,
    queueItemsForLoading,
  };
};