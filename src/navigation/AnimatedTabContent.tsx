import React, { useEffect, useRef, ReactNode } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { theme } from '../utils/constants';

interface AnimatedTabContentProps {
  children: ReactNode;
  isActive: boolean;
  tabName: string;
}

export const AnimatedTabContent: React.FC<AnimatedTabContentProps> = ({
  children,
  isActive,
  tabName,
}) => {
  const fadeAnim = useRef(new Animated.Value(isActive ? 1 : 0)).current;
  const slideAnim = useRef(new Animated.Value(isActive ? 0 : 20)).current;
  const scaleAnim = useRef(new Animated.Value(isActive ? 1 : 0.98)).current;

  useEffect(() => {
    if (isActive) {
      // Tab becomes active - fade in with slide up and slight scale
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: theme.animation.timing.normal,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: theme.animation.timing.normal,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 300,
          friction: 20,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      // Tab becomes inactive - fade out with slide down and slight scale
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: theme.animation.timing.fast,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 20,
          duration: theme.animation.timing.fast,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.98,
          duration: theme.animation.timing.fast,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isActive, fadeAnim, slideAnim, scaleAnim]);

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: [
            { translateY: slideAnim },
            { scale: scaleAnim },
          ],
        },
      ]}
      pointerEvents={isActive ? 'auto' : 'none'}
    >
      {children}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});