import { Dimensions, Platform, PixelRatio } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from './constants';

// Device type detection
export const getDeviceType = () => {
  const { width, height } = Dimensions.get('window');
  const aspectRatio = height / width;
  
  // Detect device type based on screen dimensions
  if (Platform.OS === 'ios') {
    if (width >= 768) return 'tablet';
    if (width >= 414) return 'large-phone';
    if (width >= 375) return 'medium-phone';
    return 'small-phone';
  } else {
    // Android device detection
    if (width >= 600) return 'tablet';
    if (width >= 360) return 'large-phone';
    return 'small-phone';
  }
};

// Orientation detection
export const getOrientation = () => {
  const { width, height } = Dimensions.get('window');
  return width > height ? 'landscape' : 'portrait';
};

// Screen size categories
export const getScreenSize = () => {
  const { width } = Dimensions.get('window');
  
  if (width < theme.breakpoints.small) return 'small';
  if (width < theme.breakpoints.medium) return 'medium';
  if (width < theme.breakpoints.large) return 'large';
  return 'xlarge';
};

// Responsive spacing calculator
export const getResponsiveSpacing = (
  baseSpacing: keyof typeof theme.spacing,
  scaleFactor?: number
) => {
  const deviceType = getDeviceType();
  const baseValue = theme.spacing[baseSpacing];
  const factor = scaleFactor || 1;
  
  switch (deviceType) {
    case 'small-phone':
      return Math.max(baseValue * 0.8 * factor, theme.spacing.xs);
    case 'tablet':
      return baseValue * 1.2 * factor;
    default:
      return baseValue * factor;
  }
};

// Responsive font size calculator
export const getResponsiveFontSize = (
  baseFontSize: keyof typeof theme.typography,
  scaleFactor?: number
) => {
  const deviceType = getDeviceType();
  const baseValue = theme.typography[baseFontSize].fontSize;
  const factor = scaleFactor || 1;
  const fontScale = PixelRatio.getFontScale();
  
  let responsiveSize = baseValue;
  
  switch (deviceType) {
    case 'small-phone':
      responsiveSize = baseValue * 0.9;
      break;
    case 'tablet':
      responsiveSize = baseValue * 1.1;
      break;
    default:
      responsiveSize = baseValue;
  }
  
  // Apply font scale and custom factor
  responsiveSize = responsiveSize * Math.min(fontScale, 1.3) * factor;
  
  // Ensure minimum readable size
  return Math.max(responsiveSize, 12);
};

// Responsive icon size calculator
export const getResponsiveIconSize = (baseSize: number) => {
  const deviceType = getDeviceType();
  
  switch (deviceType) {
    case 'small-phone':
      return Math.max(baseSize * 0.85, 16);
    case 'tablet':
      return baseSize * 1.15;
    default:
      return baseSize;
  }
};

// Grid layout calculator
export const getResponsiveGridLayout = (itemCount: number, minItemWidth: number = 150) => {
  const { width } = Dimensions.get('window');
  const availableWidth = width - (theme.spacing.md * 2); // Account for padding
  
  const columns = Math.floor(availableWidth / minItemWidth);
  const actualColumns = Math.max(1, Math.min(columns, itemCount));
  const itemWidth = (availableWidth - (theme.spacing.sm * (actualColumns - 1))) / actualColumns;
  
  return {
    columns: actualColumns,
    itemWidth,
    spacing: theme.spacing.sm,
  };
};

// Safe area aware dimensions
export const getSafeAreaDimensions = () => {
  const { width, height } = Dimensions.get('window');
  const insets = useSafeAreaInsets();
  
  return {
    width,
    height,
    safeWidth: width,
    safeHeight: height - insets.top - insets.bottom,
    insets,
  };
};

// Responsive border radius
export const getResponsiveBorderRadius = (
  baseRadius: keyof typeof theme.borderRadius
) => {
  const deviceType = getDeviceType();
  const baseValue = theme.borderRadius[baseRadius];
  
  switch (deviceType) {
    case 'small-phone':
      return Math.max(baseValue * 0.8, 2);
    case 'tablet':
      return baseValue * 1.2;
    default:
      return baseValue;
  }
};

