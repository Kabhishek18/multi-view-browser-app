import { Dimensions, Platform, PixelRatio, StatusBar } from 'react-native';
// Note: useSafeAreaInsets should be used within React components, not utility functions
import { theme } from './constants';
import { getDeviceType, getScreenSize } from './responsiveUtils';

// Enhanced device detection with more granular categories
export const getEnhancedDeviceInfo = () => {
  const { width, height } = Dimensions.get('window');
  const { width: screenWidth, height: screenHeight } = Dimensions.get('screen');
  const pixelRatio = PixelRatio.get();
  const fontScale = PixelRatio.getFontScale();
  
  // Detect device category
  const deviceCategory = getDeviceCategory(width, height);
  
  // Detect orientation with more precision
  const orientation = getDetailedOrientation(width, height);
  
  // Calculate effective screen dimensions
  const effectiveWidth = width;
  const effectiveHeight = height - (StatusBar.currentHeight || 0);
  
  return {
    width,
    height,
    screenWidth,
    screenHeight,
    effectiveWidth,
    effectiveHeight,
    pixelRatio,
    fontScale,
    deviceCategory,
    orientation,
    isSmallScreen: width < theme.breakpoints.small,
    isMediumScreen: width >= theme.breakpoints.small && width < theme.breakpoints.medium,
    isLargeScreen: width >= theme.breakpoints.medium && width < theme.breakpoints.large,
    isXLargeScreen: width >= theme.breakpoints.large,
    aspectRatio: height / width,
  };
};

// Enhanced device category detection
export const getDeviceCategory = (width: number, height: number) => {
  const minDimension = Math.min(width, height);
  const maxDimension = Math.max(width, height);
  
  if (Platform.OS === 'ios') {
    // iOS device detection based on screen dimensions
    if (minDimension >= 768) return 'tablet';
    if (minDimension >= 414) return 'large-phone';
    if (minDimension >= 375) return 'medium-phone';
    if (minDimension >= 320) return 'small-phone';
    return 'compact-phone';
  } else {
    // Android device detection
    if (minDimension >= 600) return 'tablet';
    if (minDimension >= 360) return 'large-phone';
    if (minDimension >= 320) return 'medium-phone';
    return 'small-phone';
  }
};

// Detailed orientation detection
export const getDetailedOrientation = (width: number, height: number) => {
  const aspectRatio = height / width;
  
  if (aspectRatio > 1.5) return 'portrait-tall';
  if (aspectRatio > 1.2) return 'portrait';
  if (aspectRatio > 0.8) return 'square';
  if (aspectRatio > 0.6) return 'landscape';
  return 'landscape-wide';
};

// Enhanced safe area calculations
export const getEnhancedSafeAreaDimensions = () => {
  const { width, height } = Dimensions.get('window');
  const insets = useSafeAreaInsets();
  
  // Calculate usable dimensions
  const usableWidth = width - insets.left - insets.right;
  const usableHeight = height - insets.top - insets.bottom;
  
  // Calculate content area (excluding tab bar)
  const tabBarHeight = getResponsiveTabBarHeight(insets);
  const contentHeight = usableHeight - tabBarHeight;
  
  return {
    width,
    height,
    usableWidth,
    usableHeight,
    contentWidth: usableWidth,
    contentHeight,
    insets,
    tabBarHeight,
    statusBarHeight: insets.top,
    homeIndicatorHeight: insets.bottom,
  };
};

// Responsive tab bar height calculation
export const getResponsiveTabBarHeight = (insets?: { top: number; bottom: number; left: number; right: number }) => {
  const deviceInfo = getEnhancedDeviceInfo();
  const safeAreaInsets = insets || { top: 0, bottom: 0, left: 0, right: 0 };
  
  let baseHeight = 60;
  
  // Device-specific adjustments
  switch (deviceInfo.deviceCategory) {
    case 'compact-phone':
    case 'small-phone':
      baseHeight = 50;
      break;
    case 'tablet':
      baseHeight = 70;
      break;
    default:
      baseHeight = 60;
  }
  
  // Orientation adjustments
  if (deviceInfo.orientation.includes('landscape') && deviceInfo.height < 500) {
    baseHeight = Math.max(baseHeight * 0.8, 44);
  }
  
  return baseHeight + safeAreaInsets.bottom;
};

