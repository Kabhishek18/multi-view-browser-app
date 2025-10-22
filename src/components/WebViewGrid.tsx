import React, { useMemo, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  LayoutChangeEvent,
  Animated,
} from 'react-native';
import { WebViewGridProps } from '../utils/types';
import { GridLayoutService } from '../services/ValidationService';
import { theme } from '../utils/constants';
import ProxyWebView from './ProxyWebView';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// Helper function to determine if device is in landscape mode
const isLandscape = (width: number, height: number): boolean => {
  return width > height;
};

// Helper function to get responsive padding based on screen size and view count
const getResponsivePadding = (width: number, viewCount: number): number => {
  // Use GridLayoutService for responsive spacing calculation
  const recommendedSpacing = GridLayoutService.calculateResponsiveSpacing(viewCount, width);
  
  // Adjust based on screen size
  if (width < 375) return Math.max(recommendedSpacing - 2, 2); // Small screens - reduce spacing
  if (width > 768) return recommendedSpacing + 2; // Large screens/tablets - increase spacing
  return recommendedSpacing; // Standard mobile
};

interface WebViewGridState {
  containerWidth: number;
  containerHeight: number;
}

const WebViewGrid: React.FC<WebViewGridProps> = ({
  viewCount,
  url,
  proxyConfigs,
  displayMode,
  autoReload,
  onLoadStart,
  onLoadEnd,
  onError,
  onMemoryWarning,
  onPerformanceMetrics,
  shouldLoad = true, // Default to true for backward compatibility
}) => {
  const [containerDimensions, setContainerDimensions] = React.useState<WebViewGridState>({
    containerWidth: screenWidth,
    containerHeight: screenHeight - 120, // Account for header and navigation
  });

  // Animation values for smooth transitions
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const previousViewCount = useRef(viewCount);

  // Handle orientation changes
  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setContainerDimensions(prev => ({
        ...prev,
        containerWidth: window.width,
        containerHeight: window.height - 120, // Account for header and navigation
      }));
    });

    return () => subscription?.remove();
  }, []);

  // Calculate grid layout information
  const gridInfo = useMemo(() => {
    return GridLayoutService.getGridLayoutInfo(viewCount);
  }, [viewCount]);

  // Calculate individual WebView dimensions with responsive padding
  const webViewDimensions = useMemo(() => {
    const responsivePadding = getResponsivePadding(containerDimensions.containerWidth, viewCount);
    return GridLayoutService.calculateWebViewDimensions(
      viewCount,
      containerDimensions.containerWidth,
      containerDimensions.containerHeight,
      responsivePadding
    );
  }, [viewCount, containerDimensions]);

  // Get responsive spacing for current screen size and view count
  const responsiveSpacing = useMemo(() => {
    return getResponsivePadding(containerDimensions.containerWidth, viewCount);
  }, [containerDimensions.containerWidth, viewCount]);

  // Handle smooth transitions when view count changes
  useEffect(() => {
    if (previousViewCount.current !== viewCount) {
      // Animate layout change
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

  // Handle container layout changes for responsive design
  const handleContainerLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setContainerDimensions({
      containerWidth: width,
      containerHeight: height,
    });
  };

  // Handle WebView callbacks
  const handleWebViewLoadStart = (index: number) => {
    onLoadStart?.(index);
  };

  const handleWebViewLoadEnd = (index: number) => {
    onLoadEnd?.(index);
  };

  const handleWebViewError = (index: number, error: string) => {
    onError?.(index, error);
  };

  const handleWebViewProgress = (index: number, progress: number) => {
    // Optional: Handle progress updates if needed
    console.log(`WebView ${index} progress: ${Math.round(progress * 100)}%`);
  };

  const handleWebViewMemoryWarning = (webViewId: string) => {
    const index = parseInt(webViewId.split('-')[1]);
    onMemoryWarning?.(index);
  };

  const handleWebViewPerformanceMetrics = (webViewId: string, metrics: any) => {
    const index = parseInt(webViewId.split('-')[1]);
    onPerformanceMetrics?.(index, metrics);
  };

  // Organize WebViews into rows for proper Flexbox layout
  const renderGridRows = () => {
    const { rows, cols } = gridInfo.dimensions;
    const gridRows = [];

    for (let row = 0; row < rows; row++) {
      const rowItems = [];
      const startIndex = row * cols;
      const endIndex = Math.min(startIndex + cols, viewCount);

      for (let i = startIndex; i < endIndex; i++) {
        const col = i % cols;
        // Safe proxy access with bounds checking
        const proxy = (proxyConfigs && proxyConfigs[i]) ? proxyConfigs[i] : undefined;
        
        rowItems.push(
          <View
            key={`webview-container-${i}`}
            style={[
              styles.webViewContainer,
              {
                width: webViewDimensions.width,
                height: webViewDimensions.height,
                marginLeft: col === 0 ? 0 : responsiveSpacing,
              },
            ]}
          >
            <ProxyWebView
              id={`webview-${i}`}
              url={url}
              proxy={proxy}
              displayMode={displayMode}
              autoReload={autoReload}
              onLoadStart={() => handleWebViewLoadStart(i)}
              onLoadEnd={() => handleWebViewLoadEnd(i)}
              onError={(_, error) => handleWebViewError(i, error)}
              onProgress={(_, progress) => handleWebViewProgress(i, progress)}
              onMemoryWarning={handleWebViewMemoryWarning}
              onPerformanceMetrics={handleWebViewPerformanceMetrics}
              style={styles.webView}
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

    return gridRows;
  };

  return (
    <View style={styles.container} onLayout={handleContainerLayout} testID="webview-grid">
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
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  gridContainer: {
    flex: 1,
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  webViewContainer: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    ...theme.elevation.medium,
  },
  webView: {
    flex: 1,
  },
});

export default WebViewGrid;