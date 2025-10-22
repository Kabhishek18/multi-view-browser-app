import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../utils/constants';
import { useViewCountManagement, usePerformanceManagement } from '../context/AppContext';
import ViewCountSlider from './ViewCountSlider';

const ViewCountSetting: React.FC = () => {
  const { viewCount, updateViewCount } = useViewCountManagement();
  const { performanceState } = usePerformanceManagement();

  const handleViewCountChange = (newViewCount: number) => {
    updateViewCount(newViewCount);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>View Count</Text>
        <Text style={styles.subtitle}>
          Number of WebViews to display simultaneously
        </Text>
      </View>
      <ViewCountSlider
        value={viewCount}
        onValueChange={handleViewCountChange}
        showPreview={true}
        showPerformanceWarnings={true}
        currentMemoryUsage={performanceState.memoryUsage}
      />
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
});

export default ViewCountSetting;