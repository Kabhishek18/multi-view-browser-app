import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  Platform,
  AccessibilityInfo,
  PixelRatio,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabIcon } from './TabIcon';
import { theme } from '../utils/constants';
import { useNavigationManagement } from '../context/AppContext';
import { TabName, TabBadgeConfig } from '../utils/types';
import { TabAnimationUtils, TabAnimationPerformance } from '../utils/tabAnimations';
import { 
  getScreenDimensions, 
  isLandscape, 
  getResponsiveSpacing, 
  getResponsiveFontSize,
  accessibilityStyles 
} from '../utils/styleUtils';
import { 
  getEnhancedDeviceInfo,
  getContextualSpacing,
  getAccessibleFontSize,
  getEnhancedTouchTarget,
  ENHANCED_RESPONSIVE_CONSTANTS 
} from '../utils/enhancedResponsiveUtils';
import { 
  createEnhancedAccessibleButtonProps,
  createEnhancedSemanticProps,
  ENHANCED_ACCESSIBILITY_CONSTANTS 
} from '../utils/enhancedAccessibilityUtils';

interface TabBarProps {
  state: any;
  descriptors: any;
  navigation: any;
  tabBarHeight?: number;
  accessibilityInfo?: {
    isReduceMotionEnabled: boolean;
    isReduceTransparencyEnabled: boolean;
    isScreenReaderEnabled: boolean;
    isBoldTextEnabled: boolean;
    isHighContrastEnabled?: boolean;
    isLargeTextEnabled?: boolean;
  };
  deviceType?: string;
  screenSize?: string;
  isLandscape?: boolean;
}

const TAB_NAMES: TabName[] = ['Home', 'History', 'Performance', 'Settings'];

