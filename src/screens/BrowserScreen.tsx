import React, { useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Platform,
  ScrollView,
  BackHandler,
} from 'react-native';
import {useNavigation, useFocusEffect} from '@react-navigation/native';
import {StackNavigationProp} from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {theme} from '../utils/constants';
import {URLInput, WebViewGrid, PooledWebViewGrid, ErrorMessage, ErrorBoundary, WebsiteSuggestions, DebugInfo, AutoReloadTimer, PerformanceIndicator, PerformanceWarning, PerformanceToast} from '../components';
import OptimizedWebViewGrid from '../components/OptimizedWebViewGrid';
import {useURLManagement, useViewCountManagement, useProxyManagement, useAppContext, usePerformanceManagement, useAutoReloadManagement, useDisplayModeManagement} from '../context/AppContext';
import {useToast} from '../context/ToastContext';
import {ValidationService} from '../services/ValidationService';

type RootStackParamList = {
  Browser: undefined;
  Settings: undefined;
};

type BrowserScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  'Browser'
>;

const BrowserScreen: React.FC = () => {
  const navigation = useNavigation<BrowserScreenNavigationProp>();
  const { url, updateURL, loadURL, isLoading, errors } = useURLManagement();
  const { viewCount } = useViewCountManagement();
  const { proxyConfigs } = useProxyManagement();
  const { autoReload } = useAutoReloadManagement();
  const { displayMode } = useDisplayModeManagement();
  const { performanceSettings, performanceState, getPerformanceManager } = usePerformanceManagement();
  const { onWebViewLoadStart, onWebViewLoadEnd, onWebViewError, saveSettings } = useAppContext();
  const { showError, showWarning, showInfo } = useToast();
  const [performanceAlerts, setPerformanceAlerts] = React.useState<any[]>([]);
  const [showPerformanceWarning, setShowPerformanceWarning] = React.useState(false);
  const [showPerformanceToast, setShowPerformanceToast] = React.useState(false);
  const [currentPerformanceAlert, setCurrentPerformanceAlert] = React.useState<any>(null);
  const [shouldLoadURL, setShouldLoadURL] = React.useState(false); // Track when to actually load URLs

  // Handle Android back button
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        // If there are any loading WebViews, show confirmation
        const hasLoadingViews = isLoading.some(loading => loading);
        if (hasLoadingViews) {
          showWarning('WebViews are still loading...', 2000);
          return true; // Prevent default back action
        }
        return false; // Allow default back action
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [isLoading, showWarning])
  );

  // Monitor performance alerts
  useEffect(() => {
    const performanceManager = getPerformanceManager();
    if (performanceManager) {
      const alerts = performanceManager.getAlerts();
      const recentAlerts = alerts.filter(alert => Date.now() - alert.timestamp < 60000); // Last minute
      setPerformanceAlerts(recentAlerts);
      
      // Show performance warning if there are critical alerts
      const criticalAlerts = recentAlerts.filter(alert => alert.severity === 'critical');
      setShowPerformanceWarning(criticalAlerts.length > 0);
      
      // Show toast for new critical alerts
      if (criticalAlerts.length > 0 && !showPerformanceToast) {
        setCurrentPerformanceAlert(criticalAlerts[0]);
        setShowPerformanceToast(true);
      }
    }
  }, [getPerformanceManager, performanceState]);

  // Auto-save settings when URL or configuration changes
  useEffect(() => {
    const autoSave = async () => {
      try {
        // Only auto-save if URL is valid and not empty
        if (!url || url.trim().length === 0) {
          // Don't auto-save empty URLs to avoid validation errors
          console.log('Skipping auto-save: Empty URL');
          return;
        }
        
        // Check URL validity before saving
        const urlValidation = ValidationService.validateURL(url);
        
        if (!urlValidation.isValid) {
          // Don't auto-save invalid URLs
          console.log('Skipping auto-save: Invalid URL -', urlValidation.error);
          return;
        }
        
        // Additional check: ensure we have a reasonable configuration
        if (viewCount < 1 || viewCount > 10) {
          console.log('Skipping auto-save: Invalid view count -', viewCount);
          return;
        }
        
        await saveSettings();
        console.log('Auto-save successful');
      } catch (error) {
        // Silent save - don't show error to user for auto-save failures
        console.warn('Auto-save failed:', error);
      }
    };

    // Debounce auto-save to avoid excessive saves
    const timeoutId = setTimeout(autoSave, 2000); // Increased delay to give users more time to type
    return () => clearTimeout(timeoutId);
  }, [url, viewCount, proxyConfigs, saveSettings]);

  const handleSettingsPress = () => {
    navigation.navigate('Settings');
  };

  const handleURLChange = (newUrl: string) => {
    updateURL(newUrl);
  };

  const handleWebsiteSelect = (selectedUrl: string) => {
    updateURL(selectedUrl);
    // Auto-load the selected website
    setTimeout(() => {
      loadURL();
      showInfo(`Loading ${selectedUrl}...`, 2000);
    }, 100);
  };

  const handleURLChangeWithValidation = (newUrl: string) => {
    updateURL(newUrl);
    // Reset shouldLoadURL when URL changes (while typing)
    setShouldLoadURL(false);
    // Note: Validation warnings now only show on submit, not on every keystroke
  };

  const handleLoadURL = () => {
    try {
      // Show helpful message for potentially problematic URLs on submit
      if (url.includes('kabhishek18.com')) {
        showWarning('⚠️ kabhishek18.com does not exist. Try google.com, youtube.com, or github.com instead.', 4000);
        return;
      } else if (url.includes('example.com')) {
        showWarning('💡 example.com is just a placeholder. Try a real website like google.com', 3000);
        return;
      }
      
      // Trigger URL loading in WebViews
      setShouldLoadURL(true);
      loadURL();
      showInfo(`Loading URL in ${viewCount} WebView${viewCount > 1 ? 's' : ''}...`, 2000);
    } catch (error) {
      showError('Failed to load URL. Please check your connection.', 4000);
    }
  };

  // Check if any WebView is currently loading
  const isAnyLoading = isLoading.some(loading => loading);

  // Get active errors (non-empty error messages)
  const activeErrors = errors.filter((error, index) => 
    error && error.trim().length > 0 && index < viewCount
  );

  // WebView event handlers
  const handleWebViewLoadStart = (index: number) => {
    onWebViewLoadStart(index);
  };

  const handleWebViewLoadEnd = (index: number) => {
    onWebViewLoadEnd(index);
  };

  const handleWebViewError = (index: number, error: string) => {
    onWebViewError(index, error);
    // Show toast notification for WebView errors
    showError(`WebView ${index + 1}: ${error}`, 4000);
  };

  const handleMemoryWarning = (index: number) => {
    showWarning(`WebView ${index + 1} high memory usage detected`, 3000);
  };

  const handlePerformanceMetrics = (index: number, metrics: any) => {
    // Log performance metrics for debugging
    if (__DEV__) {
      console.log(`WebView ${index} performance metrics:`, metrics);
    }
    
    // Show warning for slow load times
    if (metrics.loadTime > 10000) { // 10 seconds
      showWarning(`WebView ${index + 1} slow loading: ${(metrics.loadTime / 1000).toFixed(1)}s`, 3000);
    }
  };

  const handleRetryAllErrors = () => {
    // Retry loading for all WebViews with errors
    loadURL();
    showWarning('Retrying all failed WebViews...', 2000);
  };

  const handleOptimizePerformance = () => {
    const performanceManager = getPerformanceManager();
    if (performanceManager) {
      performanceManager.forceOptimization('Manual optimization from browser screen');
      showInfo('Performance optimization applied', 2000);
      setShowPerformanceWarning(false);
    }
  };

  const handleDismissPerformanceWarning = () => {
    setShowPerformanceWarning(false);
  };

  const handleDismissPerformanceToast = () => {
    setShowPerformanceToast(false);
    setCurrentPerformanceAlert(null);
  };

  return (
    <ErrorBoundary>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Multi View Browser</Text>
          <View style={styles.headerRight}>
            {/* Performance indicator */}
            <PerformanceIndicator
              memoryUsage={performanceState.memoryUsage}
              size="small"
              showLabel={true}
              style={styles.performanceIndicator}
            />
            {/* Show view count indicator */}
            <View style={styles.viewCountIndicator}>
              <Icon name="view-module" size={14} color={theme.colors.textSecondary} />
              <Text style={styles.viewCountText}>
                {viewCount} view{viewCount > 1 ? 's' : ''}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.settingsButton}
              onPress={handleSettingsPress}
              testID="settings-button"
              accessibilityLabel="Open Settings"
              accessibilityRole="button"
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Icon name="settings" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>
        </View>
        
        <URLInput
          value={url}
          onChangeText={handleURLChangeWithValidation}
          onSubmit={handleLoadURL}
          isLoading={isAnyLoading}
        />
        
        {/* Auto-reload timer */}
        <AutoReloadTimer visible={autoReload.enabled} />
        
        {/* Performance warning */}
        {showPerformanceWarning && performanceAlerts.length > 0 && (
          <PerformanceWarning
            type={performanceAlerts[0].type}
            severity={performanceAlerts[0].severity}
            message={performanceAlerts[0].message}
            suggestions={performanceAlerts[0].suggestions}
            onDismiss={handleDismissPerformanceWarning}
            onOptimize={handleOptimizePerformance}
            showOptimizeButton={true}
            style={styles.performanceWarning}
          />
        )}
        
        {/* Debug info - show current state */}
        <DebugInfo visible={__DEV__} />
        
        {/* Show website suggestions when URL is empty or invalid */}
        <WebsiteSuggestions
          onSelectWebsite={handleWebsiteSelect}
          visible={!url || url.trim().length === 0}
        />
        
        {/* Show error summary if there are multiple errors */}
        {activeErrors.length > 1 && (
          <ErrorMessage
            message={`${activeErrors.length} WebViews failed to load. Check your network connection or proxy settings.`}
            type="error"
            onRetry={handleRetryAllErrors}
            retryText="Retry All"
            style={styles.errorSummary}
          />
        )}
        
        <View style={styles.content}>
          <ErrorBoundary
            fallback={
              <View style={styles.webViewErrorFallback}>
                <Text style={styles.webViewErrorText}>
                  WebView component failed to load
                </Text>
                <TouchableOpacity
                  style={styles.webViewRetryButton}
                  onPress={() => navigation.replace('Browser')}
                  activeOpacity={0.8}
                >
                  <Text style={styles.webViewRetryText}>Restart Browser</Text>
                </TouchableOpacity>
              </View>
            }
          >
            {viewCount > 12 ? (
              // Use optimized grid for high view counts (13-20)
              <OptimizedWebViewGrid
                viewCount={viewCount}
                url={url}
                proxyConfigs={proxyConfigs.map(config => config.value)}
                displayMode={displayMode}
                enableLazyLoading={true}
                enablePooling={true}
                enableVirtualization={viewCount > 16}
                maxConcurrentLoads={Math.min(3, Math.ceil(viewCount / 6))}
                onLoadStart={handleWebViewLoadStart}
                onLoadEnd={handleWebViewLoadEnd}
                onError={handleWebViewError}
                onMemoryWarning={handleMemoryWarning}
                onPerformanceUpdate={(metrics) => {
                  if (__DEV__) {
                    console.log('Optimized performance metrics:', metrics);
                  }
                }}
                shouldLoad={shouldLoadURL}
              />
            ) : performanceSettings.enableWebViewPooling ? (
              // Use pooled grid for medium view counts (1-12)
              <PooledWebViewGrid
                viewCount={viewCount}
                url={url}
                proxyConfigs={proxyConfigs.map(config => config.value)}
                displayMode={displayMode}
                enableLazyLoading={performanceSettings.enableLazyLoading}
                enablePooling={performanceSettings.enableWebViewPooling}
                enableOptimization={true}
                maxConcurrentLoads={viewCount > 6 ? 2 : 3}
                onLoadStart={handleWebViewLoadStart}
                onLoadEnd={handleWebViewLoadEnd}
                onError={handleWebViewError}
                onMemoryWarning={handleMemoryWarning}
                onPerformanceUpdate={(metrics) => {
                  if (__DEV__) {
                    console.log('Pooled performance metrics:', metrics);
                  }
                }}
                onOptimizationRecommendation={(recommendation) => {
                  if (recommendation.priority === 'high' || recommendation.priority === 'critical') {
                    showWarning(`Performance: ${recommendation.reason}`, 5000);
                  }
                }}
                shouldLoad={shouldLoadURL}
              />
            ) : (
              // Use standard grid for low view counts
              <WebViewGrid
                viewCount={viewCount}
                url={url}
                proxyConfigs={proxyConfigs}
                displayMode={displayMode}
                autoReload={autoReload}
                onLoadStart={handleWebViewLoadStart}
                onLoadEnd={handleWebViewLoadEnd}
                onError={handleWebViewError}
                onMemoryWarning={handleMemoryWarning}
                onPerformanceMetrics={handlePerformanceMetrics}
                shouldLoad={shouldLoadURL}
              />
            )}
          </ErrorBoundary>
        </View>

        {/* Performance Toast Notification */}
        {currentPerformanceAlert && (
          <PerformanceToast
            visible={showPerformanceToast}
            type={currentPerformanceAlert.type}
            severity={currentPerformanceAlert.severity}
            message={currentPerformanceAlert.message}
            onDismiss={handleDismissPerformanceToast}
            onOptimize={handleOptimizePerformance}
            duration={8000} // 8 seconds for critical alerts
            showOptimizeButton={true}
          />
        )}
      </SafeAreaView>
    </ErrorBoundary>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  title: {
    ...theme.typography.h2,
    color: theme.colors.text,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  performanceIndicator: {
    marginRight: theme.spacing.xs,
  },
  viewCountIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: theme.spacing.sm,
    paddingHorizontal: theme.spacing.xs,
    paddingVertical: 2,
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.xs,
    gap: theme.spacing.xs / 2,
  },
  viewCountText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  settingsButton: {
    padding: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: 'transparent',
    // Add visual feedback for touch
    ...Platform.select({
      ios: {
        shadowColor: 'transparent',
      },
      android: {
        elevation: 0,
      },
    }),
  },
  content: {
    flex: 1,
  },
  errorSummary: {
    marginHorizontal: 0,
    marginVertical: theme.spacing.xs,
  },
  performanceWarning: {
    marginHorizontal: theme.spacing.md,
    marginVertical: theme.spacing.xs,
  },
  webViewErrorFallback: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    margin: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
  },
  webViewErrorText: {
    ...theme.typography.body,
    color: theme.colors.error,
    textAlign: 'center',
    marginBottom: theme.spacing.lg,
  },
  webViewRetryButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
  },
  webViewRetryText: {
    ...theme.typography.button,
    color: theme.colors.text,
  },
  debugContainer: {
    backgroundColor: theme.colors.warning,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    marginHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.xs,
  },
  debugText: {
    ...theme.typography.caption,
    color: theme.colors.background,
    textAlign: 'center',
  },
});

export default BrowserScreen;