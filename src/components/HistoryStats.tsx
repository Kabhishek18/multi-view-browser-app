import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

import { theme } from '../utils/constants';
import { HistoryEntry } from '../utils/historyTypes';

interface HistoryStatsProps {
  history: HistoryEntry[];
}

interface UsageByDayData {
  date: string;
  count: number;
  successCount: number;
  avgLoadTime: number;
}

interface MostVisitedUrl {
  url: string;
  count: number;
  lastVisited: number;
  successRate: number;
  avgLoadTime: number;
}

const HistoryStats: React.FC<HistoryStatsProps> = ({ history }) => {
  const [selectedTimeRange, setSelectedTimeRange] = useState<'week' | 'month' | 'all'>('week');
  const [showDetailedStats, setShowDetailedStats] = useState(false);

  // Calculate comprehensive statistics
  const stats = useMemo(() => {
    if (history.length === 0) {
      return {
        totalEntries: 0,
        successRate: 0,
        averageLoadTime: 0,
        totalDuration: 0,
        mostVisitedUrls: [],
        todayCount: 0,
        weekCount: 0,
        monthCount: 0,
        usageByDay: [],
        performanceMetrics: {
          fastLoads: 0,
          slowLoads: 0,
          failedLoads: 0,
          avgErrorCount: 0,
        },
        trends: {
          dailyAverage: 0,
          weeklyGrowth: 0,
          peakDay: null,
        },
      };
    }

    const now = Date.now();
    const oneDayAgo = now - (24 * 60 * 60 * 1000);
    const oneWeekAgo = now - (7 * 24 * 60 * 60 * 1000);
    const oneMonthAgo = now - (30 * 24 * 60 * 60 * 1000);

    // Filter by selected time range
    let filteredHistory = history;
    switch (selectedTimeRange) {
      case 'week':
        filteredHistory = history.filter(entry => entry.timestamp >= oneWeekAgo);
        break;
      case 'month':
        filteredHistory = history.filter(entry => entry.timestamp >= oneMonthAgo);
        break;
      default:
        filteredHistory = history;
    }

    // Basic stats
    const totalEntries = filteredHistory.length;
    const successfulEntries = filteredHistory.filter(entry => entry.sessionData.success);
    const successRate = totalEntries > 0 ? (successfulEntries.length / totalEntries) * 100 : 0;
    
    // Load time stats
    const totalLoadTime = filteredHistory.reduce((sum, entry) => sum + entry.sessionData.loadTime, 0);
    const averageLoadTime = totalEntries > 0 ? totalLoadTime / totalEntries : 0;
    
    // Duration stats
    const totalDuration = filteredHistory.reduce((sum, entry) => sum + entry.sessionData.duration, 0);
    
    // Time-based counts
    const todayCount = history.filter(entry => entry.timestamp >= oneDayAgo).length;
    const weekCount = history.filter(entry => entry.timestamp >= oneWeekAgo).length;
    const monthCount = history.filter(entry => entry.timestamp >= oneMonthAgo).length;
    
    // Most visited URLs with detailed metrics
    const urlMetrics = new Map<string, {
      count: number;
      successCount: number;
      totalLoadTime: number;
      lastVisited: number;
    }>();
    
    filteredHistory.forEach(entry => {
      const existing = urlMetrics.get(entry.url);
      if (existing) {
        existing.count++;
        if (entry.sessionData.success) existing.successCount++;
        existing.totalLoadTime += entry.sessionData.loadTime;
        existing.lastVisited = Math.max(existing.lastVisited, entry.timestamp);
      } else {
        urlMetrics.set(entry.url, {
          count: 1,
          successCount: entry.sessionData.success ? 1 : 0,
          totalLoadTime: entry.sessionData.loadTime,
          lastVisited: entry.timestamp,
        });
      }
    });
    
    const mostVisitedUrls: MostVisitedUrl[] = Array.from(urlMetrics.entries())
      .map(([url, metrics]) => ({
        url,
        count: metrics.count,
        lastVisited: metrics.lastVisited,
        successRate: (metrics.successCount / metrics.count) * 100,
        avgLoadTime: metrics.totalLoadTime / metrics.count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Usage by day analysis
    const usageByDayMap = new Map<string, {
      count: number;
      successCount: number;
      totalLoadTime: number;
    }>();
    
    filteredHistory.forEach(entry => {
      const date = new Date(entry.timestamp).toISOString().split('T')[0];
      const existing = usageByDayMap.get(date);
      if (existing) {
        existing.count++;
        if (entry.sessionData.success) existing.successCount++;
        existing.totalLoadTime += entry.sessionData.loadTime;
      } else {
        usageByDayMap.set(date, {
          count: 1,
          successCount: entry.sessionData.success ? 1 : 0,
          totalLoadTime: entry.sessionData.loadTime,
        });
      }
    });
    
    const usageByDay: UsageByDayData[] = Array.from(usageByDayMap.entries())
      .map(([date, data]) => ({
        date,
        count: data.count,
        successCount: data.successCount,
        avgLoadTime: data.totalLoadTime / data.count,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Performance metrics
    const fastLoads = filteredHistory.filter(entry => entry.sessionData.loadTime < 2000).length;
    const slowLoads = filteredHistory.filter(entry => entry.sessionData.loadTime >= 5000).length;
    const failedLoads = filteredHistory.filter(entry => !entry.sessionData.success).length;
    const avgErrorCount = totalEntries > 0 ? 
      filteredHistory.reduce((sum, entry) => sum + entry.sessionData.errorCount, 0) / totalEntries : 0;

    // Trend analysis
    const dailyAverage = usageByDay.length > 0 ? 
      usageByDay.reduce((sum, day) => sum + day.count, 0) / usageByDay.length : 0;
    
    const peakDay = usageByDay.length > 0 ? 
      usageByDay.reduce((peak, day) => day.count > peak.count ? day : peak) : null;
    
    // Weekly growth calculation (comparing first half vs second half of period)
    let weeklyGrowth = 0;
    if (usageByDay.length >= 7) {
      const midPoint = Math.floor(usageByDay.length / 2);
      const firstHalf = usageByDay.slice(0, midPoint);
      const secondHalf = usageByDay.slice(midPoint);
      
      const firstHalfAvg = firstHalf.reduce((sum, day) => sum + day.count, 0) / firstHalf.length;
      const secondHalfAvg = secondHalf.reduce((sum, day) => sum + day.count, 0) / secondHalf.length;
      
      weeklyGrowth = firstHalfAvg > 0 ? ((secondHalfAvg - firstHalfAvg) / firstHalfAvg) * 100 : 0;
    }

    return {
      totalEntries,
      successRate,
      averageLoadTime,
      totalDuration,
      mostVisitedUrls,
      todayCount,
      weekCount,
      monthCount,
      usageByDay,
      performanceMetrics: {
        fastLoads,
        slowLoads,
        failedLoads,
        avgErrorCount,
      },
      trends: {
        dailyAverage,
        weeklyGrowth,
        peakDay,
      },
    };
  }, [history, selectedTimeRange]);

  // Format duration
  const formatDuration = (duration: number) => {
    const totalSeconds = Math.floor(duration / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    if (minutes > 0) {
      return `${minutes}m ${seconds}s`;
    }
    return `${seconds}s`;
  };

  // Format URL for display
  const formatUrl = (url: string) => {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname;
    } catch {
      return url;
    }
  };

  // Get success rate color
  const getSuccessRateColor = (rate: number) => {
    if (rate >= 90) return theme.colors.success;
    if (rate >= 70) return theme.colors.warning;
    return theme.colors.error;
  };

  // Get performance indicator color
  const getPerformanceColor = (loadTime: number) => {
    if (loadTime < 2000) return theme.colors.success;
    if (loadTime < 5000) return theme.colors.warning;
    return theme.colors.error;
  };

  // Format percentage with sign
  const formatPercentage = (value: number) => {
    const sign = value >= 0 ? '+' : '';
    return `${sign}${value.toFixed(1)}%`;
  };

  // Render usage trend chart (simple bar chart)
  const renderUsageTrendChart = () => {
    if (stats.usageByDay.length === 0) return null;

    const maxCount = Math.max(...stats.usageByDay.map(day => day.count));
    const chartWidth = Dimensions.get('window').width - (theme.spacing.md * 4);
    const barWidth = Math.max(8, (chartWidth - (stats.usageByDay.length * 2)) / stats.usageByDay.length);

    return (
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>Usage Trend</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.chartBars}>
            {stats.usageByDay.map((day, index) => {
              const barHeight = maxCount > 0 ? (day.count / maxCount) * 60 : 0;
              const successRate = day.count > 0 ? (day.successCount / day.count) * 100 : 0;
              
              return (
                <View key={day.date} style={styles.barContainer}>
                  <View style={[styles.bar, { 
                    height: barHeight, 
                    width: barWidth,
                    backgroundColor: getSuccessRateColor(successRate),
                  }]} />
                  <Text style={styles.barLabel}>
                    {new Date(day.date).getDate()}
                  </Text>
                  <Text style={styles.barCount}>{day.count}</Text>
                </View>
              );
            })}
          </View>
        </ScrollView>
        <View style={styles.chartLegend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: theme.colors.success }]} />
            <Text style={styles.legendText}>High Success</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: theme.colors.warning }]} />
            <Text style={styles.legendText}>Medium Success</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: theme.colors.error }]} />
            <Text style={styles.legendText}>Low Success</Text>
          </View>
        </View>
      </View>
    );
  };

  // Render most visited URLs section
  const renderMostVisitedUrls = () => {
    if (stats.mostVisitedUrls.length === 0) return null;

    return (
      <View style={styles.mostVisitedContainer}>
        <Text style={styles.sectionTitle}>Most Visited URLs</Text>
        {stats.mostVisitedUrls.map((urlData, index) => (
          <View key={urlData.url} style={styles.urlItem}>
            <View style={styles.urlRank}>
              <Text style={styles.rankNumber}>{index + 1}</Text>
            </View>
            <View style={styles.urlInfo}>
              <Text style={styles.urlText} numberOfLines={1}>
                {formatUrl(urlData.url)}
              </Text>
              <View style={styles.urlMetrics}>
                <Text style={styles.urlMetricText}>
                  {urlData.count} visits
                </Text>
                <Text style={[styles.urlMetricText, { color: getSuccessRateColor(urlData.successRate) }]}>
                  {urlData.successRate.toFixed(1)}% success
                </Text>
                <Text style={[styles.urlMetricText, { color: getPerformanceColor(urlData.avgLoadTime) }]}>
                  {Math.round(urlData.avgLoadTime)}ms avg
                </Text>
              </View>
            </View>
          </View>
        ))}
      </View>
    );
  };

  // Render performance indicators
  const renderPerformanceIndicators = () => {
    const { performanceMetrics } = stats;
    const total = stats.totalEntries;
    
    if (total === 0) return null;

    return (
      <View style={styles.performanceContainer}>
        <Text style={styles.sectionTitle}>Performance Breakdown</Text>
        <View style={styles.performanceGrid}>
          <View style={styles.performanceItem}>
            <Icon name="flash-on" size={20} color={theme.colors.success} />
            <Text style={styles.performanceLabel}>Fast Loads</Text>
            <Text style={styles.performanceValue}>
              {performanceMetrics.fastLoads} ({((performanceMetrics.fastLoads / total) * 100).toFixed(1)}%)
            </Text>
            <Text style={styles.performanceSubtext}>{'<2s'}</Text>
          </View>
          
          <View style={styles.performanceItem}>
            <Icon name="schedule" size={20} color={theme.colors.warning} />
            <Text style={styles.performanceLabel}>Slow Loads</Text>
            <Text style={styles.performanceValue}>
              {performanceMetrics.slowLoads} ({((performanceMetrics.slowLoads / total) * 100).toFixed(1)}%)
            </Text>
            <Text style={styles.performanceSubtext}>{'≥5s'}</Text>
          </View>
          
          <View style={styles.performanceItem}>
            <Icon name="error" size={20} color={theme.colors.error} />
            <Text style={styles.performanceLabel}>Failed</Text>
            <Text style={styles.performanceValue}>
              {performanceMetrics.failedLoads} ({((performanceMetrics.failedLoads / total) * 100).toFixed(1)}%)
            </Text>
            <Text style={styles.performanceSubtext}>Errors</Text>
          </View>
          
          <View style={styles.performanceItem}>
            <Icon name="warning" size={20} color={theme.colors.textSecondary} />
            <Text style={styles.performanceLabel}>Avg Errors</Text>
            <Text style={styles.performanceValue}>
              {performanceMetrics.avgErrorCount.toFixed(1)}
            </Text>
            <Text style={styles.performanceSubtext}>Per load</Text>
          </View>
        </View>
      </View>
    );
  };

  // Render trend insights
  const renderTrendInsights = () => {
    const { trends } = stats;
    
    if (stats.totalEntries === 0) return null;

    return (
      <View style={styles.trendsContainer}>
        <Text style={styles.sectionTitle}>Insights & Trends</Text>
        <View style={styles.trendsGrid}>
          <View style={styles.trendItem}>
            <Icon name="trending-up" size={20} color={theme.colors.primary} />
            <Text style={styles.trendLabel}>Daily Average</Text>
            <Text style={styles.trendValue}>
              {trends.dailyAverage.toFixed(1)} visits
            </Text>
          </View>
          
          {trends.weeklyGrowth !== 0 && (
            <View style={styles.trendItem}>
              <Icon 
                name={trends.weeklyGrowth >= 0 ? "trending-up" : "trending-down"} 
                size={20} 
                color={trends.weeklyGrowth >= 0 ? theme.colors.success : theme.colors.error} 
              />
              <Text style={styles.trendLabel}>Growth</Text>
              <Text style={[
                styles.trendValue,
                { color: trends.weeklyGrowth >= 0 ? theme.colors.success : theme.colors.error }
              ]}>
                {formatPercentage(trends.weeklyGrowth)}
              </Text>
            </View>
          )}
          
          {trends.peakDay && (
            <View style={styles.trendItem}>
              <Icon name="star" size={20} color={theme.colors.warning} />
              <Text style={styles.trendLabel}>Peak Day</Text>
              <Text style={styles.trendValue}>
                {new Date(trends.peakDay.date).toLocaleDateString('en-US', { 
                  month: 'short', 
                  day: 'numeric' 
                })}
              </Text>
              <Text style={styles.trendSubtext}>
                {trends.peakDay.count} visits
              </Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  if (history.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      {/* Header with time range selector */}
      <View style={styles.header}>
        <Text style={styles.title}>Statistics</Text>
        <View style={styles.timeRangeSelector}>
          {(['week', 'month', 'all'] as const).map((range) => (
            <TouchableOpacity
              key={range}
              style={[
                styles.timeRangeButton,
                selectedTimeRange === range && styles.timeRangeButtonActive
              ]}
              onPress={() => setSelectedTimeRange(range)}
            >
              <Text style={[
                styles.timeRangeButtonText,
                selectedTimeRange === range && styles.timeRangeButtonTextActive
              ]}>
                {range === 'all' ? 'All' : range === 'week' ? '7d' : '30d'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      
      {/* Main statistics cards */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.statsContainer}
      >
        {/* Total Entries */}
        <View style={styles.statCard}>
          <View style={styles.statHeader}>
            <Icon name="history" size={20} color={theme.colors.primary} />
            <Text style={styles.statLabel}>Total Entries</Text>
          </View>
          <Text style={styles.statValue}>{stats.totalEntries}</Text>
        </View>

        {/* Success Rate */}
        <View style={styles.statCard}>
          <View style={styles.statHeader}>
            <Icon name="check-circle" size={20} color={getSuccessRateColor(stats.successRate)} />
            <Text style={styles.statLabel}>Success Rate</Text>
          </View>
          <Text style={[styles.statValue, { color: getSuccessRateColor(stats.successRate) }]}>
            {stats.successRate.toFixed(1)}%
          </Text>
        </View>

        {/* Average Load Time */}
        <View style={styles.statCard}>
          <View style={styles.statHeader}>
            <Icon name="speed" size={20} color={getPerformanceColor(stats.averageLoadTime)} />
            <Text style={styles.statLabel}>Avg Load Time</Text>
          </View>
          <Text style={[styles.statValue, { color: getPerformanceColor(stats.averageLoadTime) }]}>
            {Math.round(stats.averageLoadTime)}ms
          </Text>
        </View>

        {/* Total Duration */}
        <View style={styles.statCard}>
          <View style={styles.statHeader}>
            <Icon name="timer" size={20} color={theme.colors.warning} />
            <Text style={styles.statLabel}>Total Time</Text>
          </View>
          <Text style={styles.statValue}>{formatDuration(stats.totalDuration)}</Text>
        </View>

        {/* Today's Count */}
        <View style={styles.statCard}>
          <View style={styles.statHeader}>
            <Icon name="today" size={20} color={theme.colors.primary} />
            <Text style={styles.statLabel}>Today</Text>
          </View>
          <Text style={styles.statValue}>{stats.todayCount}</Text>
        </View>

        {/* This Week's Count */}
        <View style={styles.statCard}>
          <View style={styles.statHeader}>
            <Icon name="date-range" size={20} color={theme.colors.secondary} />
            <Text style={styles.statLabel}>This Week</Text>
          </View>
          <Text style={styles.statValue}>{stats.weekCount}</Text>
        </View>

        {/* This Month's Count */}
        <View style={styles.statCard}>
          <View style={styles.statHeader}>
            <Icon name="calendar-today" size={20} color={theme.colors.secondary} />
            <Text style={styles.statLabel}>This Month</Text>
          </View>
          <Text style={styles.statValue}>{stats.monthCount}</Text>
        </View>
      </ScrollView>

      {/* Usage trend chart */}
      {renderUsageTrendChart()}

      {/* Performance indicators */}
      {renderPerformanceIndicators()}

      {/* Most visited URLs */}
      {renderMostVisitedUrls()}

      {/* Trend insights */}
      {renderTrendInsights()}

      {/* Toggle for detailed stats */}
      <TouchableOpacity
        style={styles.toggleButton}
        onPress={() => setShowDetailedStats(!showDetailedStats)}
      >
        <Text style={styles.toggleButtonText}>
          {showDetailedStats ? 'Show Less' : 'Show More Details'}
        </Text>
        <Icon 
          name={showDetailedStats ? "expand-less" : "expand-more"} 
          size={20} 
          color={theme.colors.primary} 
        />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.surface,
    marginHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.md,
    borderRadius: theme.borderRadius.sm,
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
  timeRangeSelector: {
    flexDirection: 'row',
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.sm,
    padding: 2,
  },
  timeRangeButton: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm - 2,
  },
  timeRangeButtonActive: {
    backgroundColor: theme.colors.primary,
  },
  timeRangeButtonText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontWeight: '600',
  },
  timeRangeButtonTextActive: {
    color: theme.colors.text,
  },
  statsContainer: {
    paddingRight: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  statCard: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    minWidth: 120,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  statLabel: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginLeft: theme.spacing.xs,
    flex: 1,
  },
  statValue: {
    ...theme.typography.h3,
    color: theme.colors.text,
    fontWeight: 'bold',
  },
  
  // Chart styles
  chartContainer: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    marginTop: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  chartTitle: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '600',
    marginBottom: theme.spacing.md,
  },
  chartBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 80,
    paddingHorizontal: theme.spacing.sm,
  },
  barContainer: {
    alignItems: 'center',
    marginHorizontal: 1,
  },
  bar: {
    borderRadius: 2,
    minHeight: 4,
  },
  barLabel: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
    fontSize: 10,
  },
  barCount: {
    ...theme.typography.caption,
    color: theme.colors.text,
    fontSize: 9,
    fontWeight: '600',
  },
  chartLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: theme.spacing.md,
    gap: theme.spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendColor: {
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

  // Most visited URLs styles
  mostVisitedContainer: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    marginTop: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  sectionTitle: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '600',
    marginBottom: theme.spacing.md,
  },
  urlItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  urlRank: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.sm,
  },
  rankNumber: {
    ...theme.typography.caption,
    color: theme.colors.text,
    fontWeight: 'bold',
    fontSize: 10,
  },
  urlInfo: {
    flex: 1,
  },
  urlText: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '600',
    marginBottom: theme.spacing.xs,
  },
  urlMetrics: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  urlMetricText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontSize: 10,
  },

  // Performance indicators styles
  performanceContainer: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    marginTop: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  performanceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  performanceItem: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  performanceLabel: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
    textAlign: 'center',
  },
  performanceValue: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '600',
    marginTop: theme.spacing.xs,
    textAlign: 'center',
  },
  performanceSubtext: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontSize: 9,
    marginTop: 2,
  },

  // Trends styles
  trendsContainer: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    marginTop: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  trendsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  trendItem: {
    flex: 1,
    minWidth: '30%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  trendLabel: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
    textAlign: 'center',
  },
  trendValue: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '600',
    marginTop: theme.spacing.xs,
    textAlign: 'center',
  },
  trendSubtext: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontSize: 9,
    marginTop: 2,
  },

  // Toggle button styles
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.sm,
    marginTop: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  toggleButtonText: {
    ...theme.typography.body,
    color: theme.colors.primary,
    marginRight: theme.spacing.xs,
  },
});

export default HistoryStats;