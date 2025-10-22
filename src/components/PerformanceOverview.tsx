import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme } from '../utils/constants';
import { PerformanceState } from '../utils/types';

interface PerformanceOverviewProps {
  performanceState: PerformanceState;
  realTimeMetrics?: any;
}

export const PerformanceOverview: React.FC<PerformanceOverviewProps> = ({
  performanceState,
  realTimeMetrics,
}) => {
  // Calculate overall performance score
  const calculatePerformanceScore = (): number => {
    let score = 100;
    
    // Memory usage impact (0-40 points)
    const memoryUsagePercent = (performanceState.memoryUsage / 512) * 100;
    if (memoryUsagePercent > 90) score -= 40;
    else if (memoryUsagePercent > 75) score -= 30;
    else if (memoryUsagePercent > 60) score -= 20;
    else if (memoryUsagePercent > 40) score -= 10;
    
    // Active WebViews impact (0-30 points)
    if (performanceState.activeWebViews > 20) score -= 30;
    else if (performanceState.activeWebViews > 15) score -= 20;
    else if (performanceState.activeWebViews > 10) score -= 15;
    else if (performanceState.activeWebViews > 5) score -= 10;
    
    // Network requests impact (0-20 points)
    if (performanceState.networkRequests > 200) score -= 20;
    else if (performanceState.networkRequests > 100) score -= 15;
    else if (performanceState.networkRequests > 50) score -= 10;
    
    // Auto-reload efficiency impact (0-10 points)
    if (performanceState.autoReloadEfficiency < 70) score -= 10;
    else if (performanceState.autoReloadEfficiency < 85) score -= 5;
    
    return Math.max(0, Math.min(100, score));
  };

  const performanceScore = calculatePerformanceScore();

  // Get system health status
  const getSystemHealth = (score: number): { status: string; color: string; icon: string } => {
    if (score >= 85) {
      return { status: 'Excellent', color: theme.colors.success, icon: 'check-circle' };
    } else if (score >= 70) {
      return { status: 'Good', color: '#4CAF50', icon: 'check-circle-outline' };
    } else if (score >= 50) {
      return { status: 'Fair', color: '#FFC107', icon: 'warning' };
    } else if (score >= 30) {
      return { status: 'Poor', color: theme.colors.warning, icon: 'error-outline' };
    } else {
      return { status: 'Critical', color: theme.colors.error, icon: 'error' };
    }
  };

  const systemHealth = getSystemHealth(performanceScore);

  // Get memory usage severity
  const getMemorySeverity = (usage: number): { color: string; icon: string } => {
    if (usage > 400) return { color: theme.colors.error, icon: 'memory' };
    if (usage > 300) return { color: theme.colors.warning, icon: 'memory' };
    if (usage > 200) return { color: '#FFC107', icon: 'memory' };
    return { color: theme.colors.textSecondary, icon: 'memory' };
  };

  const memorySeverity = getMemorySeverity(performanceState.memoryUsage);

  // Get WebView count severity
  const getWebViewSeverity = (count: number): { color: string; icon: string } => {
    if (count > 15) return { color: theme.colors.error, icon: 'view-module' };
    if (count > 10) return { color: theme.colors.warning, icon: 'view-module' };
    if (count > 5) return { color: '#FFC107', icon: 'view-module' };
    return { color: theme.colors.textSecondary, icon: 'view-module' };
  };

  const webViewSeverity = getWebViewSeverity(performanceState.activeWebViews);

  // Calculate average load time
  const averageLoadTime = performanceState.loadTimes.length > 0
    ? performanceState.loadTimes.reduce((sum, time) => sum + time, 0) / performanceState.loadTimes.length
    : 0;

  // Render metric card
  const renderMetricCard = (
    title: string,
    value: string,
    icon: string,
    color: string,
    subtitle?: string
  ) => (
    <View style={[styles.metricCard, { borderLeftColor: color }]}>
      <View style={styles.metricHeader}>
        <Icon name={icon} size={20} color={color} />
        <Text style={styles.metricTitle}>{title}</Text>
      </View>
      <Text style={[styles.metricValue, { color }]}>{value}</Text>
      {subtitle && <Text style={styles.metricSubtitle}>{subtitle}</Text>}
    </View>
  );

  return (
    <View style={styles.container}>
      {/* System Health Header */}
      <View style={styles.healthHeader}>
        <View style={styles.healthIndicator}>
          <Icon name={systemHealth.icon} size={32} color={systemHealth.color} />
          <View style={styles.healthText}>
            <Text style={styles.healthStatus}>{systemHealth.status}</Text>
            <Text style={styles.healthScore}>Performance Score: {Math.round(performanceScore)}/100</Text>
          </View>
        </View>
      </View>

      {/* Metrics Grid */}
      <View style={styles.metricsGrid}>
        {renderMetricCard(
          'Memory Usage',
          `${Math.round(performanceState.memoryUsage)}MB`,
          memorySeverity.icon,
          memorySeverity.color,
          realTimeMetrics ? `Peak: ${Math.round(realTimeMetrics.memoryUsage * 1.2)}MB` : undefined
        )}

        {renderMetricCard(
          'Active WebViews',
          `${performanceState.activeWebViews}`,
          webViewSeverity.icon,
          webViewSeverity.color,
          `Pool utilization`
        )}

        {renderMetricCard(
          'Network Activity',
          `${performanceState.networkRequests}/min`,
          'network-check',
          performanceState.networkRequests > 100 ? theme.colors.warning : theme.colors.textSecondary,
          'Requests per minute'
        )}

        {renderMetricCard(
          'Avg Load Time',
          averageLoadTime > 0 ? `${(averageLoadTime / 1000).toFixed(1)}s` : 'N/A',
          'timer',
          averageLoadTime > 5000 ? theme.colors.warning : theme.colors.textSecondary,
          performanceState.loadTimes.length > 0 ? `${performanceState.loadTimes.length} samples` : 'No data'
        )}

        {renderMetricCard(
          'Reload Success',
          `${Math.round(performanceState.autoReloadEfficiency)}%`,
          'refresh',
          performanceState.autoReloadEfficiency < 80 ? theme.colors.warning : theme.colors.success,
          'Auto-reload efficiency'
        )}

        {realTimeMetrics && renderMetricCard(
          'CPU Usage',
          `${Math.round(realTimeMetrics.cpuUsage)}%`,
          'speed',
          realTimeMetrics.cpuUsage > 80 ? theme.colors.error : 
          realTimeMetrics.cpuUsage > 60 ? theme.colors.warning : theme.colors.textSecondary,
          'Estimated usage'
        )}
      </View>

      {/* Performance Insights */}
      <View style={styles.insights}>
        <Text style={styles.insightsTitle}>Quick Insights</Text>
        <View style={styles.insightsList}>
          {performanceState.memoryUsage > 300 && (
            <View style={styles.insightItem}>
              <Icon name="info" size={16} color={theme.colors.warning} />
              <Text style={styles.insightText}>
                High memory usage detected. Consider reducing active WebViews.
              </Text>
            </View>
          )}
          
          {performanceState.activeWebViews > 15 && (
            <View style={styles.insightItem}>
              <Icon name="info" size={16} color={theme.colors.warning} />
              <Text style={styles.insightText}>
                Many WebViews active. Enable lazy loading for better performance.
              </Text>
            </View>
          )}
          
          {performanceState.autoReloadEfficiency < 80 && (
            <View style={styles.insightItem}>
              <Icon name="info" size={16} color={theme.colors.warning} />
              <Text style={styles.insightText}>
                Low reload success rate. Check network connectivity and proxy settings.
              </Text>
            </View>
          )}
          
          {performanceScore >= 85 && (
            <View style={styles.insightItem}>
              <Icon name="check" size={16} color={theme.colors.success} />
              <Text style={styles.insightText}>
                System is performing well. All metrics are within optimal ranges.
              </Text>
            </View>
          )}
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
  healthHeader: {
    marginBottom: theme.spacing.md,
  },
  healthIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  healthText: {
    flex: 1,
  },
  healthStatus: {
    ...theme.typography.h3,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  healthScore: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  metricsGrid: {
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  metricCard: {
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.sm,
    borderLeftWidth: 4,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.xs,
  },
  metricTitle: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    flex: 1,
  },
  metricValue: {
    ...theme.typography.h3,
    fontWeight: '700',
    marginBottom: theme.spacing.xs,
  },
  metricSubtitle: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontSize: 10,
  },
  insights: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing.md,
  },
  insightsTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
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