export const AnimatedTabBar: React.FC<TabBarProps> = ({
  state,
  descriptors,
  navigation,
  tabBarHeight = 60,
  accessibilityInfo = {
    isReduceMotionEnabled: false,
    isReduceTransparencyEnabled: false,
    isScreenReaderEnabled: false,
    isBoldTextEnabled: false,
    isHighContrastEnabled: false,
    isLargeTextEnabled: false,
  },
  deviceType = 'medium-phone',
  screenSize = 'medium',
  isLandscape: isLandscapeProp = false,
}) => {
  const insets = useSafeAreaInsets();
  const { navigationState, updateActiveTab, getTabBadge } = useNavigationManagement();
  const { width: screenWidth, height: screenHeight } = getScreenDimensions();
  const isLandscapeMode = isLandscapeProp || isLandscape();
  const [isReduceMotionEnabled, setIsReduceMotionEnabled] = useState(accessibilityInfo.isReduceMotionEnabled);
  
  // Animation refs
  const indicatorAnim = useRef(new Animated.Value(0)).current;
  const tabPressAnimations = useRef(
    TAB_NAMES.map(() => new Animated.Value(1))
  ).current;

  // Responsive calculations
  const tabWidth = screenWidth / TAB_NAMES.length;
  const activeTabIndex = state.index;
  const pixelRatio = PixelRatio.get();
  
  // Update accessibility state when props change
  useEffect(() => {
    setIsReduceMotionEnabled(accessibilityInfo.isReduceMotionEnabled);
  }, [accessibilityInfo.isReduceMotionEnabled]);

  // Enhanced responsive styling calculations
  const getResponsiveTabBarStyles = () => {
    const baseHeight = tabBarHeight - insets.bottom;
    const responsiveSpacing = getResponsiveSpacing('sm');
    const responsiveFontSize = getResponsiveFontSize('caption');
    
    // Enhanced spacing for different device types
    let horizontalPadding = responsiveSpacing;
    let verticalPadding = getResponsiveSpacing('xs');
    
    // Device-specific adjustments
    switch (deviceType) {
      case 'small-phone':
        horizontalPadding = Math.max(responsiveSpacing * 0.75, theme.spacing.xs);
        verticalPadding = Math.max(verticalPadding * 0.75, theme.spacing.xs);
        break;
      case 'tablet':
        horizontalPadding = responsiveSpacing * 1.25;
        verticalPadding = verticalPadding * 1.25;
        break;
    }
    
    // Orientation-specific adjustments
    if (isLandscapeMode && screenHeight < 500) {
      verticalPadding = Math.max(verticalPadding * 0.5, theme.spacing.xs);
    }
    
    return {
      height: baseHeight,
      paddingHorizontal: horizontalPadding,
      paddingVertical: verticalPadding,
      paddingBottom: insets.bottom,
      fontSize: accessibilityInfo.isBoldTextEnabled ? responsiveFontSize * 1.1 : responsiveFontSize,
    };
  };

  const responsiveStyles = getResponsiveTabBarStyles();

  // Enhanced safe area calculations
  const getSafeAreaStyles = () => {
    const safeAreaBottom = Math.max(insets.bottom, 0);
    const safeAreaLeft = Math.max(insets.left, 0);
    const safeAreaRight = Math.max(insets.right, 0);
    
    return {
      paddingBottom: safeAreaBottom,
      paddingLeft: safeAreaLeft,
      paddingRight: safeAreaRight,
      // Ensure content doesn't overlap with system UI
      marginBottom: Platform.OS === 'ios' && safeAreaBottom === 0 ? theme.spacing.xs : 0,
    };
  };

  const safeAreaStyles = getSafeAreaStyles();

  // Animate indicator to active tab position
  useEffect(() => {
    const animationId = `tab-indicator-${activeTabIndex}`;
    TabAnimationPerformance.startAnimation(animationId);
    
    // Respect reduced motion preference
    const animationConfig = isReduceMotionEnabled 
      ? { duration: 0, useNativeDriver: true }
      : undefined;
    
    TabAnimationUtils.createIndicatorAnimation(
      indicatorAnim,
      activeTabIndex * tabWidth,
      animationConfig
    ).start(() => {
      TabAnimationPerformance.endAnimation(animationId);
    });
  }, [activeTabIndex, tabWidth, indicatorAnim, isReduceMotionEnabled]);

  const handleTabPress = (index: number, routeName: string) => {
    // Animate tab press (respect reduced motion)
    const pressAnim = tabPressAnimations[index];
    const animationId = `tab-press-${routeName}`;
    
    TabAnimationPerformance.startAnimation(animationId);
    
    const animationConfig = isReduceMotionEnabled 
      ? { duration: 0, useNativeDriver: true }
      : undefined;
    
    TabAnimationUtils.createTabPressAnimation(pressAnim, animationConfig).start(() => {
      TabAnimationPerformance.endAnimation(animationId);
    });

    // Update navigation
    if (routeName !== navigationState.activeTab) {
      updateActiveTab(routeName as TabName);
    }
    
    // Navigate to tab
    const event = navigation.emit({
      type: 'tabPress',
      target: state.routes[index].key,
      canPreventDefault: true,
    });

    if (!event.defaultPrevented) {
      navigation.navigate(routeName);
    }
  };

  return (
    <View 
      style={[
        styles.tabBar,
        {
          height: responsiveStyles.height + safeAreaStyles.paddingBottom,
          paddingHorizontal: responsiveStyles.paddingHorizontal,
          paddingVertical: responsiveStyles.paddingVertical,
          ...safeAreaStyles,
          // Enhanced contrast for accessibility
          backgroundColor: accessibilityInfo.isReduceTransparencyEnabled 
            ? theme.colors.surface 
            : theme.colors.surface,
          borderTopColor: accessibilityInfo.isReduceTransparencyEnabled 
            ? theme.colors.text 
            : theme.colors.border,
          borderTopWidth: accessibilityInfo.isReduceTransparencyEnabled ? 2 : 1,
        }
      ]}
      {...createEnhancedSemanticProps('tablist', {
        label: `Bottom navigation with ${TAB_NAMES.length} tabs`,
        description: 'Swipe left or right to navigate between tabs',
        setSize: TAB_NAMES.length,
      })}
      {...(accessibilityInfo.isScreenReaderEnabled && {
        accessibilityElementsHidden: false,
        importantForAccessibility: 'yes',
      })}
    >
      {/* Enhanced animated indicator with accessibility support */}
      <Animated.View
        style={[
          styles.indicator,
          {
            width: tabWidth,
            transform: [{ translateX: indicatorAnim }],
            backgroundColor: theme.colors.primary,
            height: accessibilityInfo.isReduceTransparencyEnabled ? 4 : 3,
            // Enhanced visibility for accessibility
            shadowColor: theme.colors.primary,
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: accessibilityInfo.isReduceTransparencyEnabled ? 0.8 : 0.3,
            shadowRadius: 2,
            elevation: accessibilityInfo.isReduceTransparencyEnabled ? 4 : 2,
          },
        ]}
        accessible={false}
        importantForAccessibility="no"
      />
      
      {/* Tab buttons */}
      {state.routes.map((route: any, index: number) => {
        const { options } = descriptors[route.key];
        const label = options.tabBarLabel || route.name;
        const accessibilityLabel = options.tabBarAccessibilityLabel || `${label} tab`;
        const isFocused = state.index === index;
        const badge = getTabBadge(route.name as TabName);

        // Enhanced responsive icon size calculation
        const getResponsiveIconSize = () => {
          let baseSize = 24;
          
          // Device-specific sizing
          switch (deviceType) {
            case 'small-phone':
              baseSize = 20;
              break;
            case 'tablet':
              baseSize = 28;
              break;
            default:
              baseSize = 24;
          }
          
          // Orientation adjustments
          if (isLandscapeMode && screenHeight < 500) {
            baseSize = Math.max(baseSize * 0.85, 18);
          }
          
          // Accessibility adjustments
          if (accessibilityInfo.isBoldTextEnabled) {
            baseSize = Math.min(baseSize * 1.1, 32);
          }
          
          return baseSize;
        };
        
        const iconSize = getResponsiveIconSize();
        
        return (
          <Animated.View
            key={route.key}
            style={[
              styles.tabContainer,
              {
                transform: isReduceMotionEnabled 
                  ? [{ scale: 1 }] 
                  : [{ scale: tabPressAnimations[index] }],
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.tab,
                accessibilityStyles.minTouchTarget,
                isFocused && styles.activeTab,
                {
                  paddingVertical: responsiveStyles.paddingVertical,
                  paddingHorizontal: getResponsiveSpacing('xs'),
                  // Enhanced touch target for accessibility
                  minWidth: Math.max(tabWidth * 0.8, ENHANCED_ACCESSIBILITY_CONSTANTS.MIN_TOUCH_TARGET_SIZE),
                  minHeight: ENHANCED_ACCESSIBILITY_CONSTANTS.MIN_TOUCH_TARGET_SIZE,
                  // Enhanced visual feedback
                  borderRadius: theme.borderRadius.xs,
                  // High contrast mode support
                  ...(accessibilityInfo.isReduceTransparencyEnabled && {
                    borderWidth: isFocused ? 2 : 1,
                    borderColor: isFocused ? theme.colors.primary : theme.colors.border,
                  }),
                },
              ]}
              onPress={() => handleTabPress(index, route.name)}
              activeOpacity={accessibilityInfo.isReduceMotionEnabled ? 1 : 0.7}
              {...createEnhancedAccessibleButtonProps(accessibilityLabel, {
                role: 'tab',
                state: { 
                  selected: isFocused,
                  disabled: false,
                },
                context: 'tab-navigation',
                badge: badge.show ? {
                  count: badge.count,
                  type: badge.type,
                } : undefined,
              })}
              {...createEnhancedSemanticProps('tab', {
                label: accessibilityLabel,
                setSize: TAB_NAMES.length,
                positionInSet: index + 1,
                selected: isFocused,
              })}
              // Enhanced focus handling for keyboard navigation
              accessibilityElementsHidden={false}
              importantForAccessibility="yes"
            >
              <TabIcon
                routeName={route.name}
                focused={isFocused}
                color={isFocused ? theme.colors.primary : theme.colors.textSecondary}
                size={iconSize}
                badge={badge}
              />
              
              <Animated.Text
                style={[
                  styles.tabLabel,
                  {
                    color: isFocused ? theme.colors.primary : theme.colors.textSecondary,
                    opacity: isFocused ? 1 : 0.8,
                    fontSize: responsiveStyles.fontSize,
                    fontWeight: accessibilityInfo.isBoldTextEnabled ? 'bold' : '500',
                    // Enhanced spacing for different screen sizes
                    marginTop: deviceType === 'small-phone' ? 2 : 4,
                    // Ensure proper contrast
                    textShadowColor: accessibilityInfo.isReduceTransparencyEnabled 
                      ? 'transparent' 
                      : 'rgba(0, 0, 0, 0.1)',
                    textShadowOffset: { width: 0, height: 1 },
                    textShadowRadius: 1,
                  },
                ]}
                accessible={false}
                importantForAccessibility="no"
                numberOfLines={1}
                adjustsFontSizeToFit={true}
                minimumFontScale={0.8}
                allowFontScaling={true}
              >
                {getTabLabelText(label, isLandscapeMode, screenHeight, deviceType)}
              </Animated.Text>
            </TouchableOpacity>
          </Animated.View>
        );
      })}
    </View>
  );

  // Helper function to determine tab label text based on responsive conditions
  function getTabLabelText(
    label: string, 
    isLandscape: boolean, 
    screenHeight: number, 
    deviceType: string
  ): string {
    // Hide labels in compact landscape mode
    if (isLandscape && screenHeight < 500) {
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
      return abbreviations[label] || label;
    }
    
    return label;
  }
};

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderTopColor: theme.colors.border,
    borderTopWidth: PixelRatio.roundToNearestPixel(1),
    position: 'relative',
    ...theme.elevation.medium,
    // Enhanced shadow for better depth perception
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 6,
  },
  indicator: {
    position: 'absolute',
    top: 0,
    borderRadius: 2,
    // Enhanced indicator visibility for accessibility
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.4,
    shadowRadius: 2,
    elevation: 3,
  },
  tabContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.borderRadius.xs,
    // Enhanced minimum touch target size for accessibility
    minWidth: Platform.OS === 'ios' ? 44 : 48,
    minHeight: Platform.OS === 'ios' ? 44 : 48,
    // Add subtle background for better visual feedback
    backgroundColor: 'transparent',
    // Ensure proper spacing
    marginHorizontal: 2,
  },
  activeTab: {
    backgroundColor: Platform.OS === 'ios' 
      ? 'rgba(187, 134, 252, 0.15)' 
      : 'rgba(187, 134, 252, 0.12)',
    // Enhanced border for better visual indication and accessibility
    borderWidth: PixelRatio.roundToNearestPixel(1.5),
    borderColor: 'rgba(187, 134, 252, 0.4)',
    // Add subtle shadow for depth
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  tabLabel: {
    fontWeight: '500',
    textAlign: 'center',
    // Enhanced text shadow for better readability
    textShadowColor: 'rgba(0, 0, 0, 0.15)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
    // Prevent text from being cut off
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
});