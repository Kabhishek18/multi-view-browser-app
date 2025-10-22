import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme } from '../utils/constants';

export interface ErrorMessageProps {
  message: string;
  type?: 'error' | 'warning' | 'info';
  onRetry?: () => void;
  onDismiss?: () => void;
  retryText?: string;
  dismissText?: string;
  showIcon?: boolean;
  style?: any;
}

const ErrorMessage: React.FC<ErrorMessageProps> = ({
  message,
  type = 'error',
  onRetry,
  onDismiss,
  retryText = 'Retry',
  dismissText = 'Dismiss',
  showIcon = true,
  style,
}) => {
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  const getIconName = () => {
    switch (type) {
      case 'warning':
        return 'warning';
      case 'info':
        return 'info';
      default:
        return 'error';
    }
  };

  const getIconColor = () => {
    switch (type) {
      case 'warning':
        return theme.colors.warning;
      case 'info':
        return theme.colors.primary;
      default:
        return theme.colors.error;
    }
  };

  const getBorderColor = () => {
    switch (type) {
      case 'warning':
        return theme.colors.warning;
      case 'info':
        return theme.colors.primary;
      default:
        return theme.colors.error;
    }
  };

  const handleDismiss = () => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      onDismiss?.();
    });
  };

  return (
    <Animated.View 
      style={[
        styles.container,
        { 
          borderLeftColor: getBorderColor(),
          opacity: fadeAnim,
          transform: [{
            translateY: fadeAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [-20, 0],
            }),
          }],
        },
        style,
      ]}
    >
      <View style={styles.content}>
        {showIcon && (
          <Icon 
            name={getIconName()} 
            size={20} 
            color={getIconColor()} 
            style={styles.icon}
          />
        )}
        <Text style={styles.message}>{message}</Text>
      </View>
      
      {(onRetry || onDismiss) && (
        <View style={styles.actions}>
          {onRetry && (
            <TouchableOpacity
              style={[styles.actionButton, styles.retryButton]}
              onPress={onRetry}
              accessibilityRole="button"
              accessibilityLabel={retryText}
              activeOpacity={0.8}
            >
              <Icon name="refresh" size={16} color={theme.colors.text} />
              <Text style={styles.actionButtonText}>{retryText}</Text>
            </TouchableOpacity>
          )}
          
          {onDismiss && (
            <TouchableOpacity
              style={[styles.actionButton, styles.dismissButton]}
              onPress={handleDismiss}
              accessibilityRole="button"
              accessibilityLabel={dismissText}
              activeOpacity={0.8}
            >
              <Icon name="close" size={16} color={theme.colors.textSecondary} />
              <Text style={[styles.actionButtonText, styles.dismissButtonText]}>
                {dismissText}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.sm,
    borderLeftWidth: 4,
    marginVertical: theme.spacing.xs,
    marginHorizontal: theme.spacing.sm,
    ...theme.elevation.low,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: theme.spacing.md,
  },
  icon: {
    marginRight: theme.spacing.sm,
    marginTop: 2, // Align with text baseline
  },
  message: {
    ...theme.typography.body,
    color: theme.colors.text,
    flex: 1,
    lineHeight: 20,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
    gap: theme.spacing.xs,
  },
  retryButton: {
    backgroundColor: theme.colors.primary,
  },
  dismissButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  actionButtonText: {
    ...theme.typography.bodySmall,
    color: theme.colors.text,
    fontWeight: '600',
  },
  dismissButtonText: {
    color: theme.colors.textSecondary,
  },
});

export default ErrorMessage;