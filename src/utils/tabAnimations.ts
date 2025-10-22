import { Animated, Easing } from 'react-native';
import { theme } from './constants';

// Animation configurations for different tab transition types
export const TabAnimationConfigs = {
  // Standard tab switching animation
  standard: {
    duration: theme.animation.timing.normal,
    easing: Easing.out(Easing.cubic),
    useNativeDriver: true,
  },
  
  // Fast tab switching for quick navigation
  fast: {
    duration: theme.animation.timing.fast,
    easing: Easing.out(Easing.quad),
    useNativeDriver: true,
  },
  
  // Smooth spring animation for tab focus
  spring: {
    tension: 300,
    friction: 20,
    useNativeDriver: true,
  },
  
  // Badge appearance animation
  badgeAppear: {
    tension: 300,
    friction: 8,
    useNativeDriver: true,
  },
  
  // Badge count change animation
  badgeUpdate: {
    duration: theme.animation.timing.fast,
    easing: Easing.out(Easing.back(1.2)),
    useNativeDriver: true,
  },
};

// Animation utility functions
export class TabAnimationUtils {
  // Create a smooth tab transition animation
  static createTabTransition(
    animatedValue: Animated.Value,
    toValue: number,
    config?: Partial<typeof TabAnimationConfigs.standard>
  ): Animated.CompositeAnimation {
    return Animated.timing(animatedValue, {
      toValue,
      ...TabAnimationConfigs.standard,
      ...config,
    });
  }

  // Create a spring animation for interactive elements
  static createSpringAnimation(
    animatedValue: Animated.Value,
    toValue: number,
    config?: Partial<typeof TabAnimationConfigs.spring>
  ): Animated.CompositeAnimation {
    return Animated.spring(animatedValue, {
      toValue,
      ...TabAnimationConfigs.spring,
      ...config,
    });
  }

  // Create a badge appearance animation with bounce effect
  static createBadgeAnimation(
    scaleAnim: Animated.Value,
    opacityAnim: Animated.Value,
    show: boolean
  ): Animated.CompositeAnimation {
    if (show) {
      return Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          ...TabAnimationConfigs.badgeAppear,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: TabAnimationConfigs.fast.duration,
          useNativeDriver: true,
        }),
      ]);
    } else {
      return Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 0,
          ...TabAnimationConfigs.badgeAppear,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: TabAnimationConfigs.fast.duration,
          useNativeDriver: true,
        }),
      ]);
    }
  }

  // Create a badge count update animation with highlight effect
  static createBadgeCountAnimation(
    highlightAnim: Animated.Value
  ): Animated.CompositeAnimation {
    return Animated.sequence([
      Animated.timing(highlightAnim, {
        toValue: 1,
        ...TabAnimationConfigs.badgeUpdate,
      }),
      Animated.timing(highlightAnim, {
        toValue: 0,
        ...TabAnimationConfigs.badgeUpdate,
      }),
    ]);
  }

  // Create a tab press animation with scale effect (accessibility-aware)
  static createTabPressAnimation(
    scaleAnim: Animated.Value,
    config?: { duration?: number; useNativeDriver?: boolean }
  ): Animated.CompositeAnimation {
    if (config?.duration === 0) {
      // Reduced motion - instant animation
      scaleAnim.setValue(0.95);
      scaleAnim.setValue(1);
      return Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 0,
        useNativeDriver: true,
      });
    }

    return Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.9,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 300,
        friction: 10,
        useNativeDriver: true,
      }),
    ]);
  }

  // Create a tab indicator slide animation (accessibility-aware)
  static createIndicatorAnimation(
    positionAnim: Animated.Value,
    targetPosition: number,
    config?: { duration?: number; useNativeDriver?: boolean }
  ): Animated.CompositeAnimation {
    if (config?.duration === 0) {
      // Reduced motion - instant animation
      positionAnim.setValue(targetPosition);
      return Animated.timing(positionAnim, {
        toValue: targetPosition,
        duration: 0,
        useNativeDriver: true,
      });
    }

    return Animated.spring(positionAnim, {
      toValue: targetPosition,
      tension: 300,
      friction: 30,
      useNativeDriver: true,
    });
  }

  // Create a content fade transition for tab switching
  static createContentFadeTransition(
    fadeAnim: Animated.Value,
    slideAnim: Animated.Value,
    scaleAnim: Animated.Value,
    isEntering: boolean
  ): Animated.CompositeAnimation {
    if (isEntering) {
      return Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          ...TabAnimationConfigs.standard,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          ...TabAnimationConfigs.standard,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          ...TabAnimationConfigs.spring,
        }),
      ]);
    } else {
      return Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          ...TabAnimationConfigs.fast,
        }),
        Animated.timing(slideAnim, {
          toValue: 20,
          ...TabAnimationConfigs.fast,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.98,
          ...TabAnimationConfigs.fast,
        }),
      ]);
    }
  }

  // Create a staggered animation for multiple elements
  static createStaggeredAnimation(
    animations: Animated.CompositeAnimation[],
    staggerDelay: number = 50
  ): Animated.CompositeAnimation {
    return Animated.stagger(staggerDelay, animations);
  }

  // Create a performance-optimized animation that can be interrupted
  static createInterruptibleAnimation(
    animatedValue: Animated.Value,
    toValue: number,
    config?: any
  ): {
    animation: Animated.CompositeAnimation;
    stop: () => void;
  } {
    const animation = Animated.timing(animatedValue, {
      toValue,
      ...TabAnimationConfigs.standard,
      ...config,
    });

    return {
      animation,
      stop: () => {
        animation.stop();
      },
    };
  }
}

