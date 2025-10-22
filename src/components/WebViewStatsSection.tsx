import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme } from '../utils/constants';
import { PerformanceState } from '../utils/types';

interface WebViewStatsSectionProps {
  performanceState: PerformanceState;
  realTimeMetrics?: any;
  onWebViewPress?: (webViewId: string) => void;
}

export const WebViewStatsSection: React.FC<WebViewStatsSectionProps> = ({
  performanceState,
  realTimeMetrics,
  onWebViewPress,
}) => {
  // Calculate pool utilization metrics
  const poolMetrics = useMemo(() => {
    const activeViews = performanceState.activeWebViews;
    const totalPoolSize = 20; // Assuming max pool size of 20
    const utilization = (activeViews / totalPoolSize) * 100;
    
    // Estimate recycled views (simplified calculation)
    const estimatedRecycled = Math.max(0, activeViews - 10);
    
    // Calculate efficiency score
    let efficiency = 100;
    if (utilization > 80) efficiency -= 30;
    else if (utilization > 60) efficiency -= 20;
    else if (utilization > 40) efficiency -= 10;
    
    return {
      active: activeViews,
      total: totalPoolSize,
      utilization,
      recycled: estimatedRecycled,
      efficiency: Math.max(0, efficiency),
    };
  }, [performanceState.activeWebViews]);

  // Generate individual WebView metrics (simulated)
  const individualMetrics = useMemo(() => {
    const metrics = [];
    const baseMemory = 25; // Base memory per WebView in MB
    
    for (let i = 0; i < poolMetrics.active; i++) {
      // Simulate varying memory usage
      const memoryVariation = Math.random() * 50; // 0-50MB variation
      const memoryUsage = baseMemory + memoryVariation;
      
      // Simulate load times from performanceState
      const loadTime = performanceState.loadTimes[i] || Math.random() * 5000 + 1000;
      
      // Simulate error count
      const errorCount = Math.floor(Math.random() * 3);
      
      // Determine status
      let status: 'active' | 'loading' | 'error' | 'idle' = 'active';
      if (errorCount > 0) status = 'error';
      else if (loadTime > 3000) status = 'loading';
      else if (Math.random() > 0.7) status = 'idle';
      
      metrics.push({
        id: `webview-${i}`,
        index: i,
        memoryUsage,
        loadTime,
        errorCount,
        status,
        url: `Site ${i + 1}`,
      });
    }
    
    return metrics.sort((a, b) => b.memoryUsage - a.memoryUsage);
  }, [poolMetrics.active, performanceState.loadTimes]);

  // Get utilization color
  const getUtilizationColor = (utilization: number) => {
    if (utilization > 80) return theme.colors.error;
    if (utilization > 60) return theme.colors.warning;
    if (utilization > 40) return '#FFC107';
    return theme.colors.success;
  };

  // Get status color and icon
  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'active':
        return { color: theme.colors.success, icon: 'check-circle' };
      case 'loading':
        return { color: '#FFC107', icon: 'hourglass-empty' };
      case 'error':
        return { color: theme.colors.error, icon: 'error' };
      case 'idle':
        return { color: theme.colors.textSecondary, icon: 'pause-circle-outline' };
      default:
        return { color: theme.colors.textSecondary, icon: 'help-outline' };
    }
  };

  // Render pool overview
  const renderPoolOverview = () => (
    <View style={styles.poolOverview}>
      <Text style={styles.sectionTitle}>WebView Pool Overview</Text>
      
      <View style={styles.poolMetrics}>
        <View style={styles.poolMetricItem}>
          <Text style={styles.poolMetricValue}>{poolMetrics.active}</Text>
          <Text style={styles.poolMetricLabel}>Active</Text>
        </View>
        
        <View style={styles.poolMetricItem}>
          <Text style={styles.poolMetricValue}>{poolMetrics.total}</Text>
          <Text style={styles.poolMetricLabel}>Pool Size</Text>
        </View>
        
        <View style={styles.poolMetricItem}>
          <Text style={[
            styles.poolMetricValue,
            { color: getUtilizationColor(poolMetrics.utilization) }
          ]}>
            {Math.round(poolMetrics.utilization)}%
          </Text>
          <Text style={styles.poolMetricLabel}>Utilization</Text>
        </View>
        
        <View style={styles.poolMetricItem}>
          <Text style={styles.poolMetricValue}>{poolMetrics.recycled}</Text>
          <Text style={styles.poolMetricLabel}>Recycled</Text>
        </View>
      </View>
      
      {/* Utilization Bar */}
      <View style={styles.utilizationBar}>
        <View style={styles.utilizationBarBackground}>
          <View
            style={[
              styles.utilizationBarFill,
              {
                width: `${poolMetrics.utilization}%`,
                backgroundColor: getUtilizationColor(poolMetrics.utilization),
              },
            ]}
          />
        </View>
        <Text style={styles.utilizationText}>
          Pool Utilization: {Math.round(poolMetrics.utilization)}%
        </Text>
      </View>
    </View>
  );

  // Render individual WebView item
  const renderWebViewItem = (webView: any) => {
    const statusInfo = getStatusInfo(webView.status);
    
    return (
      <TouchableOpacity
        key={webView.id}
        style={styles.webViewItem}
        onPress={() => onWebViewPress?.(webView.id)}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={`WebView ${webView.index + 1} details`}
      >
        <View style={styles.webViewHeader}>
          <View style={styles.webViewInfo}>
            <Text style={styles.webViewTitle}>{webView.url}</Text>
            <Text style={styles.webViewId}>WebView #{webView.index + 1}</Text>
          </View>
          
          <View style={styles.webViewStatus}>
            <Icon name={statusInfo.icon} size={16} color={statusInfo.color} />
            <Text style={[styles.webViewStatusText, { color: statusInfo.color }]}>
              {webView.status.charAt(0).toUpperCase() + webView.status.slice(1)}
            </Text>
          </View>
        </View>
        
        <View style={styles.webViewMetrics}>
          <View style={styles.webViewMetric}>
            <Icon name="memory" size={14} color={theme.colors.textSecondary} />
            <Text style={styles.webViewMetricText}>
              {Math.round(webView.memoryUsage)}MB
            </Text>
          </View>
          
          <View style={styles.webViewMetric}>
            <Icon name="timer" size={14} color={theme.colors.textSecondary} />
            <Text style={styles.webViewMetricText}>
              {(webView.loadTime / 1000).toFixed(1)}s
            </Text>
          </View>
          
          {webView.errorCount > 0 && (
            <View style={styles.webViewMetric}>
              <Icon name="error-outline" size={14} color={theme.colors.error} />
              <Text style={[styles.webViewMetricText, { color: theme.colors.error }]}>
                {webView.errorCount} errors
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Pool Overview */}
      {renderPoolOverview()}
      
      {/* Individual WebView Stats */}
      <View style={styles.individualStats}>
        <View style={styles.individualStatsHeader}>
          <Text style={styles.sectionTitle}>Individual WebView Metrics</Text>
          <Text style={styles.sectionSubtitle}>
            Showing {individualMetrics.length} active WebViews
          </Text>
        </View>
        
        {individualMetrics.length > 0 ? (
          <View style={styles.webViewList}>
            {individualMetrics.slice(0, 10).map(renderWebViewItem)}
            
            {individualMetrics.length > 10 && (
              <View style={styles.moreIndicator}>
                <Text style={styles.moreIndicatorText}>
                  +{individualMetrics.length - 10} more WebViews
                </Text>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.noWebViewsContainer}>
            <Icon name="view-module" size={48} color={theme.colors.textSecondary} />
            <Text style={styles.noWebViewsText}>No active WebViews</Text>
            <Text style={styles.noWebViewsSubtext}>
              Load some URLs to see WebView statistics
            </Text>
          </View>
        )}
      </View>
      
      {/* Performance Insights */}
      {individualMetrics.length > 0 && (
        <View style={styles.insights}>
          <Text style={styles.sectionTitle}>Performance Insights</Text>
          
          <View style={styles.insightsList}>
            {poolMetrics.utilization > 80 && (
              <View style={styles.insightItem}>
                <Icon name="warning" size={16} color={theme.colors.warning} />
                <Text style={styles.insightText}>
                  High pool utilization. Consider enabling lazy loading or reducing active WebViews.
                </Text>
              </View>
            )}
            
            {individualMetrics.some(wv => wv.memoryUsage > 75) && (
              <View style={styles.insightItem}>
                <Icon name="memory" size={16} color={theme.colors.warning} />
                <Text style={styles.insightText}>
                  Some WebViews are using high memory. Consider reloading heavy pages.
                </Text>
              </View>
            )}
            
            {individualMetrics.filter(wv => wv.status === 'error').length > 0 && (
              <View style={styles.insightItem}>
                <Icon name="error" size={16} color={theme.colors.error} />
                <Text style={styles.insightText}>
                  {individualMetrics.filter(wv => wv.status === 'error').length} WebViews have errors. 
                  Check network connectivity and URLs.
                </Text>
              </View>
            )}
            
            {poolMetrics.efficiency > 80 && (
              <View style={styles.insightItem}>
                <Icon name="check" size={16} color={theme.colors.success} />
                <Text style={styles.insightText}>
                  WebView pool is operating efficiently with good resource utilization.
                </Text>
              </View>
            )}
          </View>
        </View>
      )}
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
  sectionTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  sectionSubtitle: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  poolOverview: {
    marginBottom: theme.spacing.lg,
  },
  poolMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: theme.spacing.md,
  },
  poolMetricItem: {
    alignItems: 'center',
  },
  poolMetricValue: {
    ...theme.typography.h3,
    color: theme.colors.text,
    fontWeight: '700',
    marginBottom: theme.spacing.xs,
  },
  poolMetricLabel: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  utilizationBar: {
    marginTop: theme.spacing.sm,
  },
  utilizationBarBackground: {
    height: 8,
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: theme.spacing.xs,
  },
  utilizationBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  utilizationText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  individualStats: {
    marginBottom: theme.spacing.lg,
  },
  individualStatsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: theme.spacing.md,
  },
  webViewList: {
    gap: theme.spacing.sm,
  },
  webViewItem: {
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  webViewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.sm,
  },
  webViewInfo: {
    flex: 1,
  },
  webViewTitle: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '600',
    marginBottom: theme.spacing.xs,
  },
  webViewId: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  webViewStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  webViewStatusText: {
    ...theme.typography.caption,
    fontWeight: '600',
  },
  webViewMetrics: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  webViewMetric: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  webViewMetricText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  moreIndicator: {
    padding: theme.spacing.sm,
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderStyle: 'dashed',
  },
  moreIndicatorText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontStyle: 'italic',
  },
  noWebViewsContainer: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xl,
  },
  noWebViewsText: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.md,
    textAlign: 'center',
  },
  noWebViewsSubtext: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
    textAlign: 'center',
  },
  insights: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing.md,
  },
  insightsList: {
    gap: theme.spacing.sm,
  },
  insightItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
  },
  insightText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    flex: 1,
    lineHeight: 18,
  },
});