// Enhanced responsive spacing with context awareness
export const getContextualSpacing = (
  baseSpacing: keyof typeof theme.spacing,
  context: 'tab-bar' | 'content' | 'modal' | 'card' = 'content'
) => {
  const deviceInfo = getEnhancedDeviceInfo();
  const baseValue = theme.spacing[baseSpacing];
  
  let multiplier = 1;
  
  // Device-based multipliers
  switch (deviceInfo.deviceCategory) {
    case 'compact-phone':
      multiplier = 0.7;
      break;
    case 'small-phone':
      multiplier = 0.8;
      break;
    case 'tablet':
      multiplier = 1.3;
      break;
    default:
      multiplier = 1;
  }
  
  // Context-based adjustments
  switch (context) {
    case 'tab-bar':
      if (deviceInfo.orientation.includes('landscape') && deviceInfo.height < 500) {
        multiplier *= 0.7;
      }
      break;
    case 'modal':
      multiplier *= 1.2;
      break;
    case 'card':
      if (deviceInfo.isSmallScreen) {
        multiplier *= 0.9;
      }
      break;
  }
  
  return Math.max(baseValue * multiplier, theme.spacing.xs);
};

// Enhanced font size calculation with accessibility support
export const getAccessibleFontSize = (
  baseFontSize: keyof typeof theme.typography,
  options: {
    isBoldTextEnabled?: boolean;
    isLargeTextEnabled?: boolean;
    context?: 'tab-label' | 'badge' | 'content' | 'heading';
  } = {}
) => {
  const deviceInfo = getEnhancedDeviceInfo();
  const baseValue = theme.typography[baseFontSize].fontSize;
  const { isBoldTextEnabled = false, isLargeTextEnabled = false, context = 'content' } = options;
  
  let fontSize = baseValue;
  
  // Device-based adjustments
  switch (deviceInfo.deviceCategory) {
    case 'compact-phone':
    case 'small-phone':
      fontSize *= 0.9;
      break;
    case 'tablet':
      fontSize *= 1.1;
      break;
  }
  
  // Font scale adjustments (respect system settings but cap at reasonable limits)
  const cappedFontScale = Math.min(deviceInfo.fontScale, 1.3);
  fontSize *= cappedFontScale;
  
  // Accessibility adjustments
  if (isBoldTextEnabled) {
    fontSize *= 1.05; // Slightly larger for bold text
  }
  
  if (isLargeTextEnabled) {
    fontSize *= 1.2;
  }
  
  // Context-specific adjustments
  switch (context) {
    case 'tab-label':
      if (deviceInfo.orientation.includes('landscape') && deviceInfo.height < 500) {
        fontSize *= 0.9;
      }
      break;
    case 'badge':
      fontSize = Math.max(fontSize * 0.8, 8);
      break;
  }
  
  // Ensure minimum readable size
  return Math.max(fontSize, 12);
};

// Enhanced touch target calculation
export const getEnhancedTouchTarget = (
  baseSize: number,
  context: 'tab' | 'button' | 'icon' | 'badge' = 'button'
) => {
  const deviceInfo = getEnhancedDeviceInfo();
  const minSize = Platform.OS === 'ios' ? 44 : 48;
  
  let targetSize = Math.max(baseSize, minSize);
  
  // Context-specific adjustments
  switch (context) {
    case 'tab':
      // Tabs need larger touch targets in landscape on small screens
      if (deviceInfo.orientation.includes('landscape') && deviceInfo.isSmallScreen) {
        targetSize = Math.max(targetSize, 40);
      }
      break;
    case 'icon':
      // Icons can be slightly smaller but still accessible
      targetSize = Math.max(baseSize, minSize * 0.9);
      break;
    case 'badge':
      // Badges need minimum size for visibility
      targetSize = Math.max(baseSize, 16);
      break;
  }
  
  return {
    width: targetSize,
    height: targetSize,
    minWidth: targetSize,
    minHeight: targetSize,
  };
};

