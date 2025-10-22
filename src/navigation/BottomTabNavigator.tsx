import React, { useEffect, useState } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Animated, Platform, Dimensions, AccessibilityInfo, StatusBar } from 'react-native';
import { theme } from '../utils/constants';
import { useNavigationManagement, useAppContext } from '../context/AppContext';
import { 
  getScreenDimensions, 
  isLandscape, 
  accessibilityStyles,
  getResponsiveSpacing,
  getResponsiveFontSize 
} from '../utils/styleUtils';
import { 
  getResponsiveTabBarConfig,
  getDeviceType,
  getScreenSize,
  RESPONSIVE_CONSTANTS 
} from '../utils/responsiveUtils';
import { 
  getAccessibilityInfo,
  createSemanticProps,
  announceForScreenReader 
} from '../utils/accessibilityUtils';
import { 
  getEnhancedAccessibilityInfo,
  announceWithContext,
  createEnhancedSemanticProps 
} from '../utils/enhancedAccessibilityUtils';
import { 
  getEnhancedDeviceInfo,
  getContextualSpacing,
  getAccessibleFontSize 
} from '../utils/enhancedResponsiveUtils';

// Import screens and stacks
import { HomeTabStack } from './HomeTabStack';
import { HistoryTabStack } from './HistoryTabStack';
import { PerformanceTabStack } from './PerformanceTabStack';
import { SettingsTabStack } from './SettingsTabStack';

// Import TabIcon and AnimatedTabBar components
import { TabIcon } from './TabIcon';
import { AnimatedTabBar } from './AnimatedTabBar';
import { AnimationPerformanceMonitor } from './AnimationPerformanceMonitor';

const Tab = createBottomTabNavigator();

