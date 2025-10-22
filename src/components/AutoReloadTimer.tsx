import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme } from '../utils/constants';
import { useAutoReloadManagement, useAppContext } from '../context/AppContext';

interface AutoReloadTimerProps {
  visible?: boolean;
  style?: any;
}

const AutoReloadTimer: React.FC<AutoReloadTimerProps> = ({ 
  visible = true, 
  style 
}) => {
  const { autoReload, triggerReload } = useAutoReloadManagement();
  const { getAutoReloadTimerState } = useAppContext();
  const [animatedValue] = useState(new Animated.Value(1));
  const [isPulsing, setIsPulsing] = useState(false);

  // Get timer state from service
  const timerState = getAutoReloadTimerState();
  const remainingTime = timerState?.remainingTime || autoReload.remainingTime;
  const isActive = timerState?.isActive || false;
  const isPaused = timerState?.isPaused || false;

  // Format time display
  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  // Calculate progress percentage for visual indicator
  const getProgress = (): number => {
    if (!autoReload.enabled || autoReload.interval === 0) return 0;
    const totalSeconds = autoReload.interval * 60;
    return Math.max(0, Math.min(1, (totalSeconds - remainingTime) / totalSeconds));
  };

  // Pulse animation when timer is about to trigger (last 10 seconds)
  useEffect(() => {
    if (remainingTime <= 10 && remainingTime > 0 && isActive && !isPaused) {
      if (!isPulsing) {
        setIsPulsing(true);
        const pulse = () => {
          Animated.sequence([
            Animated.timing(animatedValue, {
              toValue: 1.2,
              duration: 300,
              useNativeDriver: true,
            }),
            Animated.timing(animatedValue, {
              toValue: 1,
              duration: 300,
              useNativeDriver: true,
            }),
          ]).start(() => {
            if (remainingTime > 0 && isPulsing) {
              pulse();
            }
          });
        };
        pulse();
      }
    } else {
      setIsPulsing(false);
      animatedValue.setValue(1);
    }
  }, [remainingTime, isActive, isPaused, isPulsing, animatedValue]);

  // Handle manual reload trigger
  const handleManualReload = () => {
    triggerReload();
  };

  // Don't render if not visible or auto-reload is disabled
  if (!visible || !autoReload.enabled) {
    return null;
  }

  const progress = getProgress();
  const isLowTime = remainingTime <= 30;
  const isVeryLowTime = remainingTime <= 10;

  return (
    <View style={[styles.container, style]}>
      <View style={styles.content}>
        {/* Status indicator */}
        <View style={styles.statusContainer}>
          <View style={[
            styles.statusDot,
            isActive && !isPaused ? styles.statusActive : styles.statusInactive,
            isPaused && styles.statusPaused,
          ]} />
          <Text style={styles.statusText}>
            {isPaused ? 'Paused' : isActive ? 'Auto-reload' : 'Inactive'}
          </Text>
        </View>

        {/* Timer display */}
        <Animated.View 
          style={[
            styles.timerContainer,
            { transform: [{ scale: animatedValue }] }
          ]}
        >
          <Icon 
            name="schedule" 
            size={16} 
            color={
              isPaused ? theme.colors.warning :
              isVeryLowTime ? theme.colors.error :
              isLowTime ? theme.colors.warning :
              theme.colors.primary
            } 
          />
          <Text style={[
            styles.timerText,
            isPaused && styles.timerTextPaused,
            isVeryLowTime && styles.timerTextUrgent,
            isLowTime && styles.timerTextWarning,
          ]}>
            {formatTime(remainingTime)}
          </Text>
        </Animated.View>

        {/* Progress bar */}
        <View style={styles.progressContainer}>
          <View style={styles.progressTrack}>
            <View 
              style={[
                styles.progressFill,
                { width: `${progress * 100}%` },
                isPaused && styles.progressFillPaused,
                isVeryLowTime && styles.progressFillUrgent,
                isLowTime && styles.progressFillWarning,
              ]} 
            />
          </View>
        </View>

        {/* Manual reload button */}
        <TouchableOpacity
          style={[
            styles.reloadButton,
            isPaused && styles.reloadButtonDisabled,
          ]}
          onPress={handleManualReload}
          disabled={isPaused}
          accessibilityLabel="Trigger manual reload"
          accessibilityRole="button"
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Icon 
            name="refresh" 
            size={18} 
            color={isPaused ? theme.colors.textDisabled : theme.colors.text} 
          />
        </TouchableOpacity>
      </View>

      {/* Interval indicator */}
      <Text style={styles.intervalText}>
        Every {autoReload.interval} min{autoReload.interval !== 1 ? 's' : ''}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.sm,
    marginHorizontal: theme.spacing.md,
    marginVertical: theme.spacing.xs,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.elevation.low,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: theme.spacing.xs,
  },
  statusActive: {
    backgroundColor: theme.colors.success,
  },
  statusInactive: {
    backgroundColor: theme.colors.textDisabled,
  },
  statusPaused: {
    backgroundColor: theme.colors.warning,
  },
  statusText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: theme.spacing.sm,
  },
  timerText: {
    ...theme.typography.bodySmall,
    color: theme.colors.text,
    fontWeight: '600',
    marginLeft: theme.spacing.xs,
    minWidth: 40,
    textAlign: 'center',
  },
  timerTextPaused: {
    color: theme.colors.warning,
  },
  timerTextWarning: {
    color: theme.colors.warning,
  },
  timerTextUrgent: {
    color: theme.colors.error,
  },
  progressContainer: {
    flex: 2,
    marginHorizontal: theme.spacing.sm,
  },
  progressTrack: {
    height: 4,
    backgroundColor: theme.colors.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: 2,
  },
  progressFillPaused: {
    backgroundColor: theme.colors.warning,
  },
  progressFillWarning: {
    backgroundColor: theme.colors.warning,
  },
  progressFillUrgent: {
    backgroundColor: theme.colors.error,
  },
  reloadButton: {
    padding: theme.spacing.xs,
    borderRadius: theme.borderRadius.xs,
    backgroundColor: theme.colors.surfaceVariant,
    minWidth: 32,
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reloadButtonDisabled: {
    backgroundColor: theme.colors.border,
    opacity: 0.5,
  },
  intervalText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: theme.spacing.xs,
  },
});

export default AutoReloadTimer;