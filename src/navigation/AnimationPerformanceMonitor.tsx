import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { TabAnimationPerformance } from '../utils/tabAnimations';
import { theme } from '../utils/constants';
import { useAppContext } from '../context/AppContext';

interface AnimationPerformanceMonitorProps {
  enabled?: boolean;
  showDebugInfo?: boolean;
}

export const AnimationPerformanceMonitor: React.FC<AnimationPerformanceMonitorProps> = ({
  enabled = false,
  showDebugInfo = false,
}) => {
  const { state } = useAppContext();
  const frameTimeRef = useRef<number[]>([]);
  const lastFrameTimeRef = useRef<number>(0);
  const animationFrameRef = useRef<number>();

  useEffect(() => {
    if (!enabled) return;

    const monitorFrameRate = () => {
      const now = Date.now();
      if (lastFrameTimeRef.current > 0) {
        const frameTime = now - lastFrameTimeRef.current;
        frameTimeRef.current.push(frameTime);
        
        // Keep only last 60 frame times (1 second at 60fps)
        if (frameTimeRef.current.length > 60) {
          frameTimeRef.current.shift();
        }
        
        // Check for performance issues
        const avgFrameTime = frameTimeRef.current.reduce((a, b) => a + b, 0) / frameTimeRef.current.length;
        const targetFrameTime = 1000 / 60; // 16.67ms for 60fps
        
        if (avgFrameTime > targetFrameTime * 1.5) {
          console.warn('TabAnimationPerformance: Frame rate below 40fps detected');
        }
      }
      
      lastFrameTimeRef.current = now;
      animationFrameRef.current = requestAnimationFrame(monitorFrameRate);
    };

    animationFrameRef.current = requestAnimationFrame(monitorFrameRate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [enabled]);

  // Reset performance counters when debug settings change
  useEffect(() => {
    if (state.debugSettings?.resetPerformanceCounters) {
      TabAnimationPerformance.reset();
      frameTimeRef.current = [];
    }
  }, [state.debugSettings?.resetPerformanceCounters]);

  if (!enabled || !showDebugInfo) {
    return null;
  }

  const activeAnimations = TabAnimationPerformance.getActiveAnimationCount();
  const totalAnimations = TabAnimationPerformance.getTotalAnimationCount();
  const avgFrameTime = frameTimeRef.current.length > 0 
    ? frameTimeRef.current.reduce((a, b) => a + b, 0) / frameTimeRef.current.length 
    : 0;
  const fps = avgFrameTime > 0 ? Math.round(1000 / avgFrameTime) : 0;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Animation Performance</Text>
      <Text style={styles.metric}>Active: {activeAnimations}</Text>
      <Text style={styles.metric}>Total: {totalAnimations}</Text>
      <Text style={styles.metric}>FPS: {fps}</Text>
      <Text style={[
        styles.metric,
        fps < 45 && styles.warning,
        fps < 30 && styles.error,
      ]}>
        Frame Time: {avgFrameTime.toFixed(1)}ms
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 100,
    right: 16,
    backgroundColor: theme.colors.surface,
    padding: 8,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    minWidth: 120,
    ...theme.elevation.low,
  },
  title: {
    ...theme.typography.caption,
    color: theme.colors.primary,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  metric: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginBottom: 2,
  },
  warning: {
    color: theme.colors.warning,
  },
  error: {
    color: theme.colors.error,
  },
});