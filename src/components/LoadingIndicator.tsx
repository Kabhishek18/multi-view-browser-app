import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Animated,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme } from '../utils/constants';

export interface LoadingIndicatorProps {
  message?: string;
  subMessage?: string;
  size?: 'small' | 'large';
  color?: string;
  overlay?: boolean;
  style?: any;
  showProgress?: boolean;
  progress?: number; // 0-1
}

const LoadingIndicator: React.FC<LoadingIndicatorProps> = ({
  message,
  subMessage,
  size = 'large',
  color = theme.colors.primary,
  overlay = false,
  style,
  showProgress = false,
  progress = 0,
}) => {
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const pulseAnim = React.useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    // Fade in animation
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();

    // Pulse animation for the loading indicator
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.8,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );

    pulseAnimation.start();

    return () => {
      pulseAnimation.stop();
    };
  }, [fadeAnim, pulseAnim]);

  const containerStyle = overlay 
    ? [styles.overlayContainer, style]
    : [styles.container, style];

  const progressPercentage = Math.round(progress * 100);

  return (
    <Animated.View 
      style={[
        containerStyle,
        {
          opacity: fadeAnim,
        },
      ]}
    >
      <Animated.View 
        style={[
          styles.content,
          {
            transform: [{ scale: pulseAnim }],
          },
        ]}
      >
        <View style={styles.spinnerContainer}>
          <ActivityIndicator 
            size={size} 
            color={color}
            style={styles.spinner}
          />
          {overlay && (
            <Icon 
              name="language" 
              size={size === 'large' ? 32 : 24} 
              color={theme.colors.textSecondary} 
              style={styles.backgroundIcon}
            />
          )}
        </View>
        
        {message && (
          <View style={styles.messageContainer}>
            <Icon name="info-outline" size={16} color={color} style={styles.messageIcon} />
            <Text style={styles.message}>{message}</Text>
          </View>
        )}
        
        {showProgress && (
          <View style={styles.progressContainer}>
            <View style={styles.progressHeader}>
              <Icon name="download" size={16} color={color} />
              <Text style={styles.progressLabel}>Loading Progress</Text>
            </View>
            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill,
                  { 
                    width: `${progressPercentage}%`,
                    backgroundColor: color,
                  }
                ]} 
              />
            </View>
            <Text style={styles.progressText}>{progressPercentage}%</Text>
          </View>
        )}
        
        {subMessage && (
          <View style={styles.subMessageContainer}>
            <Icon name="schedule" size={14} color={theme.colors.textSecondary} />
            <Text style={styles.subMessage}>{subMessage}</Text>
          </View>
        )}
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  overlayContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: theme.colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  content: {
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  spinnerContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
  },
  spinner: {
    zIndex: 2,
  },
  backgroundIcon: {
    position: 'absolute',
    opacity: 0.1,
    zIndex: 1,
  },
  messageContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
    gap: theme.spacing.xs,
  },
  messageIcon: {
    marginTop: 1, // Align with text baseline
  },
  message: {
    ...theme.typography.body,
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: theme.spacing.sm,
  },
  subMessageContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.sm,
    gap: theme.spacing.xs,
  },
  subMessage: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  progressContainer: {
    alignItems: 'center',
    marginTop: theme.spacing.sm,
    width: 200,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
    gap: theme.spacing.xs,
  },
  progressLabel: {
    ...theme.typography.caption,
    color: theme.colors.text,
    fontWeight: '600',
  },
  progressBar: {
    width: '100%',
    height: 4,
    backgroundColor: theme.colors.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  progressText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
});

export default LoadingIndicator;