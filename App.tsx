import React, { useState, useEffect, useCallback } from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createStackNavigator, CardStyleInterpolators} from '@react-navigation/stack';
import {StatusBar, View, StyleSheet, Alert, Text, BackHandler} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {theme} from './src/utils/constants';

// Import screens
import {SplashScreen} from './src/screens';

// Import navigation
import {BottomTabNavigator} from './src/navigation';
import {SimpleBottomTabNavigator} from './src/navigation/SimpleBottomTabNavigator';

// Import context providers
import {AppProvider} from './src/context/AppContext';
import {ToastProvider} from './src/context/ToastContext';

// Import error boundary
import {ErrorBoundary} from './src/components';

// Import initialization service
import {AppInitializationService} from './src/services';

const Stack = createStackNavigator();

// App initialization states
type AppInitState = 'initializing' | 'ready' | 'error' | 'fallback';

interface AppInitResult {
  state: AppInitState;
  error?: Error;
  fallbackReason?: string;
}

const App: React.FC = () => {
  const [initResult, setInitResult] = useState<AppInitResult>({ state: 'initializing' });
  const [isNavigationReady, setIsNavigationReady] = useState(false);

  // Handle global errors from ErrorBoundary
  const handleGlobalError = useCallback((error: Error, errorInfo: React.ErrorInfo) => {
    console.error('Global error caught by ErrorBoundary:', error, errorInfo);
    
    // In production, you might want to send this to a crash reporting service
    if (__DEV__) {
      Alert.alert(
        'Development Error',
        `${error.name}: ${error.message}`,
        [{ text: 'OK' }]
      );
    }
  }, []);

  // Handle app initialization with comprehensive error handling
  const handleAppInitialization = useCallback(async (): Promise<AppInitResult> => {
    try {
      console.log('Starting app initialization...');
      
      // Initialize app services with progress tracking
      await AppInitializationService.initialize({
        onProgress: (progress) => {
          console.log(`Initialization progress: ${progress.step} - ${progress.progress}% - ${progress.message}`);
        },
        onComplete: (config) => {
          console.log('App initialization completed successfully with config:', config);
        },
        onError: (error) => {
          console.error('App initialization service reported error:', error);
        },
      });

      // Perform post-initialization tasks in the background
      AppInitializationService.performPostInitialization().catch(error => {
        console.warn('Post-initialization tasks failed (non-critical):', error);
        // Don't block the app from starting
      });

      return { state: 'ready' };

    } catch (error) {
      console.error('App initialization failed:', error);
      
      // Determine if we can continue with fallback mode
      const canUseFallback = await checkFallbackCapabilities();
      
      if (canUseFallback) {
        console.log('Continuing with fallback mode...');
        return { 
          state: 'fallback', 
          error: error instanceof Error ? error : new Error('Unknown initialization error'),
          fallbackReason: 'Service initialization failed, using default configuration'
        };
      } else {
        return { 
          state: 'error', 
          error: error instanceof Error ? error : new Error('Critical initialization failure')
        };
      }
    }
  }, []);

  // Check if app can run in fallback mode
  const checkFallbackCapabilities = async (): Promise<boolean> => {
    try {
      // Check if critical dependencies are available
      const AsyncStorage = require('@react-native-async-storage/async-storage');
      const WebView = require('react-native-webview');
      
      // Test basic functionality
      if (AsyncStorage && WebView) {
        console.log('Fallback capabilities verified - app can continue with basic functionality');
        return true;
      }
      
      console.error('Critical dependencies missing - cannot continue');
      return false;
      
    } catch (error) {
      console.error('Fallback capability check failed:', error);
      return false;
    }
  };

  // Handle navigation ready state
  const handleNavigationReady = useCallback(() => {
    console.log('Navigation container is ready');
    setIsNavigationReady(true);
  }, []);

  // Handle navigation state changes with error recovery
  const handleNavigationStateChange = useCallback((state: any) => {
    if (__DEV__) {
      console.log('Navigation state changed:', state);
    }
    
    // Add navigation error recovery logic if needed
    try {
      // Validate navigation state
      if (state && state.routes && state.routes.length === 0) {
        console.warn('Navigation state appears invalid, attempting recovery...');
        // Could implement navigation recovery logic here
      }
    } catch (error) {
      console.error('Navigation state change error:', error);
    }
  }, []);

  // Handle hardware back button on Android
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      // Let navigation handle back button by default
      return false;
    });

    return () => backHandler.remove();
  }, []);

  // Initialize app on mount
  useEffect(() => {
    let isMounted = true;

    const initializeApp = async () => {
      try {
        const result = await handleAppInitialization();
        
        if (isMounted) {
          setInitResult(result);
        }
      } catch (error) {
        console.error('App initialization wrapper failed:', error);
        
        if (isMounted) {
          setInitResult({ 
            state: 'error', 
            error: error instanceof Error ? error : new Error('Initialization wrapper failed')
          });
        }
      }
    };

    initializeApp();

    return () => {
      isMounted = false;
    };
  }, [handleAppInitialization]);

  // Render based on initialization state
  const renderApp = () => {
    switch (initResult.state) {
      case 'initializing':
        // Show splash screen during initialization
        return (
          <Stack.Navigator
            initialRouteName="Splash"
            screenOptions={{
              headerShown: false,
              cardStyleInterpolator: CardStyleInterpolators.forFadeFromCenter,
              gestureEnabled: false, // Disable gestures during initialization
            }}
          >
            <Stack.Screen 
              name="Splash" 
              component={SplashScreen}
              options={{
                animationTypeForReplace: 'push',
              }}
            />
            <Stack.Screen 
              name="Main" 
              component={BottomTabNavigator}
              options={{
                animationTypeForReplace: 'push',
              }}
            />
          </Stack.Navigator>
        );

      case 'ready':
      case 'fallback':
        // Show main app navigation with bottom tabs
        return <SimpleBottomTabNavigator />;

      case 'error':
        // Show error screen with recovery options
        return (
          <View style={styles.errorContainer}>
            <Text style={styles.errorTitle}>App Initialization Failed</Text>
            <Text style={styles.errorMessage}>
              {initResult.error?.message || 'Unknown error occurred during startup'}
            </Text>
            <Text style={styles.errorSubtext}>
              Please restart the app. If the problem persists, try reinstalling the app.
            </Text>
            {__DEV__ && initResult.error && (
              <View style={styles.debugContainer}>
                <Text style={styles.debugTitle}>Debug Information</Text>
                <Text style={styles.debugText}>
                  {initResult.error.stack || initResult.error.message}
                </Text>
              </View>
            )}
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <SafeAreaProvider>
      <ErrorBoundary onError={handleGlobalError}>
        <AppProvider>
          <ToastProvider>
            <View style={styles.container}>
              <StatusBar 
                barStyle="light-content" 
                backgroundColor={theme.colors.background}
                translucent={false}
              />
              <NavigationContainer
                theme={{
                  dark: true,
                  colors: {
                    primary: theme.colors.primary,
                    background: theme.colors.background,
                    card: theme.colors.surface,
                    text: theme.colors.text,
                    border: theme.colors.border,
                    notification: theme.colors.error,
                  },
                }}
                onReady={handleNavigationReady}
                onStateChange={handleNavigationStateChange}
                fallback={
                  <View style={styles.navigationFallback}>
                    <Text style={styles.navigationFallbackText}>Loading Navigation...</Text>
                  </View>
                }
              >
                {renderApp()}
              </NavigationContainer>
              
              {/* Show fallback warning in development */}
              {initResult.state === 'fallback' && __DEV__ && (
                <View style={styles.fallbackBanner}>
                  <Text style={styles.fallbackText}>
                    Fallback Mode: {initResult.fallbackReason}
                  </Text>
                </View>
              )}
              
              {/* Show initialization error in development */}
              {initResult.error && __DEV__ && (
                <View style={styles.debugBanner}>
                  <Text style={styles.debugText}>
                    Init Warning: {initResult.error.message}
                  </Text>
                </View>
              )}
            </View>
          </ToastProvider>
        </AppProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xl,
    backgroundColor: theme.colors.background,
  },
  errorTitle: {
    ...theme.typography.h1,
    color: theme.colors.error,
    textAlign: 'center',
    marginBottom: theme.spacing.md,
  },
  errorMessage: {
    ...theme.typography.body,
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: theme.spacing.md,
    lineHeight: 24,
  },
  errorSubtext: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.xl,
    lineHeight: 20,
  },
  debugContainer: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginTop: theme.spacing.lg,
    width: '100%',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  debugTitle: {
    ...theme.typography.h3,
    color: theme.colors.warning,
    marginBottom: theme.spacing.sm,
  },
  debugText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontFamily: 'monospace',
    lineHeight: 16,
  },
  navigationFallback: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
  },
  navigationFallbackText: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
  fallbackBanner: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    backgroundColor: theme.colors.warning,
    padding: theme.spacing.xs,
    zIndex: 1000,
  },
  fallbackText: {
    ...theme.typography.caption,
    color: theme.colors.background,
    textAlign: 'center',
    fontSize: 11,
  },
  debugBanner: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.colors.error,
    padding: theme.spacing.xs,
    zIndex: 1000,
  },
});

export default App;