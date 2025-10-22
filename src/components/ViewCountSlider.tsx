import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Vibration,
  Platform,
  Alert,
} from 'react-native';
import Slider from '@react-native-community/slider';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme, APP_CONSTANTS } from '../utils/constants';
import { GridLayoutService } from '../services/ValidationService';

interface ViewCountSliderProps {
  value: number;
  onValueChange: (value: number) => void;
  showPreview?: boolean;
  showPerformanceWarnings?: boolean;
  currentMemoryUsage?: number; // in MB
}

const ViewCountSlider: React.FC<ViewCountSliderProps> = ({
  value,
  onValueChange,
  showPreview = true,
  showPerformanceWarnings = true,
  currentMemoryUsage = 0,
}) => {
  const [currentValue, setCurrentValue] = useState(value);
  const [isSliding, setIsSliding] = useState(false);
  
  // Animation values for smooth transitions
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const previewScaleAnim = useRef(new Animated.Value(0)).current;

  // Update current value when prop changes
  useEffect(() => {
    setCurrentValue(value);
  }, [value]);

  // Handle slider value changes with haptic feedback
  const handleValueChange = (newValue: number) => {
    const roundedValue = Math.round(newValue);
    
    // Only trigger haptic feedback if value actually changed
    if (roundedValue !== currentValue) {
      setCurrentValue(roundedValue);
      
      // Haptic feedback for iOS and Android
      if (Platform.OS === 'ios') {
        // Use light vibration for iOS
        Vibration.vibrate(10);
      } else {
        // Use vibration for Android (very short vibration)
        Vibration.vibrate(10);
      }

      // Animate slider scale for visual feedback
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1.05,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]).start();
    }
  };

  // Handle sliding start
  const handleSlidingStart = () => {
    setIsSliding(true);
    
    // Show preview with animation
    if (showPreview) {
      Animated.spring(previewScaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }).start();
    }
  };

  // Handle sliding complete
  const handleSlidingComplete = (finalValue: number) => {
    const roundedValue = Math.round(finalValue);
    setIsSliding(false);
    setCurrentValue(roundedValue);
    
    // Show performance warning for high view counts
    if (showPerformanceWarnings && roundedValue > 12 && roundedValue > value) {
      Alert.alert(
        'Performance Warning',
        `Using ${roundedValue} views may impact performance and increase memory usage significantly. Consider using fewer views for optimal experience.`,
        [
          {
            text: 'Use Anyway',
            onPress: () => onValueChange(roundedValue),
            style: 'default',
          },
          {
            text: 'Reduce Views',
            onPress: () => {
              const safeValue = Math.min(roundedValue, 12);
              setCurrentValue(safeValue);
              onValueChange(safeValue);
            },
            style: 'cancel',
          },
        ]
      );
    } else {
      onValueChange(roundedValue);
    }

    // Hide preview with animation
    if (showPreview) {
      Animated.timing(previewScaleAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }

    // Final haptic feedback for completion
    if (Platform.OS === 'android') {
      Vibration.vibrate(20);
    }
  };

  // Get grid layout info for preview
  const gridInfo = GridLayoutService.getGridLayoutInfo(currentValue);
  
  // Performance calculations
  const getPerformanceLevel = (viewCount: number): 'good' | 'warning' | 'critical' => {
    if (viewCount <= 6) return 'good';
    if (viewCount <= 12) return 'warning';
    return 'critical';
  };
  
  const getEstimatedMemoryUsage = (viewCount: number): number => {
    // Rough estimation: each WebView uses approximately 25-40MB
    const baseMemory = 50; // Base app memory
    const memoryPerView = 30; // Average memory per WebView
    return baseMemory + (viewCount * memoryPerView);
  };
  
  const performanceLevel = getPerformanceLevel(currentValue);
  const estimatedMemory = getEstimatedMemoryUsage(currentValue);
  const totalMemoryUsage = currentMemoryUsage + estimatedMemory;

  // Generate preview grid dots
  const renderPreviewGrid = () => {
    if (!showPreview) return null;

    const { rows, cols } = gridInfo.dimensions;
    const dots = [];

    for (let row = 0; row < rows; row++) {
      const rowDots = [];
      for (let col = 0; col < cols; col++) {
        const index = row * cols + col;
        const isActive = index < currentValue;
        
        rowDots.push(
          <View
            key={`dot-${row}-${col}`}
            style={[
              styles.previewDot,
              {
                backgroundColor: isActive 
                  ? theme.colors.primary 
                  : theme.colors.border,
              },
            ]}
          />
        );
      }
      
      dots.push(
        <View key={`row-${row}`} style={styles.previewRow}>
          {rowDots}
        </View>
      );
    }

    return (
      <Animated.View
        style={[
          styles.previewContainer,
          {
            transform: [{ scale: previewScaleAnim }],
            opacity: previewScaleAnim,
          },
        ]}
      >
        <View style={styles.previewTitleContainer}>
          <Icon name="grid-view" size={16} color={theme.colors.primary} />
          <Text style={styles.previewTitle}>Grid Preview</Text>
        </View>
        <View style={styles.previewGrid}>
          {dots}
        </View>
        <Text style={styles.previewInfo}>
          {currentValue} view{currentValue !== 1 ? 's' : ''} • {rows}×{cols} grid
        </Text>
      </Animated.View>
    );
  };

  // Render performance warning
  const renderPerformanceWarning = () => {
    if (!showPerformanceWarnings || performanceLevel === 'good') return null;

    const warningColor = performanceLevel === 'warning' ? theme.colors.warning : theme.colors.error;
    const warningIcon = performanceLevel === 'warning' ? 'warning' : 'error';
    const warningText = performanceLevel === 'warning' 
      ? 'High view count may impact performance'
      : 'Very high view count - significant performance impact expected';

    return (
      <View style={[styles.warningContainer, { borderColor: warningColor }]}>
        <Icon name={warningIcon} size={16} color={warningColor} />
        <Text style={[styles.warningText, { color: warningColor }]}>
          {warningText}
        </Text>
      </View>
    );
  };

  // Render memory usage indicator
  const renderMemoryIndicator = () => {
    const memoryPercentage = Math.min((totalMemoryUsage / APP_CONSTANTS.PERFORMANCE.DEFAULT_MEMORY_THRESHOLD) * 100, 100);
    const memoryColor = memoryPercentage < 60 ? theme.colors.success : 
                       memoryPercentage < 80 ? theme.colors.warning : theme.colors.error;

    return (
      <View style={styles.memoryContainer}>
        <View style={styles.memoryHeader}>
          <Icon name="memory" size={16} color={theme.colors.textSecondary} />
          <Text style={styles.memoryLabel}>Estimated Memory Usage</Text>
        </View>
        
        <View style={styles.memoryBarContainer}>
          <View style={styles.memoryBar}>
            <Animated.View
              style={[
                styles.memoryBarFill,
                {
                  width: `${memoryPercentage}%`,
                  backgroundColor: memoryColor,
                },
              ]}
            />
          </View>
          <Text style={[styles.memoryText, { color: memoryColor }]}>
            {Math.round(totalMemoryUsage)}MB
          </Text>
        </View>
        
        <Text style={styles.memoryDetails}>
          Current: {Math.round(currentMemoryUsage)}MB + Estimated: {Math.round(estimatedMemory)}MB
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.labelContainer}>
          <Icon name="view-module" size={20} color={theme.colors.primary} />
          <Text style={styles.label}>Number of Views</Text>
        </View>
        <View style={styles.valueContainer}>
          <Animated.Text
            style={[
              styles.valueText,
              {
                transform: [{ scale: scaleAnim }],
                color: isSliding ? theme.colors.primary : theme.colors.text,
              },
            ]}
          >
            {currentValue}
          </Animated.Text>
        </View>
      </View>

      <Animated.View
        style={[
          styles.sliderContainer,
          {
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <Slider
          style={styles.slider}
          minimumValue={APP_CONSTANTS.MIN_VIEW_COUNT}
          maximumValue={APP_CONSTANTS.MAX_VIEW_COUNT}
          value={currentValue}
          onValueChange={handleValueChange}
          onSlidingStart={handleSlidingStart}
          onSlidingComplete={handleSlidingComplete}
          step={1}
          minimumTrackTintColor={theme.colors.primary}
          maximumTrackTintColor={theme.colors.border}
          thumbTintColor={theme.colors.primary}
          testID="view-count-slider"
          accessibilityLabel="View count slider"
          accessibilityHint={`Adjust number of views from ${APP_CONSTANTS.MIN_VIEW_COUNT} to ${APP_CONSTANTS.MAX_VIEW_COUNT}`}
          accessibilityValue={{
            min: APP_CONSTANTS.MIN_VIEW_COUNT,
            max: APP_CONSTANTS.MAX_VIEW_COUNT,
            now: currentValue,
          }}
        />
      </Animated.View>

      <View style={styles.rangeLabels}>
        <Text style={styles.rangeLabel}>{APP_CONSTANTS.MIN_VIEW_COUNT}</Text>
        <Text style={styles.rangeLabel}>{APP_CONSTANTS.MAX_VIEW_COUNT}</Text>
      </View>

      {renderPerformanceWarning()}
      {renderMemoryIndicator()}
      {renderPreviewGrid()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: theme.spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  label: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '600',
  },
  valueContainer: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.round,
    borderWidth: 1,
    borderColor: theme.colors.border,
    minWidth: 50,
    alignItems: 'center',
    ...theme.elevation.low,
  },
  valueText: {
    ...theme.typography.h2,
    color: theme.colors.text,
    fontWeight: 'bold',
  },
  sliderContainer: {
    marginHorizontal: theme.spacing.sm,
  },
  slider: {
    width: '100%',
    height: 40,
  },

  rangeLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: theme.spacing.md,
    marginTop: theme.spacing.sm,
  },
  rangeLabel: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  previewContainer: {
    marginTop: theme.spacing.lg,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    ...theme.elevation.low,
  },
  previewTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
    gap: theme.spacing.xs,
  },
  previewTitle: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '600',
  },
  previewGrid: {
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  previewRow: {
    flexDirection: 'row',
    marginBottom: theme.spacing.xs,
  },
  previewDot: {
    width: 12,
    height: 12,
    borderRadius: theme.borderRadius.round,
    marginHorizontal: theme.spacing.xs / 2,
    marginVertical: theme.spacing.xs / 2,
    ...theme.elevation.low,
  },
  previewInfo: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.md,
    padding: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
    gap: theme.spacing.xs,
  },
  warningText: {
    ...theme.typography.bodySmall,
    flex: 1,
    fontWeight: '500',
  },
  memoryContainer: {
    marginTop: theme.spacing.md,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  memoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
    gap: theme.spacing.xs,
  },
  memoryLabel: {
    ...theme.typography.bodySmall,
    color: theme.colors.text,
    fontWeight: '600',
  },
  memoryBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
  },
  memoryBar: {
    flex: 1,
    height: 8,
    backgroundColor: theme.colors.border,
    borderRadius: theme.borderRadius.xs,
    overflow: 'hidden',
  },
  memoryBarFill: {
    height: '100%',
    borderRadius: theme.borderRadius.xs,
  },
  memoryText: {
    ...theme.typography.bodySmall,
    fontWeight: '600',
    minWidth: 50,
    textAlign: 'right',
  },
  memoryDetails: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
});

export default ViewCountSlider;