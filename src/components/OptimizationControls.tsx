import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Share, Platform } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme } from '../utils/constants';
import { PerformanceState } from '../utils/types';
import { usePerformanceManagement } from '../context/AppContext';
import { useToast } from '../context/ToastContext';

interface OptimizationControlsProps {
  onOptimize?: () => void;
  performanceState?: PerformanceState;
  onClearCache?: () => void;
  onForceGarbageCollection?: () => void;
  onReduceWebViews?: () => void;
  onExportData?: () => void;
}

export const OptimizationControls: React.FC<OptimizationControlsProps> = ({
  onOptimize,
  performanceState: propPerformanceState,
  onClearCache,
  onForceGarbageCollection,
  onReduceWebViews,
  onExportData,
}) => {
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [lastOptimization, setLastOptimization] = useState<number | null>(null);
  const [autoOptimizationEnabled, setAutoOptimizationEnabled] = useState(true);

  // Use performance management context
  const {
    performanceState: contextPerformanceState,
    getPerformanceManager,
    forcePerformanceOptimization,
    getPerformanceRecommendations,
    getRealTimeMetrics,
    getMetricsHistory,
  } = usePerformanceManagement();

  const { showSuccess, showError, showWarning, showInfo } = useToast();

  // Use prop performance state or context state
  const performanceState = propPerformanceState || contextPerformanceState;

  // Handle optimization with loading state
  const handleOptimize = useCallback(async () => {
    setIsOptimizing(true);
    try {
      if (onOptimize) {
        await onOptimize();
      } else {
        // Use context method
        forcePerformanceOptimization('Manual optimization from controls');
        showSuccess('Performance optimization completed');
      }
      setLastOptimization(Date.now());
    } catch (error) {
      console.error('Optimization error:', error);
      showError('Failed to optimize performance');
    } finally {
      setIsOptimizing(false);
    }
  }, [onOptimize, forcePerformanceOptimization, showSuccess, showError]);

  // Handle cache clearing with WebView pool cleanup
  const handleClearCacheEnhanced = useCallback(async () => {
    try {
      const performanceManager = getPerformanceManager();
      
      // Clear WebView cache through performance manager
      if (performanceManager && performanceManager.webViewPool) {
        performanceManager.webViewPool.forceCleanup();
        showSuccess('WebView cache cleared successfully');
      }
      
      // Call custom handler if provided
      if (onClearCache) {
        await onClearCache();
      }
      
      // Force garbage collection after cache clear
      if (global.gc) {
        global.gc();
        showInfo('Garbage collection completed');
      }
    } catch (error) {
      console.error('Cache clear error:', error);
      showError('Failed to clear cache');
    }
  }, [getPerformanceManager, onClearCache, showSuccess, showError, showInfo]);

  // Handle garbage collection
  const handleForceGarbageCollectionEnhanced = useCallback(async () => {
    try {
      // Force JavaScript garbage collection if available
      if (global.gc) {
        global.gc();
        showSuccess('Garbage collection completed');
      } else {
        // Fallback: trigger memory cleanup through performance manager
        const performanceManager = getPerformanceManager();
        if (performanceManager) {
          performanceManager.forceOptimization('Manual garbage collection');
          showSuccess('Memory cleanup completed');
        } else {
          showWarning('Garbage collection not available on this platform');
        }
      }
      
      // Call custom handler if provided
      if (onForceGarbageCollection) {
        await onForceGarbageCollection();
      }
    } catch (error) {
      console.error('Garbage collection error:', error);
      showError('Failed to perform garbage collection');
    }
  }, [getPerformanceManager, onForceGarbageCollection, showSuccess, showWarning, showError]);

  // Handle WebView reduction
  const handleReduceWebViewsEnhanced = useCallback(async () => {
    try {
      const performanceManager = getPerformanceManager();
      
      if (performanceManager && performanceManager.webViewPool) {
        const currentActive = performanceState.activeWebViews;
        const targetActive = Math.max(5, Math.floor(currentActive * 0.7)); // Reduce by 30%
        
        // Reduce active WebViews through pool management
        performanceManager.webViewPool.setMaxActiveInstances(targetActive);
        showSuccess(`Reduced active WebViews from ${currentActive} to ${targetActive}`);
      }
      
      // Call custom handler if provided
      if (onReduceWebViews) {
        await onReduceWebViews();
      }
    } catch (error) {
      console.error('WebView reduction error:', error);
      showError('Failed to reduce WebViews');
    }
  }, [getPerformanceManager, performanceState.activeWebViews, onReduceWebViews, showSuccess, showError]);

  // Handle performance data export
  const handleExportDataEnhanced = useCallback(async () => {
    setIsExporting(true);
    try {
      // Collect comprehensive performance data
      const realTimeMetrics = getRealTimeMetrics();
      const recommendations = getPerformanceRecommendations();
      const metricsHistory = getMetricsHistory('24h');
      
      const exportData = {
        timestamp: new Date().toISOString(),
        performanceState,
        realTimeMetrics,
        recommendations,
        metricsHistory: metricsHistory.slice(-100), // Last 100 entries
        systemInfo: {
          platform: Platform.OS,
          version: Platform.Version,
        },
        optimizationHistory: lastOptimization ? [
          {
            timestamp: lastOptimization,
            type: 'manual',
            reason: 'User triggered optimization'
          }
        ] : [],
      };

      const jsonData = JSON.stringify(exportData, null, 2);
      
      if (onExportData) {
        await onExportData();
      } else {
        // Use native sharing
        await Share.share({
          message: `Performance Data Export - ${new Date().toLocaleDateString()}\n\n${jsonData}`,
          title: 'Multi View App Performance Data',
        });
      }
      
      showSuccess('Performance data exported successfully');
    } catch (error) {
      console.error('Export error:', error);
      showError('Failed to export performance data');
    } finally {
      setIsExporting(false);
    }
  }, [
    getRealTimeMetrics,
    getPerformanceRecommendations,
    getMetricsHistory,
    performanceState,
    lastOptimization,
    onExportData,
    showSuccess,
    showError,
  ]);

  // Automatic optimization trigger based on thresholds
  useEffect(() => {
    if (!autoOptimizationEnabled) return;

    const checkAutoOptimization = () => {
      const shouldOptimize = 
        performanceState.memoryUsage > 400 || // High memory usage
        performanceState.activeWebViews > 15 || // Too many WebViews
        performanceState.autoReloadEfficiency < 70; // Low efficiency

      if (shouldOptimize && (!lastOptimization || Date.now() - lastOptimization > 300000)) { // 5 minutes cooldown
        showWarning('Performance issues detected - automatic optimization recommended');
        
        // Auto-optimize after 10 seconds if user doesn't intervene
        const autoOptimizeTimer = setTimeout(() => {
          handleOptimize();
          showInfo('Automatic performance optimization applied');
        }, 10000);

        return () => clearTimeout(autoOptimizeTimer);
      }
    };

    const interval = setInterval(checkAutoOptimization, 30000); // Check every 30 seconds
    return () => clearInterval(interval);
  }, [performanceState, autoOptimizationEnabled, lastOptimization, handleOptimize, showWarning, showInfo]);

  // Handle clear cache with confirmation
  const handleClearCache = useCallback(() => {
    Alert.alert(
      'Clear WebView Cache',
      'This will clear all cached data from WebViews. This may temporarily slow down page loading but can free up memory.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Cache',
          style: 'destructive',
          onPress: handleClearCacheEnhanced,
        },
      ]
    );
  }, [handleClearCacheEnhanced]);

  // Handle force garbage collection with confirmation
  const handleForceGarbageCollection = useCallback(() => {
    Alert.alert(
      'Force Garbage Collection',
      'This will attempt to free up unused memory. The app may briefly pause during this process.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Force GC',
          style: 'default',
          onPress: handleForceGarbageCollectionEnhanced,
        },
      ]
    );
  }, [handleForceGarbageCollectionEnhanced]);

  // Handle reduce WebViews with confirmation
  const handleReduceWebViews = useCallback(() => {
    Alert.alert(
      'Reduce Active WebViews',
      `This will reduce the number of active WebViews from ${performanceState.activeWebViews} to a more optimal level. Some content may need to be reloaded.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reduce',
          style: 'default',
          onPress: handleReduceWebViewsEnhanced,
        },
      ]
    );
  }, [performanceState.activeWebViews, handleReduceWebViewsEnhanced]);

  // Handle export data with confirmation
  const handleExportData = useCallback(() => {
    Alert.alert(
      'Export Performance Data',
      'This will export current performance metrics and history for analysis.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Export',
          style: 'default',
          onPress: handleExportDataEnhanced,
        },
      ]
    );
  }, [handleExportDataEnhanced]);

  // Get optimization urgency
  const getOptimizationUrgency = () => {
    let urgency = 'normal';
    let urgencyColor = theme.colors.primary;
    let urgencyIcon = 'tune';
    
    if (performanceState.memoryUsage > 400 || performanceState.activeWebViews > 15) {
      urgency = 'high';
      urgencyColor = theme.colors.error;
      urgencyIcon = 'priority-high';
    } else if (performanceState.memoryUsage > 300 || performanceState.activeWebViews > 10) {
      urgency = 'medium';
      urgencyColor = theme.colors.warning;
      urgencyIcon = 'warning';
    }
    
    return { urgency, urgencyColor, urgencyIcon };
  };

  const { urgency, urgencyColor, urgencyIcon } = getOptimizationUrgency();

  // Render control button
  const renderControlButton = (
    title: string,
    description: string,
    icon: string,
    onPress: () => void,
    variant: 'primary' | 'secondary' | 'destructive' = 'secondary',
    disabled: boolean = false
  ) => {
    const getButtonStyle = () => {
      if (disabled) {
        return {
          backgroundColor: theme.colors.surfaceVariant,
          borderColor: theme.colors.border,
          opacity: 0.5,
        };
      }
      
      switch (variant) {
        case 'primary':
          return {
            backgroundColor: urgencyColor + '20',
            borderColor: urgencyColor + '40',
          };
        case 'destructive':
          return {
            backgroundColor: theme.colors.error + '20',
            borderColor: theme.colors.error + '40',
          };
        default:
          return {
            backgroundColor: theme.colors.surfaceVariant,
            borderColor: theme.colors.border,
          };
      }
    };

    const getTextColor = () => {
      if (disabled) return theme.colors.textSecondary;
      
      switch (variant) {
        case 'primary':
          return urgencyColor;
        case 'destructive':
          return theme.colors.error;
        default:
          return theme.colors.text;
      }
    };

    return (
      <TouchableOpacity
        style={[styles.controlButton, getButtonStyle()]}
        onPress={onPress}
        disabled={disabled}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={title}
      >
        <View style={styles.controlButtonHeader}>
          <Icon name={icon} size={20} color={getTextColor()} />
          <Text style={[styles.controlButtonTitle, { color: getTextColor() }]}>
            {title}
          </Text>
        </View>
        <Text style={styles.controlButtonDescription}>
          {description}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Optimization Controls</Text>
        <View style={[styles.urgencyBadge, { backgroundColor: urgencyColor + '20' }]}>
          <Icon name={urgencyIcon} size={14} color={urgencyColor} />
          <Text style={[styles.urgencyText, { color: urgencyColor }]}>
            {urgency.charAt(0).toUpperCase() + urgency.slice(1)} Priority
          </Text>
        </View>
      </View>

      {/* Main Optimization Button */}
      <TouchableOpacity
        style={[
          styles.mainOptimizeButton,
          {
            backgroundColor: urgencyColor,
            opacity: isOptimizing ? 0.7 : 1,
          },
        ]}
        onPress={handleOptimize}
        disabled={isOptimizing}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel="Run performance optimization"
      >
        <Icon 
          name={isOptimizing ? 'hourglass-empty' : 'auto-fix-high'} 
          size={24} 
          color={theme.colors.text} 
        />
        <Text style={styles.mainOptimizeButtonText}>
          {isOptimizing ? 'Optimizing...' : 'Optimize Performance'}
        </Text>
        <Text style={styles.mainOptimizeButtonSubtext}>
          {urgency === 'high' ? 'Critical optimization needed' :
           urgency === 'medium' ? 'Optimization recommended' :
           'Maintain optimal performance'}
        </Text>
      </TouchableOpacity>

      {/* Auto-optimization Toggle */}
      <View style={styles.autoOptimizationSection}>
        <TouchableOpacity
          style={styles.autoOptimizationToggle}
          onPress={() => setAutoOptimizationEnabled(!autoOptimizationEnabled)}
          activeOpacity={0.7}
        >
          <Icon 
            name={autoOptimizationEnabled ? 'toggle-on' : 'toggle-off'} 
            size={24} 
            color={autoOptimizationEnabled ? theme.colors.primary : theme.colors.textSecondary} 
          />
          <View style={styles.autoOptimizationText}>
            <Text style={styles.autoOptimizationTitle}>
              Automatic Optimization
            </Text>
            <Text style={styles.autoOptimizationDescription}>
              {autoOptimizationEnabled 
                ? 'System will automatically optimize when thresholds are exceeded'
                : 'Manual optimization only - automatic triggers disabled'
              }
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Individual Controls */}
      <View style={styles.controlsGrid}>
        {renderControlButton(
          'Clear Cache',
          'Free up memory by clearing WebView cache',
          'clear-all',
          handleClearCache,
          'secondary'
        )}

        {renderControlButton(
          'Force GC',
          'Force garbage collection to free unused memory',
          'memory',
          handleForceGarbageCollection,
          'secondary'
        )}

        {renderControlButton(
          'Reduce WebViews',
          `Reduce active WebViews from ${performanceState.activeWebViews}`,
          'view-module',
          handleReduceWebViews,
          'secondary',
          performanceState.activeWebViews <= 5
        )}

        {renderControlButton(
          'Export Data',
          isExporting ? 'Exporting...' : 'Export Data',
          isExporting ? 'hourglass-empty' : 'file-download',
          handleExportData,
          'secondary',
          isExporting
        )}
      </View>

      {/* Performance Status */}
      <View style={styles.statusSection}>
        <Text style={styles.statusTitle}>Current Status</Text>
        <View style={styles.statusMetrics}>
          <View style={styles.statusMetric}>
            <Icon name="memory" size={16} color={theme.colors.textSecondary} />
            <Text style={styles.statusMetricText}>
              Memory: {Math.round(performanceState.memoryUsage)}MB
            </Text>
            <View style={[
              styles.statusIndicator,
              {
                backgroundColor: performanceState.memoryUsage > 400 ? theme.colors.error :
                                performanceState.memoryUsage > 300 ? theme.colors.warning :
                                theme.colors.success
              }
            ]} />
          </View>

          <View style={styles.statusMetric}>
            <Icon name="view-module" size={16} color={theme.colors.textSecondary} />
            <Text style={styles.statusMetricText}>
              WebViews: {performanceState.activeWebViews}
            </Text>
            <View style={[
              styles.statusIndicator,
              {
                backgroundColor: performanceState.activeWebViews > 15 ? theme.colors.error :
                                performanceState.activeWebViews > 10 ? theme.colors.warning :
                                theme.colors.success
              }
            ]} />
          </View>

          <View style={styles.statusMetric}>
            <Icon name="network-check" size={16} color={theme.colors.textSecondary} />
            <Text style={styles.statusMetricText}>
              Network: {performanceState.networkRequests}/min
            </Text>
            <View style={[
              styles.statusIndicator,
              {
                backgroundColor: performanceState.networkRequests > 100 ? theme.colors.warning :
                                theme.colors.success
              }
            ]} />
          </View>

          <View style={styles.statusMetric}>
            <Icon name="refresh" size={16} color={theme.colors.textSecondary} />
            <Text style={styles.statusMetricText}>
              Success: {Math.round(performanceState.autoReloadEfficiency)}%
            </Text>
            <View style={[
              styles.statusIndicator,
              {
                backgroundColor: performanceState.autoReloadEfficiency < 80 ? theme.colors.warning :
                                theme.colors.success
              }
            ]} />
          </View>
        </View>
      </View>

      {/* Last Optimization Info */}
      {lastOptimization && (
        <View style={styles.lastOptimizationSection}>
          <Text style={styles.lastOptimizationTitle}>Last Optimization</Text>
          <Text style={styles.lastOptimizationTime}>
            {new Date(lastOptimization).toLocaleString()}
          </Text>
        </View>
      )}

      {/* Tips */}
      <View style={styles.tipsSection}>
        <Text style={styles.tipsTitle}>Optimization Tips</Text>
        <View style={styles.tipsList}>
          <View style={styles.tipItem}>
            <Icon name="lightbulb-outline" size={14} color={theme.colors.primary} />
            <Text style={styles.tipText}>
              Regular optimization helps maintain smooth performance
            </Text>
          </View>
          <View style={styles.tipItem}>
            <Icon name="lightbulb-outline" size={14} color={theme.colors.primary} />
            <Text style={styles.tipText}>
              Monitor memory usage and reduce WebViews when needed
            </Text>
          </View>
          <View style={styles.tipItem}>
            <Icon name="lightbulb-outline" size={14} color={theme.colors.primary} />
            <Text style={styles.tipText}>
              Clear cache periodically to free up storage space
            </Text>
          </View>
          <View style={styles.tipItem}>
            <Icon name="lightbulb-outline" size={14} color={theme.colors.primary} />
            <Text style={styles.tipText}>
              Enable automatic optimization for hands-free performance management
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  title: {
    ...theme.typography.h3,
    color: theme.colors.text,
  },
  urgencyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
  },
  urgencyText: {
    ...theme.typography.caption,
    fontWeight: '600',
  },
  mainOptimizeButton: {
    alignItems: 'center',
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.md,
    ...theme.elevation.medium,
  },
  mainOptimizeButtonText: {
    ...theme.typography.h3,
    color: theme.colors.text,
    fontWeight: '700',
    marginTop: theme.spacing.sm,
  },
  mainOptimizeButtonSubtext: {
    ...theme.typography.caption,
    color: theme.colors.text,
    opacity: 0.8,
    marginTop: theme.spacing.xs,
  },
  controlsGrid: {
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  controlButton: {
    padding: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
  },
  controlButtonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
  },
  controlButtonTitle: {
    ...theme.typography.body,
    fontWeight: '600',
  },
  controlButtonDescription: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    lineHeight: 16,
  },
  statusSection: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  statusTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  statusMetrics: {
    gap: theme.spacing.sm,
  },
  statusMetric: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  statusMetricText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    flex: 1,
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  tipsSection: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing.md,
  },
  tipsTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  tipsList: {
    gap: theme.spacing.sm,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
  },
  tipText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    flex: 1,
    lineHeight: 16,
  },
  autoOptimizationSection: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  autoOptimizationToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  autoOptimizationText: {
    flex: 1,
  },
  autoOptimizationTitle: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '600',
    marginBottom: theme.spacing.xs,
  },
  autoOptimizationDescription: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    lineHeight: 16,
  },
  lastOptimizationSection: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing.md,
    marginBottom: theme.spacing.md,
    alignItems: 'center',
  },
  lastOptimizationTitle: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  lastOptimizationTime: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '600',
  },
});