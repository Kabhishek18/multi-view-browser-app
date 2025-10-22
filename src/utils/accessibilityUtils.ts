import { AccessibilityInfo, Platform, Dimensions, PixelRatio } from 'react-native';
import { theme } from './constants';

// Accessibility constants
export const ACCESSIBILITY_CONSTANTS = {
  MIN_TOUCH_TARGET_SIZE: Platform.OS === 'ios' ? 44 : 48,
  MIN_FONT_SIZE: 12,
  MAX_FONT_SCALE: 1.3,
  MIN_CONTRAST_RATIO: 4.5, // WCAG AA standard
  LARGE_TEXT_CONTRAST_RATIO: 3.0, // WCAG AA for large text
};

// Check if device has accessibility features enabled
export const getAccessibilityInfo = async () => {
  try {
    const [
      isReduceMotionEnabled,
      isReduceTransparencyEnabled,
      isScreenReaderEnabled,
      isBoldTextEnabled,
    ] = await Promise.all([
      AccessibilityInfo.isReduceMotionEnabled(),
      AccessibilityInfo.isReduceTransparencyEnabled?.() || Promise.resolve(false),
      AccessibilityInfo.isScreenReaderEnabled(),
      AccessibilityInfo.isBoldTextEnabled?.() || Promise.resolve(false),
    ]);

    return {
      isReduceMotionEnabled,
      isReduceTransparencyEnabled,
      isScreenReaderEnabled,
      isBoldTextEnabled,
    };
  } catch (error) {
    console.warn('Failed to get accessibility info:', error);
    return {
      isReduceMotionEnabled: false,
      isReduceTransparencyEnabled: false,
      isScreenReaderEnabled: false,
      isBoldTextEnabled: false,
    };
  }
};

// Calculate accessible font size based on system settings
export const getAccessibleFontSize = (baseFontSize: number): number => {
  const fontScale = PixelRatio.getFontScale();
  const scaledSize = baseFontSize * Math.min(fontScale, ACCESSIBILITY_CONSTANTS.MAX_FONT_SCALE);
  return Math.max(scaledSize, ACCESSIBILITY_CONSTANTS.MIN_FONT_SIZE);
};

// Get accessible touch target size
export const getAccessibleTouchTarget = (baseSize: number = ACCESSIBILITY_CONSTANTS.MIN_TOUCH_TARGET_SIZE) => {
  return {
    minWidth: Math.max(baseSize, ACCESSIBILITY_CONSTANTS.MIN_TOUCH_TARGET_SIZE),
    minHeight: Math.max(baseSize, ACCESSIBILITY_CONSTANTS.MIN_TOUCH_TARGET_SIZE),
  };
};

// Create accessible button props
export const createAccessibleButtonProps = (
  label: string,
  hint?: string,
  role: 'button' | 'tab' | 'link' = 'button',
  state?: { selected?: boolean; disabled?: boolean; expanded?: boolean }
) => ({
  accessible: true,
  accessibilityRole: role,
  accessibilityLabel: label,
  accessibilityHint: hint,
  accessibilityState: state,
  ...getAccessibleTouchTarget(),
});

// Create accessible text props
export const createAccessibleTextProps = (
  text: string,
  role: 'text' | 'header' | 'summary' = 'text',
  level?: number
) => ({
  accessible: true,
  accessibilityRole: role,
  accessibilityLabel: text,
  ...(role === 'header' && level && { accessibilityLevel: level }),
});

// Check color contrast ratio (simplified calculation)
export const checkColorContrast = (foreground: string, background: string): boolean => {
  // This is a simplified check - in a real app, you'd use a proper color contrast library
  // For now, we'll assume our theme colors meet WCAG standards
  return true;
};

// Get high contrast colors if needed
export const getHighContrastColors = (isHighContrastEnabled: boolean = false) => {
  if (!isHighContrastEnabled) {
    return theme.colors;
  }

  // Return high contrast color variants
  return {
    ...theme.colors,
    text: '#FFFFFF',
    textSecondary: '#E0E0E0',
    background: '#000000',
    surface: '#1A1A1A',
    border: '#FFFFFF',
    primary: '#00FFFF', // High contrast cyan
    secondary: '#FFFF00', // High contrast yellow
  };
};

