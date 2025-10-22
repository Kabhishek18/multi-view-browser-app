import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { theme } from '../utils/constants';
import { AppInitializationService, InitializationProgress } from '../services/AppInitializationService';

// Navigation types
type RootStackParamList = {
  Splash: undefined;
  Main: undefined;
};

type SplashScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Splash'>;

interface SplashScreenProps {
  onInitializationComplete?: () => void;
}

const SplashScreen: React.FC<SplashScreenProps> = ({ onInitializationComplete }) => {
  const navigation = useNavigation<SplashScreenNavigationProp>();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const logoRotateAnim = useRef(new Animated.Value(0)).current;
  const loadingOpacityAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  
  // State for initialization progress
  const [initProgress, setInitProgress] = useState<InitializationProgress>({
    step: 'starting',
    progress: 0,
    message: 'Starting initialization...',
  });
  const [initError, setInitError] = useState<Error | null>(null);
  const [canRetry, setCanRetry] = useState(false);

  // Handle navigation to main app
  const navigateToMainApp = () => {
    try {
      // Call optional callback for backward compatibility
      if (onInitializationComplete) {
        onInitializationComplete();
      }
      
      // Navigate to Main app (tab navigator)
      navigation.replace('Main');
    } catch (error) {
      console.error('Navigation to main app failed:', error);
      // Fallback: try to navigate anyway
      try {
        navigation.navigate('Main');
      } catch (fallbackError) {
        console.error('Fallback navigation also failed:', fallbackError);
        setInitError(new Error('Navigation system failure'));
        setCanRetry(true);
      }
    }
  };

  // Start entrance animations
  const startAnimations = () => {
    // Logo and title entrance animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();

    // Logo rotation animation (continuous)
    Animated.loop(
      Animated.timing(logoRotateAnim, {
        toValue: 1,
        duration: 3000,
        useNativeDriver: true,
      })
    ).start();

    // Loading indicator fade in after a short delay
    setTimeout(() => {
      Animated.timing(loadingOpacityAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();
    }, 800);
  };

  // Initialize app services with progress tracking
  const initializeApp = async () => {
    startAnimations();
    const startTime = Date.now();
    const MINIMUM_SPLASH_DURATION = 3000; // 3 seconds

    try {
      // Initialize app services with progress callbacks
      await AppInitializationService.initialize({
        onProgress: (progress: InitializationProgress) => {
          setInitProgress(progress);
          
          // Animate progress bar
          Animated.timing(progressAnim, {
            toValue: progress.progress / 100,
            duration: 200,
            useNativeDriver: false,
          }).start();
        },
        onComplete: (config) => {
          console.log('App initialization completed with config:', config);
          
          // Calculate remaining time to ensure minimum 3 seconds
          const elapsedTime = Date.now() - startTime;
          const remainingTime = Math.max(0, MINIMUM_SPLASH_DURATION - elapsedTime);
          
          // Wait for remaining time before transitioning
          setTimeout(() => {
            // Fade out animation before transitioning
            Animated.timing(fadeAnim, {
              toValue: 0,
              duration: 400,
              useNativeDriver: true,
            }).start(() => {
              navigateToMainApp();
            });
          }, remainingTime + 300);
        },
        onError: (error) => {
          console.error('App initialization service reported error:', error);
          setInitError(error);
          setInitProgress({
            step: 'error',
            progress: 100,
            message: 'Initialization completed with fallbacks',
          });
          setCanRetry(true);
          
          // Calculate remaining time to ensure minimum 3 seconds even on error
          const elapsedTime = Date.now() - startTime;
          const remainingTime = Math.max(0, MINIMUM_SPLASH_DURATION - elapsedTime);
          
          // Continue to main app even if initialization fails (after minimum duration)
          setTimeout(() => {
            if (!canRetry) { // Only auto-continue if retry wasn't enabled
              Animated.timing(fadeAnim, {
                toValue: 0,
                duration: 400,
                useNativeDriver: true,
              }).start(() => {
                navigateToMainApp();
              });
            }
          }, remainingTime + 2000);
        },
      });
      
    } catch (error) {
      console.error('App initialization failed with exception:', error);
      const initError = error instanceof Error ? error : new Error('Unknown initialization error');
      setInitError(initError);
      setInitProgress({
        step: 'error',
        progress: 100,
        message: 'Initialization failed, using defaults',
      });
      setCanRetry(true);
      
      // Calculate remaining time to ensure minimum 3 seconds even on exception
      const elapsedTime = Date.now() - startTime;
      const remainingTime = Math.max(0, MINIMUM_SPLASH_DURATION - elapsedTime);
      
      // Continue to main app even if initialization fails (after minimum duration)
      setTimeout(() => {
        if (!canRetry) { // Only auto-continue if retry wasn't enabled
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }).start(() => {
            navigateToMainApp();
          });
        }
      }, remainingTime + 2000);
    }
  };

  // Handle retry initialization
  const handleRetryInitialization = () => {
    setInitError(null);
    setCanRetry(false);
    setInitProgress({
      step: 'starting',
      progress: 0,
      message: 'Retrying initialization...',
    });
    
    // Reset animations
    fadeAnim.setValue(0);
    scaleAnim.setValue(0.8);
    progressAnim.setValue(0);
    loadingOpacityAnim.setValue(0);
    
    // Restart initialization
    initializeApp();
  };

  useEffect(() => {
    initializeApp();
  }, []);

  const logoRotation = logoRotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {/* App Logo */}
        <Animated.View
          style={[
            styles.logoContainer,
            {
              transform: [{ rotate: logoRotation }],
            },
          ]}
        >
          <View style={styles.logo}>
            <View style={styles.logoInner}>
              <View style={styles.logoGrid}>
                <View style={[styles.logoCell, styles.logoCell1]} />
                <View style={[styles.logoCell, styles.logoCell2]} />
                <View style={[styles.logoCell, styles.logoCell3]} />
                <View style={[styles.logoCell, styles.logoCell4]} />
              </View>
            </View>
          </View>
        </Animated.View>

        {/* App Name */}
        <Text style={styles.appName}>Multi View</Text>
        <Text style={styles.appSubtitle}>Browse Multiple Views Simultaneously</Text>

        {/* Loading Indicator with Progress */}
        <Animated.View
          style={[
            styles.loadingContainer,
            {
              opacity: loadingOpacityAnim,
            },
          ]}
        >
          <ActivityIndicator
            size="large"
            color={theme.colors.primary}
            style={styles.loadingSpinner}
          />
          
          {/* Progress Bar */}
          <View style={styles.progressBarContainer}>
            <View style={styles.progressBarBackground}>
              <Animated.View
                style={[
                  styles.progressBarFill,
                  {
                    transform: [{
                      scaleX: progressAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, 1],
                      }),
                    }],
                  },
                ]}
              />
            </View>
            <Text style={styles.progressText}>
              {Math.round(initProgress.progress)}%
            </Text>
          </View>
          
          {/* Progress Message */}
          <Text style={styles.loadingText}>{initProgress.message}</Text>
          
          {/* Step Indicator */}
          <Text style={styles.stepText}>
            {initProgress.step.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
          </Text>
          
          {/* Error State and Retry Button */}
          {initError && canRetry && (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>
                Initialization encountered an issue
              </Text>
              <Text style={styles.errorDetails}>
                {initError.message}
              </Text>
              <TouchableOpacity
                style={styles.retryButton}
                onPress={handleRetryInitialization}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Retry initialization"
              >
                <Text style={styles.retryButtonText}>Retry</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.continueButton}
                onPress={navigateToMainApp}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Continue with fallback"
              >
                <Text style={styles.continueButtonText}>Continue Anyway</Text>
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>
      </Animated.View>

      {/* Background Pattern */}
      <View style={styles.backgroundPattern}>
        {Array.from({ length: 20 }, (_, i) => (
          <View
            key={i}
            style={[
              styles.patternDot,
              {
                left: `${(i % 5) * 20 + 10}%`,
                top: `${Math.floor(i / 5) * 20 + 10}%`,
                opacity: 0.1 - (i * 0.005),
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xl,
  },
  logoContainer: {
    marginBottom: theme.spacing.xl,
  },
  logo: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: theme.colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    ...theme.elevation.medium,
  },
  logoInner: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoGrid: {
    width: 40,
    height: 40,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  logoCell: {
    width: 18,
    height: 18,
    margin: 1,
    borderRadius: 3,
  },
  logoCell1: {
    backgroundColor: theme.colors.background,
  },
  logoCell2: {
    backgroundColor: theme.colors.secondary,
  },
  logoCell3: {
    backgroundColor: theme.colors.background,
  },
  logoCell4: {
    backgroundColor: theme.colors.background,
  },
  appName: {
    ...theme.typography.h1,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  appSubtitle: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.xxl,
  },
  loadingContainer: {
    alignItems: 'center',
    marginTop: theme.spacing.xl,
    minHeight: 120,
  },
  loadingSpinner: {
    marginBottom: theme.spacing.md,
  },
  progressBarContainer: {
    width: 200,
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  progressBarBackground: {
    width: '100%',
    height: 4,
    backgroundColor: theme.colors.surface,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: theme.spacing.xs,
  },
  progressBarFill: {
    height: '100%',
    width: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: 2,
    transformOrigin: 'left',
  },
  progressText: {
    ...theme.typography.caption,
    color: theme.colors.primary,
    fontWeight: '600',
    fontSize: 12,
  },
  loadingText: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.xs,
  },
  stepText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    fontSize: 11,
    opacity: 0.8,
  },
  errorContainer: {
    marginTop: theme.spacing.lg,
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
  },
  errorText: {
    ...theme.typography.bodySmall,
    color: theme.colors.error,
    textAlign: 'center',
    marginBottom: theme.spacing.xs,
  },
  errorDetails: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.md,
    fontSize: 11,
  },
  retryButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.sm,
    minWidth: 120,
  },
  retryButtonText: {
    ...theme.typography.button,
    color: theme.colors.text,
    textAlign: 'center',
  },
  continueButton: {
    backgroundColor: 'transparent',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    minWidth: 120,
  },
  continueButtonText: {
    ...theme.typography.button,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  backgroundPattern: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: -1,
  },
  patternDot: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.primary,
  },
});

export default SplashScreen;