export const BottomTabNavigator: React.FC = () => {
  const insets = useSafeAreaInsets();
  
  // Simplified version to avoid potential issues
  try {
    const { navigationState, updateActiveTab, getTabBadge } = useNavigationManagement();
  } catch (error) {
    console.warn('Navigation management hook failed, using fallback:', error);
  }
  
  // Accessibility state
  const [accessibilityInfo, setAccessibilityInfo] = useState({
    isReduceMotionEnabled: false,
    isReduceTransparencyEnabled: false,
    isScreenReaderEnabled: false,
    isBoldTextEnabled: false,
  });

  // Enhanced responsive tab bar height calculation with safe area handling
  const getTabBarHeight = () => {
    const responsiveConfig = getResponsiveTabBarConfig();
    const baseHeight = responsiveConfig.height;
    const safeAreaBottom = insets.bottom;
    
    // Additional adjustments for different device types and orientations
    let adjustedHeight = baseHeight;
    
    // Device-specific adjustments
    switch (deviceType) {
      case 'small-phone':
        adjustedHeight = Math.max(baseHeight * 0.85, RESPONSIVE_CONSTANTS.MIN_TOUCH_TARGET);
        break;
      case 'tablet':
        adjustedHeight = baseHeight * 1.15;
        break;
      default:
        adjustedHeight = baseHeight;
    }
    
    // Orientation-specific adjustments
    if (isLandscapeMode) {
      if (screenHeight < RESPONSIVE_CONSTANTS.COMPACT_HEIGHT_THRESHOLD) {
        // Very compact height for landscape on small screens
        adjustedHeight = Math.max(adjustedHeight * 0.8, RESPONSIVE_CONSTANTS.MIN_TOUCH_TARGET);
      }
    }
    
    // Ensure minimum accessibility requirements
    const finalHeight = Math.max(adjustedHeight, RESPONSIVE_CONSTANTS.MIN_TOUCH_TARGET);
    
    return finalHeight + safeAreaBottom;
  };

  // Enhanced animation configuration respecting accessibility preferences
  const getAnimationConfig = () => {
    if (accessibilityInfo.isReduceMotionEnabled) {
      return {
        animation: 'timing' as const,
        config: {
          duration: 0,
          useNativeDriver: true,
        },
      };
    }
    
    return {
      animation: 'timing' as const,
      config: {
        duration: theme.animation.timing.normal,
        useNativeDriver: true,
      },
    };
  };

  // Enhanced content fade animation with accessibility support
  const getContentFadeConfig = () => {
    if (accessibilityInfo.isReduceMotionEnabled) {
      return {
        cardStyleInterpolator: () => ({
          cardStyle: { opacity: 1 },
        }),
      };
    }
    
    return {
      cardStyleInterpolator: ({ current }: { current: Animated.AnimatedAddition }) => ({
        cardStyle: {
          opacity: current.progress.interpolate({
            inputRange: [0, 1],
            outputRange: [0, 1],
          }),
        },
      }),
    };
  };

  // Safe area aware status bar configuration
  const getStatusBarConfig = () => {
    const statusBarHeight = StatusBar.currentHeight || 0;
    const topInset = insets.top;
    
    return {
      statusBarHeight,
      topInset,
      totalTopOffset: Math.max(statusBarHeight, topInset),
    };
  };

  return (
    <>
      <Tab.Navigator
        initialRouteName={navigationState.activeTab}
        tabBar={(props) => (
          <AnimatedTabBar 
            {...props} 
            tabBarHeight={getTabBarHeight()}
            accessibilityInfo={accessibilityInfo}
            deviceType={deviceType}
            screenSize={screenSize}
            isLandscape={isLandscapeMode}
          />
        )}
        screenOptions={({ route }) => ({
          headerShown: false,
          // Enhanced screen transition animations with accessibility support
          transitionSpec: {
            open: getAnimationConfig(),
            close: getAnimationConfig(),
          },
          // Content fade transition with accessibility support
          ...getContentFadeConfig(),
          // Lazy loading for better performance
          lazy: true,
          // Unmount inactive screens to save memory on small devices
          unmountOnBlur: deviceType === 'small-phone',
          // Enhanced accessibility support
          ...createEnhancedSemanticProps('tabpanel', {
            label: `${route.name} section`,
            description: getTabDescription(route.name),
          }),
        })}
        screenListeners={{
          tabPress: (e) => {
            const targetTab = e.target?.split('-')[0];
            if (targetTab && targetTab !== navigationState.activeTab) {
              updateActiveTab(targetTab as any);
              
              // Enhanced screen reader announcements
              if (accessibilityInfo.isScreenReaderEnabled) {
                announceWithContext(
                  `Navigated to ${targetTab} tab. ${getTabDescription(targetTab)}`,
                  'navigation',
                  'assertive'
                );
              }
            }
          },
          // Additional accessibility events
          focus: (e) => {
            const tabName = e.target?.split('-')[0];
            if (accessibilityInfo.isScreenReaderEnabled && tabName) {
              announceWithContext(`${tabName} tab focused`, 'navigation', 'polite');
            }
          },
        }}
      >
        <Tab.Screen 
          name="Home" 
          component={HomeTabStack}
          options={{
            tabBarLabel: getResponsiveTabLabel('Home'),
            tabBarAccessibilityLabel: 'Home tab. Browse websites with multiple views.',
            tabBarAccessibilityHint: 'Double tap to switch to home section',
          }}
        />
        <Tab.Screen 
          name="History" 
          component={HistoryTabStack}
          options={{
            tabBarLabel: getResponsiveTabLabel('History'),
            tabBarAccessibilityLabel: 'History tab. View your browsing history.',
            tabBarAccessibilityHint: 'Double tap to view browsing history',
          }}
        />
        <Tab.Screen 
          name="Performance" 
          component={PerformanceTabStack}
          options={{
            tabBarLabel: getResponsiveTabLabel('Performance'),
            tabBarAccessibilityLabel: 'Performance tab. Monitor system performance and memory usage.',
            tabBarAccessibilityHint: 'Double tap to view performance metrics',
          }}
        />
        <Tab.Screen 
          name="Settings" 
          component={SettingsTabStack}
          options={{
            tabBarLabel: getResponsiveTabLabel('Settings'),
            tabBarAccessibilityLabel: 'Settings tab. Configure app preferences and options.',
            tabBarAccessibilityHint: 'Double tap to open settings',
          }}
        />
      </Tab.Navigator>
      
      {/* Animation Performance Monitor - only shown in debug mode */}
      <AnimationPerformanceMonitor
        enabled={state?.debugSettings?.enableAnimationMonitoring || false}
        showDebugInfo={state?.debugSettings?.showAnimationDebugInfo || false}
      />
    </>
  );

  // Helper function to get responsive tab labels
  function getResponsiveTabLabel(tabName: string): string {
    const responsiveConfig = getResponsiveTabBarConfig();
    
    // Hide labels in compact landscape mode
    if (isLandscapeMode && screenHeight < RESPONSIVE_CONSTANTS.COMPACT_HEIGHT_THRESHOLD) {
      return '';
    }
    
    // Show abbreviated labels on very small screens
    if (deviceType === 'small-phone' && screenWidth < 320) {
      const abbreviations: Record<string, string> = {
        'Home': 'Home',
        'History': 'Hist',
        'Performance': 'Perf',
        'Settings': 'Set',
      };
      return abbreviations[tabName] || tabName;
    }
    
    return responsiveConfig.showLabels ? tabName : '';
  }

  // Helper function to get tab descriptions for screen readers
  function getTabDescription(tabName: string): string {
    const descriptions: Record<string, string> = {
      'Home': 'Browse websites with multiple views and proxy configurations.',
      'History': 'View and search your browsing history with statistics.',
      'Performance': 'Monitor memory usage, WebView performance, and system health.',
      'Settings': 'Configure view count, proxy settings, and app preferences.',
    };
    return descriptions[tabName] || '';
  }
};