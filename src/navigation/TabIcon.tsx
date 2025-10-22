import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, AccessibilityInfo, PixelRatio } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme } from '../utils/constants';
import { TabAnimationUtils, TabAnimationPerformance } from '../utils/tabAnimations';
import { getScreenDimensions, getResponsiveFontSize } from '../utils/styleUtils';

interface TabBadgeConfig {
  show: boolean;
  count?: number;
  type: 'info' | 'warning' | 'error';
  color: string;
}

interface TabIconProps {
  routeName: string;
  focused: boolean;
  color: string;
  size: number;
  badge?: TabBadgeConfig;
}

// Tab icon mapping
const TAB_ICONS: Record<string, string> = {
  Home: 'home',
  History: 'history',
  Performance: 'speed',
  Settings: 'settings',
};

export const TabIcon: React.FC<TabIconProps> = ({
  routeName,
  focused,
  color,
  size,
  badge,
}) => {
  const iconName = TAB_ICONS[routeName] || 'help';
  const [isReduceMotionEnabled, setIsReduceMotionEnabled] = useState(false);
  const { width: screenWidth } = getScreenDimensions();
  
  // Animation refs
  const iconScaleAnim = useRef(new Animated.Value(1)).current;
  const badgeScaleAnim = useRef(new Animated.Value(0)).current;
  const badgeOpacityAnim = useRef(new Animated.Value(0)).current;
  const badgeCountAnim = useRef(new Animated.Value(0)).current;
  const previousBadgeCount = useRef<number | undefined>(badge?.count);

  // Check for reduced motion preference
  useEffect(() => {
    const checkReduceMotion = async () => {
      try {
        const isEnabled = await AccessibilityInfo.isReduceMotionEnabled();
        setIsReduceMotionEnabled(isEnabled);
      } catch (error) {
        // Fallback for test environment or unsupported platforms
        setIsReduceMotionEnabled(false);
      }
    };
    
    checkReduceMotion();
  }, []);

  // Enhanced responsive badge font size with accessibility support
  const getBadgeFontSize = () => {
    let baseFontSize = getResponsiveFontSize('caption') - 2;
    
    // Device-specific adjustments
    if (screenWidth < theme.breakpoints.small) {
      baseFontSize = Math.max(baseFontSize * 0.9, 8);
    }
    
    // Accessibility adjustments
    if (isReduceMotionEnabled) {
      // Slightly larger for better readability when animations are disabled
      baseFontSize = Math.min(baseFontSize * 1.1, 12);
    }
    
    return Math.max(baseFontSize, 8);
  };
  
  const badgeFontSize = getBadgeFontSize();

  // Icon focus animation (respect reduced motion)
  useEffect(() => {
    const animationId = `icon-focus-${routeName}`;
    TabAnimationPerformance.startAnimation(animationId);
    
    if (isReduceMotionEnabled) {
      iconScaleAnim.setValue(focused ? 1.05 : 1);
      TabAnimationPerformance.endAnimation(animationId);
    } else {
      TabAnimationUtils.createSpringAnimation(iconScaleAnim, focused ? 1.1 : 1, {
        friction: 10,
      }).start(() => {
        TabAnimationPerformance.endAnimation(animationId);
      });
    }
  }, [focused, iconScaleAnim, routeName, isReduceMotionEnabled]);

  // Badge appearance/disappearance animation (respect reduced motion)
  useEffect(() => {
    const animationId = `badge-visibility-${routeName}`;
    TabAnimationPerformance.startAnimation(animationId);
    
    if (isReduceMotionEnabled) {
      badgeScaleAnim.setValue(badge?.show ? 1 : 0);
      badgeOpacityAnim.setValue(badge?.show ? 1 : 0);
      TabAnimationPerformance.endAnimation(animationId);
    } else {
      TabAnimationUtils.createBadgeAnimation(
        badgeScaleAnim,
        badgeOpacityAnim,
        badge?.show || false
      ).start(() => {
        TabAnimationPerformance.endAnimation(animationId);
      });
    }
  }, [badge?.show, badgeScaleAnim, badgeOpacityAnim, routeName, isReduceMotionEnabled]);

  // Badge count change animation (respect reduced motion)
  useEffect(() => {
    if (badge?.count !== undefined && previousBadgeCount.current !== badge.count) {
      const animationId = `badge-count-${routeName}`;
      TabAnimationPerformance.startAnimation(animationId);
      
      if (isReduceMotionEnabled) {
        badgeCountAnim.setValue(1);
        TabAnimationPerformance.endAnimation(animationId);
      } else {
        TabAnimationUtils.createBadgeCountAnimation(badgeCountAnim).start(() => {
          TabAnimationPerformance.endAnimation(animationId);
        });
      }
      
      previousBadgeCount.current = badge.count;
    }
  }, [badge?.count, badgeCountAnim, routeName, isReduceMotionEnabled]);

  // Enhanced accessibility label generation for badge
  const getBadgeAccessibilityLabel = () => {
    if (!badge?.show) return '';
    
    if (badge.count !== undefined) {
      if (badge.count === 0) return 'No notifications';
      if (badge.count === 1) return '1 notification';
      if (badge.count > 99) return 'More than 99 notifications';
      return `${badge.count} notifications`;
    }
    
    // Context-aware descriptions based on tab
    const contextualDescriptions: Record<string, Record<string, string>> = {
      'History': {
        'warning': 'History storage warning',
        'error': 'History sync error',
        'info': 'New history entries available',
      },
      'Performance': {
        'warning': 'Performance warning - high memory usage',
        'error': 'Performance critical - system overloaded',
        'info': 'Performance information available',
      },
      'Settings': {
        'warning': 'Settings require attention',
        'error': 'Settings configuration error',
        'info': 'Settings update available',
      },
    };
    
    const contextual = contextualDescriptions[routeName]?.[badge.type];
    if (contextual) return contextual;
    
    // Fallback descriptions
    switch (badge.type) {
      case 'warning':
        return 'Warning indicator';
      case 'error':
        return 'Error indicator';
      case 'info':
        return 'Information indicator';
      default:
        return 'Notification indicator';
    }
  };

  return (
    <View 
      style={styles.iconContainer}
      accessible={false}
      importantForAccessibility="no"
    >
      <Animated.View
        style={[
          styles.iconWrapper,
          {
            transform: [{ scale: iconScaleAnim }],
          },
        ]}
      >
        <Icon
          name={iconName}
          size={size}
          color={color}
          style={[
            styles.icon,
            focused && styles.iconFocused,
          ]}
          accessible={false}
          importantForAccessibility="no"
        />
      </Animated.View>
      
      {badge?.show && (
        <Animated.View
          style={[
            styles.badge,
            {
              backgroundColor: badge.color,
              transform: [{ scale: badgeScaleAnim }],
              opacity: badgeOpacityAnim,
              // Enhanced responsive sizing
              minWidth: screenWidth < theme.breakpoints.small ? 16 : 18,
              minHeight: screenWidth < theme.breakpoints.small ? 16 : 18,
              // Enhanced border for better visibility
              borderWidth: PixelRatio.roundToNearestPixel(2),
              borderColor: theme.colors.surface,
              // Enhanced shadow for better contrast
              shadowColor: badge.color,
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.3,
              shadowRadius: 3,
              elevation: 5,
            },
          ]}
          accessible={true}
          accessibilityRole="text"
          accessibilityLabel={getBadgeAccessibilityLabel()}
          accessibilityLiveRegion="polite"
          accessibilityHint={badge.count ? "Badge showing notification count" : "Badge showing status indicator"}
        >
          {badge.count !== undefined && (
            <Animated.View
              style={[
                styles.badgeTextContainer,
                {
                  transform: isReduceMotionEnabled 
                    ? [{ scale: 1 }]
                    : [
                        {
                          scale: badgeCountAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [1, 1.2],
                          }),
                        },
                      ],
                },
              ]}
            >
              <Text 
                style={[
                  styles.badgeText,
                  { fontSize: badgeFontSize }
                ]}
                accessible={false}
                importantForAccessibility="no"
              >
                {badge.count > 99 ? '99+' : badge.count.toString()}
              </Text>
            </Animated.View>
          )}
          
          {/* Enhanced status indicator for non-count badges */}
          {badge.count === undefined && (
            <Animated.View
              style={[
                styles.statusIndicator,
                {
                  opacity: isReduceMotionEnabled 
                    ? 1 
                    : badgeCountAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.8, 1],
                      }),
                  width: screenWidth < theme.breakpoints.small ? 8 : 10,
                  height: screenWidth < theme.breakpoints.small ? 8 : 10,
                  borderRadius: screenWidth < theme.breakpoints.small ? 4 : 5,
                  backgroundColor: getStatusIndicatorColor(badge.type),
                  // Enhanced shadow for better visibility
                  shadowColor: getStatusIndicatorColor(badge.type),
                  shadowOffset: { width: 0, height: 1 },
                  shadowOpacity: 0.4,
                  shadowRadius: 2,
                  elevation: 3,
                },
              ]}
            />
          )}
        </Animated.View>
      )}
    </View>
  );

  // Helper function to get status indicator color
  function getStatusIndicatorColor(type: string): string {
    switch (type) {
      case 'warning':
        return theme.colors.warning;
      case 'error':
        return theme.colors.error;
      case 'info':
        return theme.colors.secondary;
      default:
        return theme.colors.primary;
    }
  }
};

const styles = StyleSheet.create({
  iconContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
  },
  iconWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    textAlign: 'center',
    // Ensure icon has proper contrast
    textShadowColor: 'rgba(0, 0, 0, 0.1)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },
  iconFocused: {
    // Icon gets scaled via animation, no additional styling needed
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: PixelRatio.roundToNearestPixel(2),
    borderColor: theme.colors.surface,
    // Enhanced shadow for better visibility and accessibility
    ...theme.elevation.medium,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 4,
  },
  badgeTextContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 12,
    minHeight: 12,
  },
  badgeText: {
    color: theme.colors.text,
    fontWeight: 'bold',
    lineHeight: 12,
    textAlign: 'center',
    // Ensure text has proper contrast
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
    // Prevent text from being cut off
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  statusIndicator: {
    // Enhanced shadow for better visibility and accessibility
    shadowColor: theme.colors.warning,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.4,
    shadowRadius: 2,
    elevation: 3,
    // Ensure proper contrast
    borderWidth: PixelRatio.roundToNearestPixel(0.5),
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
});