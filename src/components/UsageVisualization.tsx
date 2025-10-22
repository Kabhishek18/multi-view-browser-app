import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

import { theme } from '../utils/constants';
import { HistoryEntry } from '../utils/historyTypes';

interface UsageVisualizationProps {
  history: HistoryEntry[];
  timeRange: 'week' | 'month';
  showSuccessRate?: boolean;
}

interface DayData {
  date: string;
  count: number;
  successCount: number;
  avgLoadTime: number;
  dayOfWeek: string;
}

const UsageVisualization: React.FC<UsageVisualizationProps> = ({ 
  history, 
  timeRange,
  showSuccessRate = true 
}) => {
  const chartData = useMemo(() => {
    if (history.length === 0) return [];

    const now = Date.now();
    const daysToShow = timeRange === 'week' ? 7 : 30;
    const cutoffTime = now - (daysToShow * 24 * 60 * 60 * 1000);
    
    // Filter history by time range
    const filteredHistory = history.filter(entry => entry.timestamp >= cutoffTime);
    
    // Group by day
    const dayMap = new Map<string, {
      count: number;
      successCount: number;
      totalLoadTime: number;
    }>();
    
    // Initialize all days in range
    for (let i = daysToShow - 1; i >= 0; i--) {
      const date = new Date(now - (i * 24 * 60 * 60 * 1000));
      const dateStr = date.toISOString().split('T')[0];
      dayMap.set(dateStr, { count: 0, successCount: 0, totalLoadTime: 0 });
    }
    
    // Populate with actual data
    filteredHistory.forEach(entry => {
      const date = new Date(entry.timestamp).toISOString().split('T')[0];
      const existing = dayMap.get(date);
      if (existing) {
        existing.count++;
        if (entry.sessionData.success) existing.successCount++;
        existing.totalLoadTime += entry.sessionData.loadTime;
      }
    });
    
    // Convert to array with additional info
    const data: DayData[] = Array.from(dayMap.entries()).map(([date, stats]) => {
      const dateObj = new Date(date);
      return {
        date,
        count: stats.count,
        successCount: stats.successCount,
        avgLoadTime: stats.count > 0 ? stats.totalLoadTime / stats.count : 0,
        dayOfWeek: dateObj.toLocaleDateString('en-US', { weekday: 'short' }),
      };
    });
    
    return data;
  }, [history, timeRange]);

  const maxCount = useMemo(() => {
    return Math.max(...chartData.map(day => day.count), 1);
  }, [chartData]);

  const getSuccessRateColor = (successRate: number) => {
    if (successRate >= 90) return theme.colors.success;
    if (successRate >= 70) return theme.colors.warning;
    return theme.colors.error;
  };

  const getBarColor = (day: DayData) => {
    if (day.count === 0) return theme.colors.border;
    
    if (showSuccessRate) {
      const successRate = (day.successCount / day.count) * 100;
      return getSuccessRateColor(successRate);
    }
    
    return theme.colors.primary;
  };

  const formatDate = (dateStr: string, dayOfWeek: string) => {
    if (timeRange === 'week') {
      return dayOfWeek;
    }
    
    const date = new Date(dateStr);
    return date.getDate().toString();
  };

  if (chartData.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Icon name="bar-chart" size={48} color={theme.colors.textSecondary} />
        <Text style={styles.emptyText}>No usage data available</Text>
      </View>
    );
  }

  const chartWidth = Dimensions.get('window').width - (theme.spacing.md * 4);
  const barWidth = Math.max(8, (chartWidth - (chartData.length * 2)) / chartData.length);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>
          Usage Pattern ({timeRange === 'week' ? 'Last 7 Days' : 'Last 30 Days'})
        </Text>
        {showSuccessRate && (
          <View style={styles.legendContainer}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: theme.colors.success }]} />
              <Text style={styles.legendText}>High Success</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: theme.colors.warning }]} />
              <Text style={styles.legendText}>Medium</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: theme.colors.error }]} />
              <Text style={styles.legendText}>Low</Text>
            </View>
          </View>
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.chartContainer}>
          <View style={styles.barsContainer}>
            {chartData.map((day, index) => {
              const barHeight = (day.count / maxCount) * 80;
              const successRate = day.count > 0 ? (day.successCount / day.count) * 100 : 0;
              
              return (
                <View key={day.date} style={styles.barWrapper}>
                  <View style={styles.barInfo}>
                    <Text style={styles.barCount}>
                      {day.count > 0 ? day.count : ''}
                    </Text>
                  </View>
                  <View style={[
                    styles.bar,
                    {
                      height: Math.max(barHeight, day.count > 0 ? 4 : 2),
                      width: barWidth,
                      backgroundColor: getBarColor(day),
                    }
                  ]} />
                  <View style={styles.barLabels}>
                    <Text style={styles.barLabel}>
                      {formatDate(day.date, day.dayOfWeek)}
                    </Text>
                    {showSuccessRate && day.count > 0 && (
                      <Text style={[styles.successRate, { color: getSuccessRateColor(successRate) }]}>
                        {successRate.toFixed(0)}%
                      </Text>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* Summary stats */}
      <View style={styles.summaryContainer}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Total Visits</Text>
          <Text style={styles.summaryValue}>
            {chartData.reduce((sum, day) => sum + day.count, 0)}
          </Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Daily Average</Text>
          <Text style={styles.summaryValue}>
            {(chartData.reduce((sum, day) => sum + day.count, 0) / chartData.length).toFixed(1)}
          </Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Peak Day</Text>
          <Text style={styles.summaryValue}>
            {Math.max(...chartData.map(day => day.count))}
          </Text>
        </View>
        {showSuccessRate && (
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Avg Success</Text>
            <Text style={styles.summaryValue}>
              {chartData.length > 0 ? (
                (chartData.reduce((sum, day) => {
                  return sum + (day.count > 0 ? (day.successCount / day.count) * 100 : 0);
                }, 0) / chartData.filter(day => day.count > 0).length || 0).toFixed(1)
              ) : '0'}%
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  header: {
    marginBottom: theme.spacing.md,
  },
  title: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '600',
    marginBottom: theme.spacing.sm,
  },
  legendContainer: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: theme.spacing.xs,
  },
  legendText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontSize: 10,
  },
  chartContainer: {
    paddingHorizontal: theme.spacing.sm,
  },
  barsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 120,
    gap: 2,
  },
  barWrapper: {
    alignItems: 'center',
  },
  barInfo: {
    height: 20,
    justifyContent: 'flex-end',
    marginBottom: 4,
  },
  barCount: {
    ...theme.typography.caption,
    color: theme.colors.text,
    fontSize: 9,
    fontWeight: '600',
  },
  bar: {
    borderRadius: 2,
    minHeight: 2,
  },
  barLabels: {
    marginTop: theme.spacing.xs,
    alignItems: 'center',
  },
  barLabel: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontSize: 10,
    fontWeight: '600',
  },
  successRate: {
    ...theme.typography.caption,
    fontSize: 8,
    fontWeight: '600',
    marginTop: 2,
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryLabel: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  summaryValue: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.xl,
  },
  emptyText: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.md,
  },
});

export default UsageVisualization;