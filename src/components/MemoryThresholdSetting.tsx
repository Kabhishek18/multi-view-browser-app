import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Slider from '@react-native-community/slider';
import { theme } from '../utils/constants';
import { usePerformanceManagement } from '../context/AppContext';
import { useToast } from '../context/ToastContext';

const MemoryThresholdSetting: React.FC = () => {
  const { performanceSettings, performanceState, updatePerformanceSettings } = usePerformanceManagement();
  const { showSuccess } = useToast();
  
  // Convert MB threshold to percentage for display (assuming 1GB = 1024MB as 100%)
  const thresholdPercentage = Math.round((performanceSettings.memoryThreshold / 1024) * 100);
  const [memoryThreshold, setMemoryThreshold] = useState(thresholdPercentage);

  // Update local state when performance settings change
  useEffect(() => {
    const newThresholdPercentage = Math.round((performanceSettings.memoryThreshold / 1024) * 100);
    setMemoryThreshold(newThresholdPercentage);
  }, [performanceSettings.memoryThreshold]);

  const handleThresholdChange = (value: number) => {
    const roundedValue = Math.round(value);
    setMemoryThreshold(roundedValue);
    
    // Convert percentage back to MB (assuming 1GB = 1024MB as 100%)
    const thresholdInMB = Math.round((roundedValue / 100) * 1024);
    updatePerformanceSettings({ memoryThreshold: thresholdInMB });
    
    showSuccess(`Memory threshold set to ${roundedValue}%`, 1500);
  };

  const getThresholdColor = (threshold: number) => {
    if (threshold >= 90) return theme.colors.error;
    if (threshold >= 75) return theme.colors.warning;
    return theme.colors.success;
  };

  const getThresholdDescription = (threshold: number) => {
    if (threshold >= 90) return 'High threshold - May cause performance issues';
    if (threshold >= 75) return 'Medium threshold - Balanced performance';
    return 'Low threshold - Conservative memory usage';
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Memory Warning Threshold</Text>
        <Text style={styles.subtitle}>
          Set when to show memory usage warnings
        </Text>
      </View>
      
      <View style={styles.sliderContainer}>
        <View style={styles.valueContainer}>
          <Text style={[styles.valueText, { color: getThresholdColor(memoryThreshold) }]}>
            {memoryThreshold}%
          </Text>
        </View>
        
        <Slider
          style={styles.slider}
          minimumValue={50}
          maximumValue={95}
          value={memoryThreshold}
          onValueChange={handleThresholdChange}
          minimumTrackTintColor={getThresholdColor(memoryThreshold)}
          maximumTrackTintColor={theme.colors.border}
          thumbTintColor={getThresholdColor(memoryThreshold)}
          step={5}
        />
        
        <View style={styles.rangeLabels}>
          <Text style={styles.rangeLabel}>50%</Text>
          <Text style={styles.rangeLabel}>95%</Text>
        </View>
      </View>
      
      <View style={styles.infoContainer}>
        <Text style={[styles.description, { color: getThresholdColor(memoryThreshold) }]}>
          {getThresholdDescription(memoryThreshold)}
        </Text>
        
        <View style={styles.currentUsage}>
          <Text style={styles.currentUsageLabel}>Current Usage:</Text>
          <Text style={[
            styles.currentUsageValue,
            performanceState.memoryUsage > memoryThreshold && styles.currentUsageHigh
          ]}>
            {performanceState.memoryUsage.toFixed(1)}%
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: theme.spacing.sm,
  },
  header: {
    marginBottom: theme.spacing.md,
  },
  title: {
    ...theme.typography.h3,
    color: theme.colors.text,
    fontWeight: '600',
  },
  subtitle: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  sliderContainer: {
    marginVertical: theme.spacing.md,
  },
  valueContainer: {
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  valueText: {
    ...theme.typography.h2,
    fontWeight: 'bold',
  },
  slider: {
    width: '100%',
    height: 40,
  },
  thumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  track: {
    height: 4,
    borderRadius: 2,
  },
  rangeLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: theme.spacing.xs,
  },
  rangeLabel: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
  },
  infoContainer: {
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    marginTop: theme.spacing.md,
  },
  description: {
    ...theme.typography.body,
    fontWeight: '500',
    marginBottom: theme.spacing.sm,
  },
  currentUsage: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  currentUsageLabel: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
  currentUsageValue: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '600',
  },
  currentUsageHigh: {
    color: theme.colors.error,
  },
});

export default MemoryThresholdSetting;