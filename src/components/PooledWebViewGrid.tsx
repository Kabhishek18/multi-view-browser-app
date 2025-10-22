import React, { useMemo, useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  LayoutChangeEvent,
  Animated,
  ScrollView,
  Text,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { WebViewGridProps } from '../utils/types';
import { GridLayoutService } from '../services/ValidationService';
import { theme } from '../utils/constants';
import { webViewPool } from '../services/WebViewPoolService';
import { webViewOptimizationService } from '../services/WebViewOptimizationService';
import { useViewportLazyLoading, useProgressiveLoading } from '../hooks/useViewportLazyLoading';
import { useLazyWebView } from '../hooks/useLazyWebView';
import PooledWebView, { PooledWebViewRef } from './PooledWebView';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface PooledWebViewGridProps extends Omit<WebViewGridProps, 'proxyConfigs'> {
  proxyConfigs: string[];
  enableLazyLoading?: boolean;
  enablePooling?: boolean;
  enableOptimization?: boolean;
  maxConcurrentLoads?: number;
  onPerformanceUpdate?: (metrics: any) => void;
  onOptimizationRecommendation?: (recommendation: any) => void;
}

interface GridItemProps {
  index: number;
  url: string;
  proxy: string;
  displayMode: 'mobile' | 'desktop';
  width: number;
  height: number;
  isVisible: boolean;
  enablePooling: boolean;
  priority?: 'high' | 'medium' | 'low';
  isLoading?: boolean;
  onLoadStart: (index: number) => void;
  onLoadEnd: (index: number) => void;
  onError: (index: number, error: string) => void;
  onMemoryWarning?: (index: number) => void;
  shouldLoad?: boolean;
}

// Individual grid item component with enhanced lazy loading and priority
const GridItem: React.FC<GridItemProps> = React.memo(({
  index,
  url,
  proxy,
  displayMode,
  width,
  height,
  isVisible,
  enablePooling,
  priority = 'medium',
  isLoading = false,
  onLoadStart,
  onLoadEnd,
  onError,
  onMemoryWarning,
  shouldLoad = true,
}) => {
  const webViewRef = useRef<PooledWebViewRef>(null);
  const id = `webview-${index}`;

  const handleLoadStart = useCallback(() => {
    onLoadStart(index);
  }, [index, onLoadStart]);

  const handleLoadEnd = useCallback(() => {
    onLoadEnd(index);
  }, [index, onLoadEnd]);

  const handleError = useCallback((webViewId: string, error: string) => {
    const index = parseInt(webViewId.split('-')[1]);
    onError(index, error);
  }, [onError]);

  const handleMemoryWarning = useCallback((webViewId: string) => {
    const index = parseInt(webViewId.split('-')[1]);
    onMemoryWarning?.(index);
  }, [onMemoryWarning]);

  // Helper function to get priority color
  const getPriorityColor = (priority: 'high' | 'medium' | 'low'): string => {
    switch (priority) {
      case 'high': return theme.colors.success;
      case 'medium': return theme.colors.warning;
      case 'low': return theme.colors.textSecondary;
      default: return theme.colors.textSecondary;
    }
  };

  // Render placeholder for non-visible items
  if (!isVisible) {
    return (
      <View
        style={[
          styles.gridItem,
          {
            width,
            height,
          },
        ]}
      >
        <View style={styles.placeholderContainer}>
          <Icon 
            name="web" 
            size={24} 
            color={theme.colors.textSecondary} 
            style={styles.placeholderIcon} 
          />
          <Text style={styles.placeholderText}>WebView {index + 1}</Text>
          <Text style={styles.placeholderSubText}>
            {isLoading ? 'Loading...' : priority === 'high' ? 'Ready' : 'Waiting...'}
          </Text>
        </View>
        
        {/* Priority and status indicators */}
        <View style={styles.performanceIndicator}>
          <View style={[
            styles.priorityIndicator,
            { backgroundColor: getPriorityColor(priority) }
          ]}>
            <Text style={styles.priorityText}>
              {priority.charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={styles.performanceText}>
            {index + 1}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.gridItem,
        {
          width,
          height,
        },
      ]}
    >
      <PooledWebView
        ref={webViewRef}
        id={id}
        url={url}
        proxy={proxy}
        displayMode={displayMode}
        isVisible={isVisible}
        enablePooling={enablePooling}
        onLoadStart={handleLoadStart}
        onLoadEnd={handleLoadEnd}
        onError={handleError}
        onMemoryWarning={handleMemoryWarning}
        style={styles.webView}
        shouldLoad={shouldLoad}
      />
      
      {/* Enhanced performance indicators */}
      <View style={styles.performanceIndicator}>
        <View style={[
          styles.priorityIndicator,
          { backgroundColor: getPriorityColor(priority) }
        ]}>
          <Text style={styles.priorityText}>
            {priority.charAt(0).toUpperCase()}
          </Text>
        </View>
        <Icon 
          name={isVisible ? "visibility" : "visibility-off"} 
          size={10} 
          color={isVisible ? theme.colors.success : theme.colors.textSecondary} 
        />
        <Text style={styles.performanceText}>
          {index + 1}
        </Text>
      </View>
    </View>
  );
});

const PooledWebViewGrid: React.FC<PooledWebViewGridProps> = ({
  viewCount,
  url,
  proxyConfigs,
  displayMode = 'mobile',
  enableLazyLoading = true,
  enablePooling = true,
  enableOptimization = true,
  maxConcurrentLoads = 3,
  onLoadStart,
  onLoadEnd,
  onError,
  onMemoryWarning,
  onPerformanceUpdate,
  onOptimizationRecommendation,
  shouldLoad = true,
}) => {
  const [containerDimensions, setContainerDimensions] = useState({
    containerWidth: screenWidth,
    containerHeight: screenHeight - 120,
  });
  
  const [scrollY, setScrollY] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const previousViewCount = useRef(viewCount);
  const performanceTimer = useRef<NodeJS.Timeout | null>(null);
  const optimizationTimer = useRef<NodeJS.Timeout | null>(null);

  // Calculate grid layout information
  const gridInfo = useMemo(() => {
    return GridLayoutService.getGridLayoutInfo(viewCount);
  }, [viewCount]);

  // Calculate individual WebView dimensions with performance optimizations
  const webViewDimensions = useMemo(() => {
    // Use GridLayoutService for responsive spacing calculation
    const responsivePadding = GridLayoutService.calculateResponsiveSpacing(
      viewCount, 
      containerDimensions.containerWidth
    );
    
    // Adjust based on screen size
    const adjustedPadding = containerDimensions.containerWidth < 375 
      ? Math.max(responsivePadding - 2, 2) // Small screens - reduce spacing
      : containerDimensions.containerWidth > 768 
        ? responsivePadding + 2 // Large screens/tablets - increase spacing
        : responsivePadding; // Standard mobile
        
    return GridLayoutService.calculateWebViewDimensions(
      viewCount,
      containerDimensions.containerWidth,
      containerDimensions.containerHeight,
      adjustedPadding
    );
  }, [viewCount, containerDimensions]);

  // Enhanced viewport-based lazy loading
  const {
    visibleItems,
    itemVisibilities,
    updateScrollPosition,
    updateContainerHeight,
    getItemPriority,
    shouldRenderItem,
  } = useViewportLazyLoading(
    viewCount,
    gridInfo.dimensions,
    {
      containerHeight: containerDimensions.containerHeight,
      itemHeight: webViewDimensions.height + GridLayoutService.calculateResponsiveSpacing(viewCount, containerDimensions.containerWidth),
      scrollY,
      bufferSize: enableOptimization ? 2 : 1,
      throttleMs: 16,
    }
  );

  // Progressive loading management
  const {
    currentlyLoading,
    loadedItems,
    markItemLoaded,
    markItemFailed,
  } = useProgressiveLoading(
    visibleItems,
    itemVisibilities,
    {
      maxConcurrentLoads: enableOptimization ? maxConcurrentLoads : 5,
      loadDelay: enableOptimization ? 300 : 100,
      priorityLoadDelay: enableOptimization ? 100 : 50,
    }
  );

  // Handle smooth transitions when view count changes
  useEffect(() => {
    if (previousViewCount.current !== viewCount) {
      Animated.sequence([
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 0.7,
            duration: 150,
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 0.95,
            duration: 150,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
          }),
        ]),
      ]).start();

      previousViewCount.current = viewCount;
    }
  }, [viewCount, fadeAnim, scaleAnim]);

  // Performance monitoring with optimization
  useEffect(() => {
    if (onPerformanceUpdate) {
      performanceTimer.current = setInterval(() => {
        try {
          if (webViewPool && typeof webViewPool.getPerformanceMetrics === 'function') {
            const poolMetrics = webViewPool.getPerformanceMetrics();
            const memoryPressure = webViewPool.getMemoryPressureLevel();
            const optimalViews = webViewPool.getOptimalActiveViewCount();
            
            onPerformanceUpdate({
              ...poolMetrics,
              visibleItems: visibleItems.size,
              totalItems: viewCount,
              currentlyLoading: currentlyLoading.size,
              loadedItems: loadedItems.size,
              memoryPressure,
              optimalActiveViews: optimalViews,
              lazyLoadingEnabled: enableLazyLoading,
              poolingEnabled: enablePooling,
              optimizationEnabled: enableOptimization,
            });
          }
        } catch (error) {
          console.warn('Error getting performance metrics:', error);
        }
      }, 3000); // Update every 3 seconds for better responsiveness

      return () => {
        if (performanceTimer.current) {
          clearInterval(performanceTimer.current);
        }
      };
    }
  }, [onPerformanceUpdate, visibleItems.size, viewCount, currentlyLoading.size, loadedItems.size, enableLazyLoading, enablePooling, enableOptimization]);

  // Optimization monitoring
  useEffect(() => {
    if (enableOptimization && onOptimizationRecommendation) {
      optimizationTimer.current = setInterval(() => {
        const recommendation = webViewOptimizationService.getOptimizationRecommendation();
        
        // Only notify for medium or higher priority recommendations
        if (recommendation.priority !== 'low') {
          onOptimizationRecommendation(recommendation);
        }
      }, 15000); // Check every 15 seconds

      return () => {
        if (optimizationTimer.current) {
          clearInterval(optimizationTimer.current);
        }
      };
    }
  }, [enableOptimization, onOptimizationRecommendation]);

  // Handle container layout changes
  const handleContainerLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setContainerDimensions({
      containerWidth: width,
      containerHeight: height,
    });
    updateContainerHeight(height);
  }, [updateContainerHeight]);

  // Handle scroll events with optimization
  const handleScroll = useCallback((event: any) => {
    const newScrollY = event.nativeEvent.contentOffset.y;
    setScrollY(newScrollY);
    updateScrollPosition(newScrollY);
  }, [updateScrollPosition]);

  // Handle WebView callbacks
  const handleWebViewLoadStart = useCallback((index: number) => {
    onLoadStart?.(index);
  }, [onLoadStart]);

  const handleWebViewLoadEnd = useCallback((index: number) => {
    onLoadEnd?.(index);
    markItemLoaded(index);
  }, [onLoadEnd, markItemLoaded]);

  const handleWebViewError = useCallback((index: number, error: string) => {
    onError?.(index, error);
    markItemFailed(index);
  }, [onError, markItemFailed]);

  const handleWebViewMemoryWarning = useCallback((index: number, memoryUsage: number) => {
    onMemoryWarning?.(index);
    
    // Trigger performance optimization if memory usage is high
    if (memoryUsage > 80) {
      webViewPool.forceCleanup();
    }
  }, [onMemoryWarning]);

  // Render grid rows
  const renderGridRows = () => {
    const { rows, cols } = gridInfo.dimensions;
    const gridRows = [];

    for (let row = 0; row < rows; row++) {
      const rowItems = [];
      const startIndex = row * cols;
      const endIndex = Math.min(startIndex + cols, viewCount);

      for (let i = startIndex; i < endIndex; i++) {
        const col = i % cols;
        const proxy = proxyConfigs[i] || '';
        const isVisible = visibleItems.has(i);
        const priority = getItemPriority(i);
        const shouldRender = shouldRenderItem(i) || loadedItems.has(i);
        const isLoading = currentlyLoading.has(i);
        const responsiveSpacing = GridLayoutService.calculateResponsiveSpacing(viewCount, containerDimensions.containerWidth);
        
        rowItems.push(
          <View
            key={`webview-container-${i}`}
            style={{
              marginLeft: col === 0 ? 0 : responsiveSpacing,
            }}
          >
            <GridItem
              key={`webview-${i}`}
              index={i}
              url={url}
              proxy={proxy}
              displayMode={displayMode}
              width={webViewDimensions.width}
              height={webViewDimensions.height}
              isVisible={isVisible && shouldRender}
              enablePooling={enablePooling}
              priority={priority}
              isLoading={isLoading}
              onLoadStart={handleWebViewLoadStart}
              onLoadEnd={handleWebViewLoadEnd}
              onError={handleWebViewError}
              onMemoryWarning={handleWebViewMemoryWarning}
              shouldLoad={shouldLoad}
            />
          </View>
        );
      }

      const responsiveSpacing = GridLayoutService.calculateResponsiveSpacing(viewCount, containerDimensions.containerWidth);
      
      gridRows.push(
        <View 
          key={`grid-row-${row}`} 
          style={[
            styles.gridRow,
            { marginBottom: row === rows - 1 ? 0 : responsiveSpacing }
          ]}
        >
          {rowItems}
        </View>
      );
    }

    return gridRows;
  };

  // Render enhanced performance stats
  const renderPerformanceStats = () => {
    if (!enablePooling && !enableLazyLoading) return null;

    try {
      if (!webViewPool || typeof webViewPool.getPerformanceMetrics !== 'function') {
        return null;
      }

      const poolMetrics = webViewPool.getPerformanceMetrics();
      const memoryPressure = webViewPool.getMemoryPressureLevel();
      const optimalViews = webViewPool.getOptimalActiveViewCount();

    return (
      <View style={styles.performanceStats}>
        <View style={styles.statItem}>
          <Icon name="memory" size={14} color={theme.colors.primary} />
          <Text style={styles.statText}>
            Pool: {poolMetrics.totalPoolSize}
          </Text>
        </View>
        
        <View style={styles.statItem}>
          <Icon name="visibility" size={14} color={theme.colors.success} />
          <Text style={styles.statText}>
            Visible: {visibleItems.size}/{viewCount}
          </Text>
        </View>
        
        <View style={styles.statItem}>
          <Icon name="hourglass-empty" size={14} color={theme.colors.warning} />
          <Text style={styles.statText}>
            Loading: {currentlyLoading.size}
          </Text>
        </View>
        
        <View style={styles.statItem}>
          <Icon name="check-circle" size={14} color={theme.colors.success} />
          <Text style={styles.statText}>
            Loaded: {loadedItems.size}
          </Text>
        </View>
        
        <View style={styles.statItem}>
          <Icon 
            name="speed" 
            size={14} 
            color={memoryPressure === 'low' ? theme.colors.success : 
                   memoryPressure === 'medium' ? theme.colors.warning : theme.colors.error} 
          />
          <Text style={[
            styles.statText,
            { color: memoryPressure === 'low' ? theme.colors.success : 
                     memoryPressure === 'medium' ? theme.colors.warning : theme.colors.error }
          ]}>
            {memoryPressure.charAt(0).toUpperCase() + memoryPressure.slice(1)}
          </Text>
        </View>
        
        {enableOptimization && (
          <View style={styles.statItem}>
            <Icon name="tune" size={14} color={theme.colors.primary} />
            <Text style={styles.statText}>
              Opt: {optimalViews}
            </Text>
          </View>
        )}
      </View>
    );
    } catch (error) {
      console.warn('Error rendering performance stats:', error);
      return null;
    }
  };

  return (
    <View style={styles.container} onLayout={handleContainerLayout}>
      {renderPerformanceStats()}
      
      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View 
          style={[
            styles.gridContainer,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          {renderGridRows()}
        </Animated.View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  performanceStats: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    gap: theme.spacing.md,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  statText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.caption.fontSize,
    fontWeight: '500',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  gridContainer: {
    alignItems: 'center',
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  gridItem: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    ...theme.elevation.medium,
    position: 'relative',
  },
  webView: {
    flex: 1,
  },
  performanceIndicator: {
    position: 'absolute',
    top: theme.spacing.xs,
    right: theme.spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: theme.spacing.xs,
    paddingVertical: 2,
    borderRadius: theme.borderRadius.xs,
    gap: 2,
    zIndex: 1000,
  },
  performanceText: {
    color: theme.colors.text,
    fontSize: 9,
    fontWeight: '600',
  },
  placeholderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  placeholderIcon: {
    marginBottom: theme.spacing.xs,
    opacity: 0.6,
  },
  placeholderText: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    fontWeight: '600',
  },
  placeholderSubText: {
    color: theme.colors.textSecondary,
    fontSize: 10,
    textAlign: 'center',
    marginTop: theme.spacing.xs / 2,
    opacity: 0.8,
  },
  priorityIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 2,
  },
  priorityText: {
    color: theme.colors.text,
    fontSize: 7,
    fontWeight: 'bold',
  },
});

export default PooledWebViewGrid;