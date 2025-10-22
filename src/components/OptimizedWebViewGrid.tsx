import React, { useMemo, useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  LayoutChangeEvent,
  Animated,
  ScrollView,
  Text,
  VirtualizedList,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { WebViewGridProps } from '../utils/types';
import { GridLayoutService } from '../services/ValidationService';
import { theme } from '../utils/constants';
import { webViewPool } from '../services/WebViewPoolService';
import { useViewportLazyLoading, useProgressiveLoading } from '../hooks/useViewportLazyLoading';
import PooledWebView, { PooledWebViewRef } from './PooledWebView';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface OptimizedWebViewGridProps extends Omit<WebViewGridProps, 'proxyConfigs'> {
  proxyConfigs: string[];
  enableLazyLoading?: boolean;
  enablePooling?: boolean;
  enableVirtualization?: boolean;
  maxConcurrentLoads?: number;
  onPerformanceUpdate?: (metrics: any) => void;
}

interface GridItemData {
  index: number;
  url: string;
  proxy: string;
  displayMode: 'mobile' | 'desktop';
  isVisible: boolean;
  shouldRender: boolean;
  priority: 'high' | 'medium' | 'low';
}

interface VirtualizedGridItemProps {
  item: GridItemData;
  index: number;
  width: number;
  height: number;
  onLoadStart: (index: number) => void;
  onLoadEnd: (index: number) => void;
  onError: (index: number, error: string) => void;
  onMemoryWarning?: (index: number) => void;
  shouldLoad?: boolean;
}

// Memoized grid item component for optimal performance
const VirtualizedGridItem: React.FC<VirtualizedGridItemProps> = React.memo(({
  item,
  index,
  width,
  height,
  onLoadStart,
  onLoadEnd,
  onError,
  onMemoryWarning,
  shouldLoad = true,
}) => {
  const webViewRef = useRef<PooledWebViewRef>(null);
  const id = `webview-${item.index}`;

  const handleLoadStart = useCallback(() => {
    onLoadStart(item.index);
  }, [item.index, onLoadStart]);

  const handleLoadEnd = useCallback(() => {
    onLoadEnd(item.index);
  }, [item.index, onLoadEnd]);

  const handleError = useCallback((webViewId: string, error: string) => {
    const index = parseInt(webViewId.split('-')[1]);
    onError(index, error);
  }, [onError]);

  const handleMemoryWarning = useCallback((webViewId: string) => {
    const index = parseInt(webViewId.split('-')[1]);
    onMemoryWarning?.(index);
  }, [onMemoryWarning]);

  // Render placeholder for non-visible items
  if (!item.shouldRender) {
    return (
      <View style={[styles.gridItem, { width, height }]}>
        <View style={styles.placeholderContainer}>
          <Icon 
            name="web" 
            size={24} 
            color={theme.colors.textSecondary} 
            style={styles.placeholderIcon} 
          />
          <Text style={styles.placeholderText}>WebView {item.index + 1}</Text>
          <Text style={styles.placeholderSubText}>
            {item.priority === 'high' ? 'Loading...' : 'Waiting...'}
          </Text>
        </View>
        
        {/* Priority indicator */}
        <View style={[
          styles.priorityIndicator,
          { backgroundColor: getPriorityColor(item.priority) }
        ]}>
          <Text style={styles.priorityText}>
            {item.priority.charAt(0).toUpperCase()}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.gridItem, { width, height }]}>
      <PooledWebView
        ref={webViewRef}
        id={id}
        url={item.url}
        proxy={item.proxy}
        displayMode={item.displayMode}
        isVisible={item.isVisible}
        enablePooling={true}
        onLoadStart={handleLoadStart}
        onLoadEnd={handleLoadEnd}
        onError={handleError}
        onMemoryWarning={handleMemoryWarning}
        style={styles.webView}
        shouldLoad={shouldLoad}
      />
      
      {/* Performance indicators */}
      <View style={styles.performanceIndicators}>
        <View style={[
          styles.priorityIndicator,
          { backgroundColor: getPriorityColor(item.priority) }
        ]}>
          <Text style={styles.priorityText}>
            {item.priority.charAt(0).toUpperCase()}
          </Text>
        </View>
        
        <View style={styles.indexIndicator}>
          <Text style={styles.indexText}>{item.index + 1}</Text>
        </View>
      </View>
    </View>
  );
});

