import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme } from '../utils/constants';

interface PerformanceIndicatorProps {
  memoryUsage: number; // in MB
  severity?: 'normal' | 'warning' | 'high' | 'critical';
  showLabel?: boolean;
  size?: 'small' | 'medium' | 'large';
  style?: any;
}

const PerformanceIndicator: React.FC<PerformanceIndicatorProps> = ({
  memoryUsage,
  severity,
  showLabel = true,
  size = 'medium',
  style,
}) => {
  // Determine severity based on memory usage if not provided
  const getSeverity = (usage: number): 'normal' | 'warning' | 'high' | 'critical' => {
    if (usage > 200) return 'critical';
    if (usage > 150) return 'high';
    if (usage > 100) return 'warning';
    return 'normal';
  };

  const actualSeverity = severity || getSeverity(memoryUsage);

  // Get colors based on severity
  const getColors = (sev: string) => {
    switch (sev) {
      case 'critical':
        return {
          background: 'rgba(207, 102, 121, 0.2)',
          text: theme.colors.error,
          icon: theme.colors.error,
        };
      case 'high':
        return {
          background: 'rgba(255, 152, 0, 0.2)',
          text: theme.colors.warning,
          icon: theme.colors.warning,
        };
      case 'warning':
        return {
          background: 'rgba(255, 193, 7, 0.2)',
          text: '#FFC107',
          icon: '#FFC107',
        };
      default:
        return {
          background: 'rgba(179, 179, 179, 0.2)',
          text: theme.colors.textSecondary,
          icon: theme.colors.textSecondary,
        };
    }
  };

  const colors = getColors(actualSeverity);

  // Get icon based on severity
  const getIcon = (sev: string) => {
    switch (sev) {
      case 'critical':
        return 'error';
      case 'high':
        return 'warning';
      case 'warning':
        return 'info';
      default:
        return 'memory';
    }
  };

  // Get sizes based on size prop
  const getSizes = (s: string) => {
    switch (s) {
      case 'small':
        return {
          iconSize: 12,
          fontSize: 10,
          padding: theme.spacing.xs,
          borderRadius: theme.borderRadius.xs,
        };
      case 'large':
        return {
          iconSize: 20,
          fontSize: 14,
          padding: theme.spacing.md,
          borderRadius: theme.borderRadius.md,
        };
      default:
        return {
          iconSize: 16,
          fontSize: 12,
          padding: theme.spacing.sm,
          borderRadius: theme.borderRadius.sm,
        };
    }
  };

  const sizes = getSizes(size);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          padding: sizes.padding,
          borderRadius: sizes.borderRadius,
        },
        style,
      ]}
    >
      <Icon
        name={getIcon(actualSeverity)}
        size={sizes.iconSize}
        color={colors.icon}
      />
      {showLabel && (
        <Text
          style={[
            styles.text,
            {
              color: colors.text,
              fontSize: sizes.fontSize,
            },
          ]}
        >
          {Math.round(memoryUsage)}MB
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  text: {
    fontWeight: '600',
  },
});

export default PerformanceIndicator;