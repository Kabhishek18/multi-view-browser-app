import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';

import { theme } from '../utils/constants';
import { usePerformanceManagement } from '../context/AppContext';
import { useToast } from '../context/ToastContext';

// Import components
import { PerformanceOverview } from '../components/PerformanceOverview';
import { MemoryUsageChart } from '../components/MemoryUsageChart';
import { WebViewStatsSection } from '../components/WebViewStatsSection';
import { PerformanceRecommendations } from '../components/PerformanceRecommendations';
import { OptimizationControls } from '../components/OptimizationControls';

import { PerformanceTabStackParamList } from '../navigation/PerformanceTabStack';

type NavigationProp = StackNavigationProp<PerformanceTabStackParamList, 'PerformanceDashboard'>;

export const PerformanceDashboardScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const { showSuccess, showError, showWarning, showInfo } = useToast();
  
  const {
    performanceState,
    getRealTimeMetrics,
    getPerformanceRecommendations,
    applyPerformanceRecommendation,
    forcePerformanceOptimization,
    getMetricsHistory,
    addPerformanceAlertCallback,
    addPerformanceRecommendationCallback,
  } = usePerformanceManagement();

  const [refreshing, setRefreshing] = useState(false);
  const [timeRange, setTimeRange] = useState<'1h' | '6h' | '24h' | '7d'>('1h');
  const [realTimeMetrics, setRealTimeMetrics] = useState<any>(null);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [metricsHistory, setMetricsHistory] = useState<any[]>([]);
  const [autoApplyEnabled, setAutoApplyEnabled] = useState(false);

  // Load initial data
  const loadData = useCallback(async () => {
    try {
      const metrics = getRealTimeMetrics();
      const recs = getPerformanceRecommendations();
      const history = getMetricsHistory(timeRange);
      
      setRealTimeMetrics(metrics);
      setRecommendations(recs);
      setMetricsHistory(history);
    } catch (error) {
      console.error('Error loading performance data:', error);
      showError('Failed to load performance data');
    }
  }, [getRealTimeMetrics, getPerformanceRecommendations, getMetricsHistory, timeRange, showError]);

  // Refresh data
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  // Handle time range change
  const handleTimeRangeChange = useCallback((newTimeRange: '1h' | '6h' | '24h' | '7d') => {
    setTimeRange(newTimeRange);
  }, []);

  // Handle recommendation application
  const handleApplyRecommendation = useCallback(async (recommendationId: string) => {
    try {
      const success = applyPerformanceRecommendation(recommendationId);
      if (success) {
        showSuccess('Recommendation applied successfully');
        await loadData(); // Refresh data
      } else {
        showWarning('Unable to apply recommendation automatically');
      }
    } catch (error) {
      console.error('Error applying recommendation:', error);
      showError('Failed to apply recommendation');
    }
  }, [applyPerformanceRecommendation, showSuccess, showWarning, showError, loadData]);

  // Handle manual optimization
  const handleOptimize = useCallback(() => {
    Alert.alert(
      'Optimize Performance',
      'This will force performance optimization which may temporarily affect app performance. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Optimize',
          style: 'default',
          onPress: () => {
            try {
              forcePerformanceOptimization('Manual optimization from dashboard');
              showSuccess('Performance optimization triggered');
            } catch (error) {
              console.error('Error triggering optimization:', error);
              showError('Failed to trigger optimization');
            }
          },
        },
      ]
    );
  }, [forcePerformanceOptimization, showSuccess, showError]);

  // Handle apply all recommendations
  const handleApplyAllRecommendations = useCallback(async () => {
    try {
      const applicableRecs = recommendations.filter(r => !r.applied && r.autoApplicable !== false);
      let successCount = 0;
      
      for (const rec of applicableRecs) {
        const success = applyPerformanceRecommendation(rec.id);
        if (success) successCount++;
      }
      
      if (successCount > 0) {
        showSuccess(`Applied ${successCount} recommendations successfully`);
        await loadData(); // Refresh data
      } else {
        showWarning('No recommendations could be applied automatically');
      }
    } catch (error) {
      console.error('Error applying all recommendations:', error);
      showError('Failed to apply all recommendations');
    }
  }, [recommendations, applyPerformanceRecommendation, showSuccess, showWarning, showError, loadData]);

  // Handle dismiss recommendation
  const handleDismissRecommendation = useCallback(async (recommendationId: string) => {
    try {
      // Remove from local state
      setRecommendations(prev => prev.filter(r => r.id !== recommendationId));
      showInfo('Recommendation dismissed');
    } catch (error) {
      console.error('Error dismissing recommendation:', error);
      showError('Failed to dismiss recommendation');
    }
  }, [showInfo, showError]);

  // Handle toggle auto-apply
  const handleToggleAutoApply = useCallback((enabled: boolean) => {
    setAutoApplyEnabled(enabled);
    if (enabled) {
      showInfo('Auto-apply enabled for safe recommendations');
    } else {
      showInfo('Auto-apply disabled');
    }
  }, [showInfo]);

  // Navigate to settings
  const handleNavigateToSettings = useCallback(() => {
    navigation.navigate('PerformanceSettings');
  }, [navigation]);

  // Set up real-time updates
  useEffect(() => {
    loadData();

    // Set up alert callback
    const removeAlertCallback = addPerformanceAlertCallback((alert) => {
      if (alert.severity === 'critical') {
        showError(`Critical: ${alert.message}`);
      } else if (alert.severity === 'high') {
        showWarning(`Warning: ${alert.message}`);
      }
    });

    // Set up recommendation callback
    const removeRecommendationCallback = addPerformanceRecommendationCallback((recommendation) => {
      setRecommendations(prev => [recommendation, ...prev.slice(0, 9)]); // Keep last 10
    });

    // Set up periodic refresh
    const interval = setInterval(() => {
      loadData();
    }, 5000); // Refresh every 5 seconds

    return () => {
      clearInterval(interval);
      removeAlertCallback();
      removeRecommendationCallback();
    };
  }, [loadData, addPerformanceAlertCallback, addPerformanceRecommendationCallback, showError, showWarning]);

  // Update metrics history when time range changes
  useEffect(() => {
    const history = getMetricsHistory(timeRange);
    setMetricsHistory(history);
  }, [timeRange, getMetricsHistory]);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header Actions */}
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.settingsButton}
            onPress={handleNavigateToSettings}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Open performance settings"
          >
            <Icon name="settings" size={20} color={theme.colors.textSecondary} />
            <Text style={styles.settingsButtonText}>Settings</Text>
          </TouchableOpacity>
        </View>

        {/* Performance Overview */}
        <View style={styles.section}>
          <PerformanceOverview
            performanceState={performanceState}
            realTimeMetrics={realTimeMetrics}
          />
        </View>

        {/* Memory Usage Chart */}
        <View style={styles.section}>
          <MemoryUsageChart
            data={metricsHistory}
            timeRange={timeRange}
            onTimeRangeChange={handleTimeRangeChange}
          />
        </View>

        {/* WebView Stats */}
        <View style={styles.section}>
          <WebViewStatsSection
            performanceState={performanceState}
            realTimeMetrics={realTimeMetrics}
          />
        </View>

        {/* Performance Recommendations */}
        {recommendations.length > 0 && (
          <View style={styles.section}>
            <PerformanceRecommendations
              recommendations={recommendations}
              onApplyRecommendation={handleApplyRecommendation}
              onApplyAllRecommendations={handleApplyAllRecommendations}
              onDismissRecommendation={handleDismissRecommendation}
              autoApplyEnabled={autoApplyEnabled}
              onToggleAutoApply={handleToggleAutoApply}
            />
          </View>
        )}

        {/* Optimization Controls */}
        <View style={styles.section}>
          <OptimizationControls
            onOptimize={handleOptimize}
            performanceState={performanceState}
          />
        </View>

        {/* Bottom spacing */}
        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollView: {
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  settingsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: theme.colors.surfaceVariant,
  },
  settingsButtonText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  section: {
    marginHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  bottomSpacing: {
    height: theme.spacing.xl,
  },
});