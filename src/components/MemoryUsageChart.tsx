import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme } from '../utils/constants';

interface MemoryUsageChartProps {
  data: any[];
  timeRange: '1h' | '6h' | '24h' | '7d';
  onTimeRangeChange: (timeRange: '1h' | '6h' | '24h' | '7d') => void;
}

const { width: screenWidth } = Dimensions.get('window');
const chartWidth = screenWidth - (theme.spacing.md * 4); // Account for padding
const chartHeight = 200;

export const MemoryUsageChart: React.FC<MemoryUsageChartProps> = ({
  data,
  timeRange,
  onTimeRangeChange,
}) => {
  // Process data for chart
  const chartData = useMemo(() => {
    if (!data || data.length === 0) {
      return { points: [], maxValue: 100, minValue: 0, labels: [] };
    }

    // Sort data by timestamp
    const sortedData = [...data].sort((a, b) => a.timestamp - b.timestamp);
    
    // Get memory values
    const memoryValues = sortedData.map(item => item.memoryUsage || 0);
    const maxValue = Math.max(...memoryValues, 100);
    const minValue = Math.min(...memoryValues, 0);
    
    // Create chart points
    const points = memoryValues.map((value, index) => {
      const x = (index / (memoryValues.length - 1 || 1)) * chartWidth;
      const y = chartHeight - ((value - minValue) / (maxValue - minValue || 1)) * chartHeight;
      return { x, y, value };
    });

    // Create time labels
    const labels = sortedData.map((item, index) => {
      const date = new Date(item.timestamp);
      let label = '';
      
      switch (timeRange) {
        case '1h':
          label = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          break;
        case '6h':
          label = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          break;
        case '24h':
          label = date.toLocaleTimeString([], { hour: '2-digit' });
          break;
        case '7d':
          label = date.toLocaleDateString([], { month: 'short', day: 'numeric' });
          break;
      }
      
      return { x: (index / (sortedData.length - 1 || 1)) * chartWidth, label };
    });

    return { points, maxValue, minValue, labels };
  }, [data, timeRange]);

  // Create SVG path for the line
  const createPath = (points: any[]) => {
    if (points.length === 0) return '';
    
    let path = `M ${points[0].x} ${points[0].y}`;
    
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      
      // Create smooth curve using quadratic bezier
      const cpx = (prev.x + curr.x) / 2;
      path += ` Q ${cpx} ${prev.y} ${curr.x} ${curr.y}`;
    }
    
    return path;
  };

  // Get memory threshold lines
  const getThresholdY = (threshold: number) => {
    const { maxValue, minValue } = chartData;
    return chartHeight - ((threshold - minValue) / (maxValue - minValue || 1)) * chartHeight;
  };

  // Time range options
  const timeRangeOptions = [
    { key: '1h', label: '1H' },
    { key: '6h', label: '6H' },
    { key: '24h', label: '24H' },
    { key: '7d', label: '7D' },
  ] as const;

  // Get current memory status
  const getCurrentMemoryStatus = () => {
    if (chartData.points.length === 0) return { value: 0, trend: 'stable' };
    
    const currentValue = chartData.points[chartData.points.length - 1]?.value || 0;
    const previousValue = chartData.points[chartData.points.length - 2]?.value || currentValue;
    
    let trend = 'stable';
    if (currentValue > previousValue * 1.1) trend = 'increasing';
    else if (currentValue < previousValue * 0.9) trend = 'decreasing';
    
    return { value: currentValue, trend };
  };

  const memoryStatus = getCurrentMemoryStatus();

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleSection}>
          <Text style={styles.title}>Memory Usage</Text>
          <View style={styles.currentValue}>
            <Text style={styles.currentValueText}>
              {Math.round(memoryStatus.value)}MB
            </Text>
            <Icon
              name={
                memoryStatus.trend === 'increasing' ? 'trending-up' :
                memoryStatus.trend === 'decreasing' ? 'trending-down' : 'trending-flat'
              }
              size={16}
              color={
                memoryStatus.trend === 'increasing' ? theme.colors.error :
                memoryStatus.trend === 'decreasing' ? theme.colors.success : theme.colors.textSecondary
              }
            />
          </View>
        </View>
        
        {/* Time Range Selector */}
        <View style={styles.timeRangeSelector}>
          {timeRangeOptions.map((option) => (
            <TouchableOpacity
              key={option.key}
              style={[
                styles.timeRangeButton,
                timeRange === option.key && styles.timeRangeButtonActive,
              ]}
              onPress={() => onTimeRangeChange(option.key)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.timeRangeButtonText,
                  timeRange === option.key && styles.timeRangeButtonTextActive,
                ]}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Chart */}
      <View style={styles.chartContainer}>
        {chartData.points.length > 0 ? (
          <View style={styles.chart}>
            {/* Y-axis labels */}
            <View style={styles.yAxisLabels}>
              <Text style={styles.axisLabel}>{Math.round(chartData.maxValue)}MB</Text>
              <Text style={styles.axisLabel}>{Math.round((chartData.maxValue + chartData.minValue) / 2)}MB</Text>
              <Text style={styles.axisLabel}>{Math.round(chartData.minValue)}MB</Text>
            </View>
            
            {/* Chart area */}
            <View style={styles.chartArea}>
              {/* Grid lines */}
              <View style={styles.gridLines}>
                {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
                  <View
                    key={ratio}
                    style={[
                      styles.gridLine,
                      { top: ratio * chartHeight },
                    ]}
                  />
                ))}
              </View>
              
              {/* Threshold lines */}
              {chartData.maxValue > 300 && (
                <View
                  style={[
                    styles.thresholdLine,
                    styles.warningThreshold,
                    { top: getThresholdY(300) },
                  ]}
                />
              )}
              {chartData.maxValue > 500 && (
                <View
                  style={[
                    styles.thresholdLine,
                    styles.criticalThreshold,
                    { top: getThresholdY(500) },
                  ]}
                />
              )}
              
              {/* Memory usage line (simulated with View components) */}
              <View style={styles.lineContainer}>
                {chartData.points.map((point, index) => (
                  <View
                    key={index}
                    style={[
                      styles.dataPoint,
                      {
                        left: point.x - 2,
                        top: point.y - 2,
                      },
                    ]}
                  />
                ))}
                
                {/* Connect points with lines */}
                {chartData.points.map((point, index) => {
                  if (index === 0) return null;
                  const prevPoint = chartData.points[index - 1];
                  const distance = Math.sqrt(
                    Math.pow(point.x - prevPoint.x, 2) + Math.pow(point.y - prevPoint.y, 2)
                  );
                  const angle = Math.atan2(point.y - prevPoint.y, point.x - prevPoint.x) * 180 / Math.PI;
                  
                  return (
                    <View
                      key={`line-${index}`}
                      style={[
                        styles.connectionLine,
                        {
                          left: prevPoint.x,
                          top: prevPoint.y,
                          width: distance,
                          transform: [{ rotate: `${angle}deg` }],
                        },
                      ]}
                    />
                  );
                })}
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.noDataContainer}>
            <Icon name="show-chart" size={48} color={theme.colors.textSecondary} />
            <Text style={styles.noDataText}>No memory usage data available</Text>
            <Text style={styles.noDataSubtext}>
              Data will appear here once performance monitoring begins
            </Text>
          </View>
        )}
      </View>

      {/* Legend */}
      {chartData.points.length > 0 && (
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: theme.colors.primary }]} />
            <Text style={styles.legendText}>Memory Usage</Text>
          </View>
          {chartData.maxValue > 300 && (
            <View style={styles.legendItem}>
              <View style={[styles.legendColor, { backgroundColor: theme.colors.warning }]} />
              <Text style={styles.legendText}>Warning (300MB)</Text>
            </View>
          )}
          {chartData.maxValue > 500 && (
            <View style={styles.legendItem}>
              <View style={[styles.legendColor, { backgroundColor: theme.colors.error }]} />
              <Text style={styles.legendText}>Critical (500MB)</Text>
            </View>
          )}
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.md,
  },
  titleSection: {
    flex: 1,
  },
  title: {
    ...theme.typography.h3,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  currentValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  currentValueText: {
    ...theme.typography.h3,
    color: theme.colors.primary,
    fontWeight: '700',
  },
  timeRangeSelector: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.sm,
    padding: 2,
  },
  timeRangeButton: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.xs,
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
  chartContainer: {
    height: chartHeight + 40,
    marginBottom: theme.spacing.md,
  },
  chart: {
    flexDirection: 'row',
    height: chartHeight,
  },
  yAxisLabels: {
    width: 50,
    justifyContent: 'space-between',
    paddingRight: theme.spacing.sm,
  },
  axisLabel: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontSize: 10,
    textAlign: 'right',
  },
  chartArea: {
    flex: 1,
    position: 'relative',
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.sm,
  },
  gridLines: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: theme.colors.border,
    opacity: 0.3,
  },
  thresholdLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
    opacity: 0.7,
  },
  warningThreshold: {
    backgroundColor: theme.colors.warning,
  },
  criticalThreshold: {
    backgroundColor: theme.colors.error,
  },
  lineContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  dataPoint: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.primary,
  },
  connectionLine: {
    position: 'absolute',
    height: 2,
    backgroundColor: theme.colors.primary,
    transformOrigin: '0 50%',
  },
  noDataContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: theme.spacing.xl,
  },
  noDataText: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.md,
    textAlign: 'center',
  },
  noDataSubtext: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
    textAlign: 'center',
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 2,
  },
  legendText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
});