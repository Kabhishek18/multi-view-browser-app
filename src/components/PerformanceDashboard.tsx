import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme } from '../utils/constants';
import { usePerformanceManagement } from '../context/AppContext';
import PerformanceIndicator from './PerformanceIndicator';

interface PerformanceDashboardProps {
  isExpanded?: boolean;
  onToggle?: () => void;
  showOptimizationButton?: boolean;
}

const PerformanceDashboard: React.FC<PerformanceDashboardProps> = ({
  isExpanded = false,
  onToggle,
  showOptimizationButton = true,
}) => {
  const {
    performanceState,
    activeWebViews,
    forcePerformanceOptimization,
    getPerformanceManager,
  } = usePerformanceManagement();

  const [animatedHeight] = useState(new Animated.Value(isExpanded ? 1 : 0));
  const [alerts, setAlerts] = useState<any[]>([]);
  const [optimizations, setOptimizations] = useState<any[]>([]);

  // Animate expansion/collapse
  useEffect(() => {
    Animated.timing(animatedHeight, {
      toValue: isExpanded ? 1 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [isExpanded, animatedHeight]);

  // Get performance manager data
  useEffect(() => {
    const performanceManager = getPerformanceManager();
    if (performanceManager) {
      const currentAlerts = performanceManager.getAlerts();
      const currentOptimizations = performanceManager.getOptimizations();
      
      // Get recent alerts (last 5 minutes)
      const recentAlerts = currentAlerts.filter(
        (alert: any) => Date.now() - alert.timestamp < 5 * 60 * 1000
      );
      
      // Get recent optimizations (last 10 minutes)
      const recentOptimizations = currentOptimizations.filter(
        (opt: any) => Date.now() - opt.timestamp < 10 * 60 * 1000
      );

      setAlerts(recentAlerts.slice(-3)); // Show last 3 alerts
      setOptimizations(recentOptimizations.slice(-3)); // Show last 3 optimizations
    }
  }, [getPerformanceManager, performanceState]);

  // Calculate performance score
  const calculatePerformanceScore = (): number => {
    let score = 100;
    
    // Memory usage impact
    const memoryUsagePercent = (performanceState.memoryUsage / 512) * 100;
    if (memoryUsagePercent > 80) score -= 30;
    else if (memoryUsagePercent > 60) score -= 20;
    else if (memoryUsagePercent > 40) score -= 10;
    
    // Active WebViews impact
    if (performanceState.activeWebViews > 15) score -= 20;
    else if (performanceState.activeWebViews > 10) score -= 10;
    else if (performanceState.activeWebViews > 5) score -= 5;
    
    // Network requests impact
    if (performanceState.networkRequests > 100) score -= 15;
    else if (performanceState.networkRequests > 50) score -= 10;
    
    // Auto-reload efficiency impact
    if (performanceState.autoReloadEfficiency < 80) score -= 15;
    else if (performanceState.autoReloadEfficiency < 90) score -= 10;
    
    return Math.max(0, Math.min(100, score));
  };

  const performanceScore = calculatePerformanceScore();

  // Get performance score color
  const getScoreColor = (score: number) => {
    if (score >= 80) return theme.colors.success;
    if (score >= 60) return '#FFC107';
    if (score >= 40) return theme.colors.warning;
    return theme.colors.error;
  };

  // Get performance status text
  const getPerformanceStatus = (score: number) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Poor';
  };

  // Handle optimization trigger
  const handleOptimize = () => {
    forcePerformanceOptimization('Manual optimization from dashboard');
  };

  // Render metric item
  const renderMetricItem = (
    icon: string,
    label: string,
    value: string,
    severity: 'normal' | 'warning' | 'high' | 'critical' = 'normal'
  ) => {
    const colors = {
      normal: theme.colors.textSecondary,
      warning: '#FFC107',
      high: theme.colors.warning,
      critical: theme.colors.error,
    };

    return (
      <View style={styles.metricItem}>
        <Icon name={icon} size={16} color={colors[severity]} />
        <Text style={styles.metricLabel}>{label}</Text>
        <Text style={[styles.metricValue, { color: colors[severity] }]}>
          {value}
        </Text>
      </View>
    );
  };

  // Render alert item
  const renderAlertItem = (alert: any, index: number) => {
    const severityColors = {
      low: theme.colors.textSecondary,
      medium: '#FFC107',
      high: theme.colors.warning,
      critical: theme.colors.error,
    };

    return (
      <View key={index} style={styles.alertItem}>
        <Icon
          name="warning"
          size={14}
          color={severityColors[alert.severity as keyof typeof severityColors]}
        />
        <Text style={styles.alertText} numberOfLines={2}>
          {alert.message}
        </Text>
        <Text style={styles.alertTime}>
          {Math.round((Date.now() - alert.timestamp) / 60000)}m ago
        </Text>
      </View>
    );
  };

  // Render optimization item
  const renderOptimizationItem = (optimization: any, index: number) => {
    return (
      <View key={index} style={styles.optimizationItem}>
        <Icon
          name={optimization.applied ? 'check-circle' : 'info'}
          size={14}
          color={optimization.applied ? theme.colors.success : theme.colors.primary}
        />
        <Text style={styles.optimizationText} numberOfLines={2}>
          {optimization.reason}
        </Text>
        <Text style={styles.optimizationTime}>
          {Math.round((Date.now() - optimization.timestamp) / 60000)}m ago
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <TouchableOpacity
        style={styles.header}
        onPress={onToggle}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={isExpanded ? 'Collapse performance dashboard' : 'Expand performance dashboard'}
      >
        <View style={styles.headerLeft}>
          <Icon name="dashboard" size={20} color={theme.colors.primary} />
          <Text style={styles.headerTitle}>Performance</Text>
          <View style={[styles.scoreIndicator, { backgroundColor: getScoreColor(performanceScore) }]}>
            <Text style={styles.scoreText}>{Math.round(performanceScore)}</Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <Text style={[styles.statusText, { color: getScoreColor(performanceScore) }]}>
            {getPerformanceStatus(performanceScore)}
          </Text>
          <Icon
            name={isExpanded ? 'expand-less' : 'expand-more'}
            size={24}
            color={theme.colors.textSecondary}
          />
        </View>
      </TouchableOpacity>

      {/* Expandable content */}
      <Animated.View
        style={[
          styles.content,
          {
            maxHeight: animatedHeight.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 400],
            }),
            opacity: animatedHeight,
          },
        ]}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Performance Metrics */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>System Metrics</Text>
            <View style={styles.metricsGrid}>
              {renderMetricItem(
                'memory',
                'Memory',
                `${Math.round(performanceState.memoryUsage)}MB`,
                performanceState.memoryUsage > 400 ? 'critical' :
                performanceState.memoryUsage > 300 ? 'high' :
                performanceState.memoryUsage > 200 ? 'warning' : 'normal'
              )}
              {renderMetricItem(
                'view-module',
                'Active Views',
                `${performanceState.activeWebViews}`,
                performanceState.activeWebViews > 15 ? 'high' :
                performanceState.activeWebViews > 10 ? 'warning' : 'normal'
              )}
              {renderMetricItem(
                'network-check',
                'Network',
                `${performanceState.networkRequests}/min`,
                performanceState.networkRequests > 100 ? 'high' :
                performanceState.networkRequests > 50 ? 'warning' : 'normal'
              )}
              {renderMetricItem(
                'refresh',
                'Reload Success',
                `${Math.round(performanceState.autoReloadEfficiency)}%`,
                performanceState.autoReloadEfficiency < 70 ? 'high' :
                performanceState.autoReloadEfficiency < 85 ? 'warning' : 'normal'
              )}
            </View>
          </View>

          {/* Recent Alerts */}
          {alerts.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Recent Alerts</Text>
              <View style={styles.alertsList}>
                {alerts.map(renderAlertItem)}
              </View>
            </View>
          )}

          {/* Recent Optimizations */}
          {optimizations.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Recent Optimizations</Text>
              <View style={styles.optimizationsList}>
                {optimizations.map(renderOptimizationItem)}
              </View>
            </View>
          )}

          {/* Optimization Button */}
          {showOptimizationButton && (
            <TouchableOpacity
              style={styles.optimizeButton}
              onPress={handleOptimize}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Force performance optimization"
            >
              <Icon name="tune" size={20} color={theme.colors.text} />
              <Text style={styles.optimizeButtonText}>Optimize Performance</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surfaceVariant,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  headerTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
  },
  scoreIndicator: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
    minWidth: 32,
    alignItems: 'center',
  },
  scoreText: {
    color: theme.colors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  statusText: {
    ...theme.typography.bodySmall,
    fontWeight: '600',
  },
  content: {
    overflow: 'hidden',
  },
  section: {
    padding: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  sectionTitle: {
    ...theme.typography.h4,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  metricsGrid: {
    gap: theme.spacing.sm,
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  metricLabel: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
    flex: 1,
  },
  metricValue: {
    ...theme.typography.bodySmall,
    fontWeight: '600',
  },
  alertsList: {
    gap: theme.spacing.sm,
  },
  alertItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.sm,
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.sm,
  },
  alertText: {
    ...theme.typography.caption,
    color: theme.colors.text,
    flex: 1,
  },
  alertTime: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontSize: 10,
  },
  optimizationsList: {
    gap: theme.spacing.sm,
  },
  optimizationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.sm,
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.sm,
  },
  optimizationText: {
    ...theme.typography.caption,
    color: theme.colors.text,
    flex: 1,
  },
  optimizationTime: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontSize: 10,
  },
  optimizeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.primary,
    margin: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    ...theme.elevation.medium,
  },
  optimizeButtonText: {
    ...theme.typography.button,
    color: theme.colors.text,
  },
});

export default PerformanceDashboard;