// Color contrast enhancement for accessibility
export const getEnhancedColors = (
  isHighContrastEnabled: boolean = false,
  isReduceTransparencyEnabled: boolean = false
) => {
  if (!isHighContrastEnabled && !isReduceTransparencyEnabled) {
    return theme.colors;
  }
  
  const enhancedColors = { ...theme.colors };
  
  if (isHighContrastEnabled) {
    // Increase contrast ratios
    enhancedColors.text = '#FFFFFF';
    enhancedColors.textSecondary = '#E0E0E0';
    enhancedColors.background = '#000000';
    enhancedColors.surface = '#1A1A1A';
    enhancedColors.border = '#FFFFFF';
  }
  
  if (isReduceTransparencyEnabled) {
    // Remove transparency and increase opacity
    enhancedColors.overlay = 'rgba(18, 18, 18, 1)';
    enhancedColors.shadow = 'rgba(0, 0, 0, 0.8)';
  }
  
  return enhancedColors;
};

// Layout breakpoint utilities
export const useResponsiveBreakpoint = () => {
  const deviceInfo = getEnhancedDeviceInfo();
  
  return {
    isXS: deviceInfo.width < 320,
    isSM: deviceInfo.width >= 320 && deviceInfo.width < theme.breakpoints.small,
    isMD: deviceInfo.width >= theme.breakpoints.small && deviceInfo.width < theme.breakpoints.medium,
    isLG: deviceInfo.width >= theme.breakpoints.medium && deviceInfo.width < theme.breakpoints.large,
    isXL: deviceInfo.width >= theme.breakpoints.large,
    
    // Orientation breakpoints
    isPortrait: deviceInfo.orientation.includes('portrait'),
    isLandscape: deviceInfo.orientation.includes('landscape'),
    isCompactHeight: deviceInfo.height < 500,
    isTallScreen: deviceInfo.aspectRatio > 2,
    
    // Device type checks
    isPhone: deviceInfo.deviceCategory.includes('phone'),
    isTablet: deviceInfo.deviceCategory === 'tablet',
    isCompact: deviceInfo.deviceCategory.includes('compact'),
  };
};

// Grid layout calculation for responsive design
export const calculateResponsiveGrid = (
  itemCount: number,
  minItemWidth: number = 150,
  maxColumns: number = 4
) => {
  const deviceInfo = getEnhancedDeviceInfo();
  const safeArea = getEnhancedSafeAreaDimensions();
  
  const availableWidth = safeArea.contentWidth - (theme.spacing.md * 2);
  const spacing = getContextualSpacing('sm', 'content');
  
  // Calculate optimal columns
  let columns = Math.floor(availableWidth / minItemWidth);
  columns = Math.max(1, Math.min(columns, maxColumns, itemCount));
  
  // Adjust for device type
  if (deviceInfo.deviceCategory === 'compact-phone') {
    columns = Math.min(columns, 2);
  } else if (deviceInfo.deviceCategory === 'tablet') {
    columns = Math.min(columns + 1, maxColumns);
  }
  
  const itemWidth = (availableWidth - (spacing * (columns - 1))) / columns;
  
  return {
    columns,
    itemWidth: Math.floor(itemWidth),
    spacing,
    containerWidth: availableWidth,
  };
};

// Export enhanced responsive constants
export const ENHANCED_RESPONSIVE_CONSTANTS = {
  MIN_TOUCH_TARGET: Platform.OS === 'ios' ? 44 : 48,
  COMPACT_HEIGHT_THRESHOLD: 500,
  TALL_SCREEN_RATIO: 2.0,
  WIDE_SCREEN_RATIO: 0.6,
  MAX_FONT_SCALE: 1.3,
  MIN_FONT_SIZE: 12,
  MAX_TAB_BAR_HEIGHT: 80,
  MIN_TAB_BAR_HEIGHT: 44,
  ANIMATION_DURATION_MULTIPLIER: {
    REDUCED_MOTION: 0,
    NORMAL: 1,
    ENHANCED: 1.2,
  },
};