// Helper function to get priority color
const getPriorityColor = (priority: 'high' | 'medium' | 'low'): string => {
  switch (priority) {
    case 'high': return theme.colors.success;
    case 'medium': return theme.colors.warning;
    case 'low': return theme.colors.textSecondary;
    default: return theme.colors.textSecondary;
  }
};

const OptimizedWebViewGrid: React.FC<OptimizedWebViewGridProps> = ({
  viewCount,
  url,
  proxyConfigs,
  displayMode = 'mobile',
  enableLazyLoading = true,
  enablePooling = true,
  enableVirtualization = true,
  maxConcurrentLoads = 3,
  onLoadStart,
  onLoadEnd,
  onError,
  onMemoryWarning,
  onPerformanceUpdate,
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

  // Calculate grid layout information
  const gridInfo = useMemo(() => {
    return GridLayoutService.getGridLayoutInfo(viewCount);
  }, [viewCount]);

  // Calculate individual WebView dimensions
  const webViewDimensions = useMemo(() => {
    const responsivePadding = GridLayoutService.calculateResponsiveSpacing(
      viewCount, 
      containerDimensions.containerWidth
    );
        
    return GridLayoutService.calculateWebViewDimensions(
      viewCount,
      containerDimensions.containerWidth,
      containerDimensions.containerHeight,
      responsivePadding
    );
  }, [viewCount, containerDimensions]);

  // Viewport-based lazy loading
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
      bufferSize: 2,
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
      maxConcurrentLoads,
      loadDelay: 300,
      priorityLoadDelay: 100,
    }
  );

  // Prepare grid data for rendering
  const gridData = useMemo(() => {
    const data: GridItemData[] = [];
    
    for (let i = 0; i < viewCount; i++) {
      const proxy = proxyConfigs[i] || '';
      const isVisible = visibleItems.has(i);
      const priority = getItemPriority(i);
      const shouldRender = shouldRenderItem(i) || loadedItems.has(i);
      
      data.push({
        index: i,
        url,
        proxy,
        displayMode,
        isVisible,
        shouldRender,
        priority,
      });
    }
    
    return data;
  }, [viewCount, url, proxyConfigs, displayMode, visibleItems, getItemPriority, shouldRenderItem, loadedItems]);

  // Handle smooth transitions when view count changes
  useEffect(() => {
    if (previousViewCount.current !== viewCount) {
      Animated.sequence([
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 0.8,
            duration: 150,
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 0.98,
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

  // Performance monitoring
  useEffect(() => {
    if (onPerformanceUpdate) {
      performanceTimer.current = setInterval(() => {
        try {
          if (webViewPool && typeof webViewPool.getPerformanceMetrics === 'function') {
            const poolMetrics = webViewPool.getPerformanceMetrics();
            const memoryPressure = webViewPool.getMemoryPressureLevel();
            
            onPerformanceUpdate({
              ...poolMetrics,
              visibleItems: visibleItems.size,
              totalItems: viewCount,
              currentlyLoading: currentlyLoading.size,
              loadedItems: loadedItems.size,
              memoryPressure,
              optimalActiveViews: webViewPool.getOptimalActiveViewCount(),
              lazyLoadingEnabled: enableLazyLoading,
              poolingEnabled: enablePooling,
              virtualizationEnabled: enableVirtualization,
            });
          }
        } catch (error) {
          console.warn('Error getting performance metrics:', error);
        }
      }, 3000); // Update every 3 seconds

      return () => {
        if (performanceTimer.current) {
          clearInterval(performanceTimer.current);
        }
      };
    }
  }, [onPerformanceUpdate, visibleItems.size, viewCount, currentlyLoading.size, loadedItems.size, enableLazyLoading, enablePooling, enableVirtualization]);

  // Handle container layout changes
  const handleContainerLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setContainerDimensions({
      containerWidth: width,
      containerHeight: height,
    });
    updateContainerHeight(height);
  }, [updateContainerHeight]);

  // Handle scroll events
  const handleScroll = useCallback((event: any) => {
    const newScrollY = event.nativeEvent.contentOffset.y;
    setScrollY(newScrollY);
    updateScrollPosition(newScrollY);
  }, [updateScrollPosition]);

  // WebView event handlers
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

  const handleWebViewMemoryWarning = useCallback((index: number) => {
    onMemoryWarning?.(index);
    
    // Trigger pool cleanup if memory warning
    webViewPool.forceCleanup();
  }, [onMemoryWarning]);

  // Render using VirtualizedList for better performance with 20 items
  const renderVirtualizedGrid = () => {
    if (!enableVirtualization || viewCount <= 9) {
      return renderStandardGrid();
    }

    const { rows, cols } = gridInfo.dimensions;
    const responsiveSpacing = GridLayoutService.calculateResponsiveSpacing(viewCount, containerDimensions.containerWidth);
    const itemHeight = webViewDimensions.height + responsiveSpacing;

    // Group items by rows for virtualization
    const rowData = [];
    for (let row = 0; row < rows; row++) {
      const startIndex = row * cols;
      const endIndex = Math.min(startIndex + cols, viewCount);
      const rowItems = gridData.slice(startIndex, endIndex);
      rowData.push({ row, items: rowItems });
    }

    return (
      <VirtualizedList
        data={rowData}
        initialNumToRender={3}
        maxToRenderPerBatch={2}
        windowSize={5}
        removeClippedSubviews={true}
        getItemCount={() => rowData.length}
        getItem={(data, index) => data[index]}
        keyExtractor={(item) => `row-${item.row}`}
        renderItem={({ item: rowItem }) => (
          <View style={[styles.gridRow, { marginBottom: responsiveSpacing }]}>
            {rowItem.items.map((item: GridItemData, colIndex: number) => (
              <View
                key={`webview-${item.index}`}
                style={{
                  marginLeft: colIndex === 0 ? 0 : responsiveSpacing,
                }}
              >
                <VirtualizedGridItem
                  item={item}
                  index={item.index}
                  width={webViewDimensions.width}
                  height={webViewDimensions.height}
                  onLoadStart={handleWebViewLoadStart}
                  onLoadEnd={handleWebViewLoadEnd}
                  onError={handleWebViewError}
                  onMemoryWarning={handleWebViewMemoryWarning}
                  shouldLoad={shouldLoad}
                />
              </View>
            ))}
          </View>
        )}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
      />
    );
  };

  // Render standard grid for smaller view counts
  const renderStandardGrid = () => {
    const { rows, cols } = gridInfo.dimensions;
    const responsiveSpacing = GridLayoutService.calculateResponsiveSpacing(viewCount, containerDimensions.containerWidth);
    const gridRows = [];

    for (let row = 0; row < rows; row++) {
      const rowItems = [];
      const startIndex = row * cols;
      const endIndex = Math.min(startIndex + cols, viewCount);

      for (let i = startIndex; i < endIndex; i++) {
        const col = i % cols;
        const item = gridData[i];
        
        rowItems.push(
          <View
            key={`webview-container-${i}`}
            style={{
              marginLeft: col === 0 ? 0 : responsiveSpacing,
            }}
          >
            <VirtualizedGridItem
              item={item}
              index={i}
              width={webViewDimensions.width}
              height={webViewDimensions.height}
              onLoadStart={handleWebViewLoadStart}
              onLoadEnd={handleWebViewLoadEnd}
              onError={handleWebViewError}
              onMemoryWarning={handleWebViewMemoryWarning}
              shouldLoad={shouldLoad}
            />
          </View>
        );
      }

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

    return (
      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews={true}
      >
        {gridRows}
      </ScrollView>
    );
  };

  // Render performance stats
  const renderPerformanceStats = () => {
    try {
      if (!webViewPool || typeof webViewPool.getPerformanceMetrics !== 'function') {
        return null;
      }

      const poolMetrics = webViewPool.getPerformanceMetrics();
      const memoryPressure = webViewPool.getMemoryPressureLevel();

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
            {memoryPressure.toUpperCase()}
          </Text>
        </View>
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
      
      <Animated.View 
        style={[
          styles.gridContainer,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {renderVirtualizedGrid()}
      </Animated.View>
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
    gap: theme.spacing.sm,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs / 2,
  },
  statText: {
    color: theme.colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  gridContainer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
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
  performanceIndicators: {
    position: 'absolute',
    top: theme.spacing.xs,
    right: theme.spacing.xs,
    flexDirection: 'row',
    gap: theme.spacing.xs / 2,
    zIndex: 1000,
  },
  priorityIndicator: {
    width: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  priorityText: {
    color: theme.colors.text,
    fontSize: 8,
    fontWeight: 'bold',
  },
  indexIndicator: {
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: theme.spacing.xs / 2,
    paddingVertical: 1,
    borderRadius: theme.borderRadius.xs,
    minWidth: 16,
    alignItems: 'center',
  },
  indexText: {
    color: theme.colors.text,
    fontSize: 9,
    fontWeight: '600',
  },
});

export default OptimizedWebViewGrid;