// Responsive elevation/shadow
export const getResponsiveElevation = (
  baseElevation: keyof typeof theme.elevation
) => {
  const deviceType = getDeviceType();
  const baseStyle = theme.elevation[baseElevation];
  
  if (deviceType === 'tablet') {
    return {
      ...baseStyle,
      shadowRadius: (baseStyle.shadowRadius || 0) * 1.2,
      elevation: (baseStyle.elevation || 0) * 1.2,
    };
  }
  
  return baseStyle;
};

// Responsive layout styles
export const createResponsiveStyles = () => {
  const deviceType = getDeviceType();
  const orientation = getOrientation();
  const screenSize = getScreenSize();
  
  return {
    container: {
      paddingHorizontal: getResponsiveSpacing('md'),
      paddingVertical: getResponsiveSpacing('sm'),
    },
    card: {
      borderRadius: getResponsiveBorderRadius('md'),
      padding: getResponsiveSpacing('md'),
      ...getResponsiveElevation('low'),
    },
    button: {
      paddingHorizontal: getResponsiveSpacing('md'),
      paddingVertical: getResponsiveSpacing('sm'),
      borderRadius: getResponsiveBorderRadius('sm'),
      minHeight: deviceType === 'small-phone' ? 40 : 44,
    },
    text: {
      fontSize: getResponsiveFontSize('body'),
      lineHeight: getResponsiveFontSize('body') * 1.4,
    },
    heading: {
      fontSize: getResponsiveFontSize('h2'),
      lineHeight: getResponsiveFontSize('h2') * 1.2,
    },
    // Layout specific styles
    isSmallScreen: screenSize === 'small',
    isLandscape: orientation === 'landscape',
    isTablet: deviceType === 'tablet',
  };
};

// Responsive tab bar configuration
export const getResponsiveTabBarConfig = () => {
  const deviceType = getDeviceType();
  const orientation = getOrientation();
  const { height } = Dimensions.get('window');
  
  const baseHeight = 60;
  let tabBarHeight = baseHeight;
  let showLabels = true;
  let iconSize = 24;
  
  // Adjust for device type
  switch (deviceType) {
    case 'small-phone':
      tabBarHeight = 50;
      iconSize = 20;
      if (orientation === 'landscape' && height < 500) {
        showLabels = false;
        tabBarHeight = 44;
      }
      break;
    case 'tablet':
      tabBarHeight = 70;
      iconSize = 28;
      break;
  }
  
  return {
    height: tabBarHeight,
    showLabels,
    iconSize,
    fontSize: getResponsiveFontSize('caption'),
    padding: getResponsiveSpacing('xs'),
  };
};

// Media query-like utilities
export const useResponsiveValue = <T>(values: {
  small?: T;
  medium?: T;
  large?: T;
  xlarge?: T;
  default: T;
}): T => {
  const screenSize = getScreenSize();
  
  switch (screenSize) {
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

// Responsive breakpoint utilities
export const isScreenSize = (size: 'small' | 'medium' | 'large' | 'xlarge') => {
  return getScreenSize() === size;
};

export const isMinScreenSize = (size: 'small' | 'medium' | 'large' | 'xlarge') => {
  const currentSize = getScreenSize();
  const sizes = ['small', 'medium', 'large', 'xlarge'];
  const currentIndex = sizes.indexOf(currentSize);
  const targetIndex = sizes.indexOf(size);
  
  return currentIndex >= targetIndex;
};

export const isMaxScreenSize = (size: 'small' | 'medium' | 'large' | 'xlarge') => {
  const currentSize = getScreenSize();
  const sizes = ['small', 'medium', 'large', 'xlarge'];
  const currentIndex = sizes.indexOf(currentSize);
  const targetIndex = sizes.indexOf(size);
  
  return currentIndex <= targetIndex;
};

// Export responsive constants
export const RESPONSIVE_CONSTANTS = {
  MIN_TOUCH_TARGET: Platform.OS === 'ios' ? 44 : 48,
  COMPACT_HEIGHT_THRESHOLD: 500,
  TABLET_WIDTH_THRESHOLD: 768,
  LARGE_PHONE_WIDTH_THRESHOLD: 414,
  MEDIUM_PHONE_WIDTH_THRESHOLD: 375,
};