// Interpolation utilities for smooth value transitions
export class TabInterpolationUtils {
  // Create a smooth color interpolation
  static createColorInterpolation(
    animatedValue: Animated.Value,
    inputRange: number[],
    outputRange: string[]
  ): Animated.AnimatedInterpolation {
    return animatedValue.interpolate({
      inputRange,
      outputRange,
      extrapolate: 'clamp',
    });
  }

  // Create a scale interpolation with bounce effect
  static createScaleInterpolation(
    animatedValue: Animated.Value,
    inputRange: number[] = [0, 1],
    outputRange: number[] = [0.8, 1.1, 1]
  ): Animated.AnimatedInterpolation {
    return animatedValue.interpolate({
      inputRange: inputRange.length === 2 ? [0, 0.5, 1] : inputRange,
      outputRange,
      extrapolate: 'clamp',
    });
  }

  // Create a rotation interpolation
  static createRotationInterpolation(
    animatedValue: Animated.Value,
    inputRange: number[] = [0, 1],
    outputRange: string[] = ['0deg', '360deg']
  ): Animated.AnimatedInterpolation {
    return animatedValue.interpolate({
      inputRange,
      outputRange,
      extrapolate: 'clamp',
    });
  }

  // Create an opacity interpolation with custom curve
  static createOpacityInterpolation(
    animatedValue: Animated.Value,
    inputRange: number[] = [0, 1],
    outputRange: number[] = [0, 1]
  ): Animated.AnimatedInterpolation {
    return animatedValue.interpolate({
      inputRange,
      outputRange,
      extrapolate: 'clamp',
    });
  }
}

// Performance monitoring for animations
export class TabAnimationPerformance {
  private static animationCount = 0;
  private static activeAnimations = new Set<string>();

  static startAnimation(animationId: string): void {
    this.animationCount++;
    this.activeAnimations.add(animationId);
    
    if (this.activeAnimations.size > 10) {
      console.warn('TabAnimationPerformance: High number of concurrent animations detected');
    }
  }

  static endAnimation(animationId: string): void {
    this.activeAnimations.delete(animationId);
  }

  static getActiveAnimationCount(): number {
    return this.activeAnimations.size;
  }

  static getTotalAnimationCount(): number {
    return this.animationCount;
  }

  static reset(): void {
    this.animationCount = 0;
    this.activeAnimations.clear();
  }
}