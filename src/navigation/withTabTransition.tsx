import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { theme } from '../utils/constants';
import { TabAnimationUtils, TabAnimationPerformance } from '../utils/tabAnimations';

interface WithTabTransitionProps {
  children: React.ReactNode;
}

export function withTabTransition<P extends object>(
  WrappedComponent: React.ComponentType<P>
): React.FC<P> {
  return function TabTransitionWrapper(props: P) {
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(20)).current;
    const scaleAnim = useRef(new Animated.Value(0.98)).current;
    const isFocused = useRef(false);

    // Handle focus/blur animations
    useFocusEffect(
      React.useCallback(() => {
        // Screen comes into focus
        isFocused.current = true;
        const animationId = `tab-transition-focus-${Date.now()}`;
        
        TabAnimationPerformance.startAnimation(animationId);
        TabAnimationUtils.createContentFadeTransition(
          fadeAnim,
          slideAnim,
          scaleAnim,
          true
        ).start(() => {
          TabAnimationPerformance.endAnimation(animationId);
        });

        return () => {
          // Screen goes out of focus
          isFocused.current = false;
          const exitAnimationId = `tab-transition-blur-${Date.now()}`;
          
          TabAnimationPerformance.startAnimation(exitAnimationId);
          TabAnimationUtils.createContentFadeTransition(
            fadeAnim,
            slideAnim,
            scaleAnim,
            false
          ).start(() => {
            TabAnimationPerformance.endAnimation(exitAnimationId);
          });
        };
      }, [fadeAnim, slideAnim, scaleAnim])
    );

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
      >
        <WrappedComponent {...props} />
      </Animated.View>
    );
  };
}

// Alternative HOC for screens that need custom transition behavior
export function withCustomTabTransition<P extends object>(
  WrappedComponent: React.ComponentType<P>,
  transitionConfig?: {
    duration?: number;
    slideDistance?: number;
    scaleRange?: [number, number];
    fadeEnabled?: boolean;
  }
): React.FC<P> {
  return function CustomTabTransitionWrapper(props: P) {
    const config = {
      duration: theme.animation.timing.normal,
      slideDistance: 20,
      scaleRange: [0.98, 1] as [number, number],
      fadeEnabled: true,
      ...transitionConfig,
    };

    const fadeAnim = useRef(new Animated.Value(config.fadeEnabled ? 0 : 1)).current;
    const slideAnim = useRef(new Animated.Value(config.slideDistance)).current;
    const scaleAnim = useRef(new Animated.Value(config.scaleRange[0])).current;

    useFocusEffect(
      React.useCallback(() => {
        // Screen comes into focus
        const animations = [
          Animated.timing(slideAnim, {
            toValue: 0,
            duration: config.duration,
            useNativeDriver: true,
          }),
          Animated.spring(scaleAnim, {
            toValue: config.scaleRange[1],
            tension: 300,
            friction: 20,
            useNativeDriver: true,
          }),
        ];

        if (config.fadeEnabled) {
          animations.push(
            Animated.timing(fadeAnim, {
              toValue: 1,
              duration: config.duration,
              useNativeDriver: true,
            })
          );
        }

        Animated.parallel(animations).start();

        return () => {
          // Screen goes out of focus
          const exitAnimations = [
            Animated.timing(slideAnim, {
              toValue: config.slideDistance,
              duration: theme.animation.timing.fast,
              useNativeDriver: true,
            }),
            Animated.timing(scaleAnim, {
              toValue: config.scaleRange[0],
              duration: theme.animation.timing.fast,
              useNativeDriver: true,
            }),
          ];

          if (config.fadeEnabled) {
            exitAnimations.push(
              Animated.timing(fadeAnim, {
                toValue: 0,
                duration: theme.animation.timing.fast,
                useNativeDriver: true,
              })
            );
          }

          Animated.parallel(exitAnimations).start();
        };
      }, [fadeAnim, slideAnim, scaleAnim, config])
    );

    return (
      <Animated.View
        style={[
          styles.container,
          {
            opacity: config.fadeEnabled ? fadeAnim : 1,
            transform: [
              { translateY: slideAnim },
              { scale: scaleAnim },
            ],
          },
        ]}
      >
        <WrappedComponent {...props} />
      </Animated.View>
    );
  };
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});