import { useState, useEffect } from 'react';
import { Dimensions, AccessibilityInfo } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { 
  getDeviceType, 
  getOrientation, 
  getScreenSize, 
  getResponsiveTabBarConfig,
  RESPONSIVE_CONSTANTS 
} from '../utils/responsiveUtils';
import { getAccessibilityInfo } from '../utils/accessibilityUtils';

interface ResponsiveDesignState {
  // Screen information
  screenWidth: number;
  screenHeight: number;
  deviceType: 'small-phone' | 'medium-phone' | 'large-phone' | 'tablet';
  orientation: 'portrait' | 'landscape';
  screenSize: 'small' | 'medium' | 'large' | 'xlarge';
  
  // Accessibility preferences
  isReduceMotionEnabled: boolean;
  isReduceTransparencyEnabled: boolean;
  isScreenReaderEnabled: boolean;
  isBoldTextEnabled: boolean;
  
  // Responsive configurations
  tabBarConfig: {
    height: number;
    showLabels: boolean;
    iconSize: number;
    fontSize: number;
    padding: number;
  };
  
  // Safe area
  safeAreaInsets: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  };
}

export const useResponsiveDesign = () => {
  const safeAreaInsets = useSafeAreaInsets();
  const [state, setState] = useState<ResponsiveDesignState>(() => {
    const { width, height } = Dimensions.get('window');
    return {
      screenWidth: width,
      screenHeight: height,
      deviceType: getDeviceType(),
      orientation: getOrientation(),
      screenSize: getScreenSize(),
      isReduceMotionEnabled: false,
      isReduceTransparencyEnabled: false,
      isScreenReaderEnabled: false,
      isBoldTextEnabled: false,
      tabBarConfig: getResponsiveTabBarConfig(),
      safeAreaInsets,
    };
  });

  // Update screen dimensions on change
  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setState(prevState => ({
        ...prevState,
        screenWidth: window.width,
        screenHeight: window.height,
        deviceType: getDeviceType(),
        orientation: getOrientation(),
        screenSize: getScreenSize(),
        tabBarConfig: getResponsiveTabBarConfig(),
      }));
    });

    return () => subscription?.remove();
  }, []);

  // Update safe area insets
  useEffect(() => {
    setState(prevState => ({
      ...prevState,
      safeAreaInsets,
    }));
  }, [safeAreaInsets]);

  // Load accessibility preferences
  useEffect(() => {
    const loadAccessibilityInfo = async () => {
      const accessibilityInfo = await getAccessibilityInfo();
      setState(prevState => ({
        ...prevState,
        ...accessibilityInfo,
      }));
    };

    loadAccessibilityInfo();

    // Listen for accessibility changes
    const listeners = [
      AccessibilityInfo.addEventListener('reduceMotionChanged', (isReduceMotionEnabled) => {
        setState(prevState => ({ ...prevState, isReduceMotionEnabled }));
      }),
      AccessibilityInfo.addEventListener('screenReaderChanged', (isScreenReaderEnabled) => {
        setState(prevState => ({ ...prevState, isScreenReaderEnabled }));
      }),
    ];

    return () => {
      listeners.forEach(listener => listener?.remove());
    };
  }, []);

  // Utility functions
  const isSmallScreen = state.screenSize === 'small';
  const isLandscape = state.orientation === 'landscape';
  const isTablet = state.deviceType === 'tablet';
  const isCompactHeight = state.screenHeight < RESPONSIVE_CONSTANTS.COMPACT_HEIGHT_THRESHOLD;

  // Responsive values
  const getResponsiveValue = <T>(values: {
    small?: T;
    medium?: T;
    large?: T;
    xlarge?: T;
    default: T;
  }): T => {
    switch (state.screenSize) {
      case 'small':
        return values.small ?? values.default;
      case 'medium':
        return values.medium ?? values.default;
      case 'large':
        return values.large ?? values.default;
      case 'xlarge':
        return values.xlarge ?? values.default;
      default:
        return values.default;
    }
  };

  // Animation configuration based on accessibility preferences
  const getAnimationConfig = (defaultConfig: any) => {
    if (state.isReduceMotionEnabled) {
      return {
        ...defaultConfig,
        duration: 0,
        useNativeDriver: true,
      };
    }
    return defaultConfig;
  };

  // Touch target size based on accessibility needs
  const getTouchTargetSize = (baseSize?: number) => {
    const minSize = RESPONSIVE_CONSTANTS.MIN_TOUCH_TARGET;
    const size = baseSize || minSize;
    
    if (state.isScreenReaderEnabled || state.deviceType === 'small-phone') {
      return Math.max(size, minSize);
    }
    
    return size;
  };

  // Font size with accessibility scaling
  const getAccessibleFontSize = (baseSize: number) => {
    let size = baseSize;
    
    // Apply device-specific scaling
    if (state.deviceType === 'small-phone') {
      size *= 0.9;
    } else if (state.deviceType === 'tablet') {
      size *= 1.1;
    }
    
    // Apply bold text preference
    if (state.isBoldTextEnabled) {
      size *= 1.05;
    }
    
    return Math.max(size, 12); // Minimum readable size
  };

  return {
    // State
    ...state,
    
    // Computed properties
    isSmallScreen,
    isLandscape,
    isTablet,
    isCompactHeight,
    
    // Utility functions
    getResponsiveValue,
    getAnimationConfig,
    getTouchTargetSize,
    getAccessibleFontSize,
    
    // Breakpoint checks
    isMinScreenSize: (size: 'small' | 'medium' | 'large' | 'xlarge') => {
      const sizes = ['small', 'medium', 'large', 'xlarge'];
      const currentIndex = sizes.indexOf(state.screenSize);
      const targetIndex = sizes.indexOf(size);
      return currentIndex >= targetIndex;
    },
    
    isMaxScreenSize: (size: 'small' | 'medium' | 'large' | 'xlarge') => {
      const sizes = ['small', 'medium', 'large', 'xlarge'];
      const currentIndex = sizes.indexOf(state.screenSize);
      const targetIndex = sizes.indexOf(size);
      return currentIndex <= targetIndex;
    },
  };
};

export default useResponsiveDesign;