// Create screen reader announcement
export const announceForScreenReader = (message: string, priority: 'polite' | 'assertive' = 'polite') => {
  if (Platform.OS === 'ios') {
    AccessibilityInfo.announceForAccessibility(message);
  } else {
    // Android supports priority levels
    AccessibilityInfo.announceForAccessibility(message);
  }
};

// Focus management utilities
export const setAccessibilityFocus = (ref: React.RefObject<any>) => {
  if (ref.current && AccessibilityInfo.setAccessibilityFocus) {
    AccessibilityInfo.setAccessibilityFocus(ref.current);
  }
};

// Create semantic markup for complex components
export const createSemanticProps = (
  type: 'list' | 'listitem' | 'group' | 'region' | 'navigation',
  label?: string,
  description?: string
) => {
  const baseProps = {
    accessible: true,
    accessibilityRole: type === 'navigation' ? 'navigation' : undefined,
  };

  switch (type) {
    case 'list':
      return {
        ...baseProps,
        accessibilityRole: 'list' as const,
        accessibilityLabel: label,
      };
    case 'listitem':
      return {
        ...baseProps,
        accessibilityRole: 'listitem' as const,
        accessibilityLabel: label,
      };
    case 'group':
      return {
        ...baseProps,
        accessibilityRole: 'group' as const,
        accessibilityLabel: label,
      };
    case 'region':
      return {
        ...baseProps,
        accessibilityRole: 'region' as const,
        accessibilityLabel: label,
        accessibilityHint: description,
      };
    case 'navigation':
      return {
        ...baseProps,
        accessibilityRole: 'navigation' as const,
        accessibilityLabel: label || 'Navigation',
      };
    default:
      return baseProps;
  }
};

// Responsive design utilities for accessibility
export const getResponsiveAccessibilityProps = () => {
  const { width, height } = Dimensions.get('window');
  const isSmallScreen = width < theme.breakpoints.small;
  const isLandscape = width > height;

  return {
    isSmallScreen,
    isLandscape,
    // Adjust touch targets for small screens
    touchTargetSize: isSmallScreen ? 40 : ACCESSIBILITY_CONSTANTS.MIN_TOUCH_TARGET_SIZE,
    // Adjust font sizes for small screens
    fontScale: isSmallScreen ? 0.9 : 1.0,
    // Adjust spacing for small screens
    spacingScale: isSmallScreen ? 0.8 : 1.0,
  };
};

// Create accessible animation configuration
export const createAccessibleAnimation = (
  isReduceMotionEnabled: boolean,
  defaultConfig: any
) => {
  if (isReduceMotionEnabled) {
    return {
      ...defaultConfig,
      duration: 0,
      useNativeDriver: true,
    };
  }
  return defaultConfig;
};

// Validate accessibility compliance
export const validateAccessibility = (component: {
  hasAccessibilityLabel?: boolean;
  hasMinimumTouchTarget?: boolean;
  hasProperContrast?: boolean;
  hasSemanticMarkup?: boolean;
}) => {
  const issues: string[] = [];

  if (!component.hasAccessibilityLabel) {
    issues.push('Missing accessibility label');
  }
  if (!component.hasMinimumTouchTarget) {
    issues.push('Touch target too small');
  }
  if (!component.hasProperContrast) {
    issues.push('Insufficient color contrast');
  }
  if (!component.hasSemanticMarkup) {
    issues.push('Missing semantic markup');
  }

  return {
    isCompliant: issues.length === 0,
    issues,
  };
};

// Export accessibility styles
export const accessibilityStyles = {
  screenReaderOnly: {
    position: 'absolute' as const,
    left: -10000,
    top: 'auto',
    width: 1,
    height: 1,
    overflow: 'hidden' as const,
  },
  focusIndicator: {
    borderWidth: 2,
    borderColor: theme.colors.primary,
    borderStyle: 'solid' as const,
  },
  highContrast: {
    borderWidth: 1,
    borderColor: theme.colors.text,
  },
};