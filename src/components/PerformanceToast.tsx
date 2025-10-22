import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme } from '../utils/constants';

interface PerformanceToastProps {
  visible: boolean;
  type: 'memory' | 'cpu' | 'network' | 'general';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  onDismiss?: () => void;
  onOptimize?: () => void;
  duration?: number; // Auto-dismiss duration in ms
  showOptimizeButton?: boolean;
}

const PerformanceToast: React.FC<PerformanceToastProps> = ({
  visible,
  type,
  severity,
  message,
  onDismiss,
  onOptimize,
  duration = 5000,
  showOptimizeButton = true,
}) => {
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(-100));
  const [progressAnim] = useState(new Animated.Value(0));

  // Auto-dismiss timer
  useEffect(() => {
    if (visible && duration > 0) {
      const timer = setTimeout(() => {
        onDismiss?.();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [visible, duration, onDismiss]);

  // Animation effects
  useEffect(() => {
    if (visible) {
      // Reset progress animation
      progressAnim.setValue(0);
      
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();

      // Start progress animation if duration is set
      if (duration > 0) {
        Animated.timing(progressAnim, {
          toValue: 1,
          duration: duration,
          useNativeDriver: true,
        }).start();
      }
    } else {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: -100,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, fadeAnim, slideAnim, progressAnim, duration]);

  // Get colors based on severity
  const getColors = (sev: string) => {
    switch (sev) {
      case 'critical':
        return {
          background: theme.colors.error,
          text: theme.colors.text,
          icon: theme.colors.text,
          border: theme.colors.errorVariant,
        };
      case 'high':
        return {
          background: theme.colors.warning,
          text: theme.colors.background,
          icon: theme.colors.background,
          border: theme.colors.warningVariant,
        };
      case 'medium':
        return {
          background: '#FFC107',
          text: theme.colors.background,
          icon: theme.colors.background,
          border: '#FF8F00',
        };
      default:
        return {
          background: theme.colors.secondary,
          text: theme.colors.background,
          icon: theme.colors.background,
          border: theme.colors.secondaryVariant,
        };
    }
  };

  const colors = getColors(severity);

  // Get icon based on type and severity
  const getIcon = (t: string, sev: string) => {
    if (sev === 'critical') return 'error';
    if (sev === 'high') return 'warning';
    
    switch (t) {
      case 'memory':
        return 'memory';
      case 'cpu':
        return 'speed';
      case 'network':
        return 'network-check';
      default:
        return 'info';
    }
  };

  if (!visible) return null;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
          backgroundColor: colors.background,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.content}>
        <Icon
          name={getIcon(type, severity)}
          size={24}
          color={colors.icon}
          style={styles.icon}
        />
        
        <View style={styles.textContainer}>
          <Text style={[styles.message, { color: colors.text }]} numberOfLines={2}>
            {message}
          </Text>
        </View>

        <View style={styles.actions}>
          {showOptimizeButton && onOptimize && (
            <TouchableOpacity
              style={[styles.actionButton, styles.optimizeButton]}
              onPress={onOptimize}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Optimize performance"
            >
              <Icon name="tune" size={16} color={colors.text} />
              <Text style={[styles.actionButtonText, { color: colors.text }]}>
                Fix
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.actionButton, styles.dismissButton]}
            onPress={onDismiss}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Dismiss notification"
          >
            <Icon name="close" size={18} color={colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Progress bar for auto-dismiss */}
      {duration > 0 && (
        <View style={styles.progressBarContainer}>
          <Animated.View
            style={[
              styles.progressBar,
              {
                backgroundColor: colors.border,
                transform: [{
                  scaleX: progressAnim,
                }],
              },
            ]}
          />
        </View>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 60, // Below header
    left: theme.spacing.md,
    right: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    ...theme.elevation.high,
    zIndex: 1000,
    overflow: 'hidden',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  icon: {
    marginRight: theme.spacing.xs,
  },
  textContainer: {
    flex: 1,
  },
  message: {
    ...theme.typography.bodySmall,
    fontWeight: '500',
    lineHeight: 18,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
    gap: theme.spacing.xs,
  },
  optimizeButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  dismissButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: theme.spacing.xs,
  },
  actionButtonText: {
    ...theme.typography.caption,
    fontWeight: '600',
  },
  progressBarContainer: {
    height: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    transformOrigin: 'left',
  },
});

export default PerformanceToast;