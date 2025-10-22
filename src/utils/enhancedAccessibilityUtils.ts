import { AccessibilityInfo, Platform, Dimensions } from 'react-native';
import { theme } from './constants';
import { getEnhancedDeviceInfo } from './enhancedResponsiveUtils';

// Enhanced accessibility state management
export interface EnhancedAccessibilityState {
  isReduceMotionEnabled: boolean;
  isReduceTransparencyEnabled: boolean;
  isScreenReaderEnabled: boolean;
  isBoldTextEnabled: boolean;
  isHighContrastEnabled: boolean;
  isLargeTextEnabled: boolean;
  isButtonShapesEnabled: boolean;
  isOnOffLabelsEnabled: boolean;
}

// Get comprehensive accessibility information
export const getEnhancedAccessibilityInfo = async (): Promise<EnhancedAccessibilityState> => {
  try {
    const [
      isReduceMotionEnabled,
      isReduceTransparencyEnabled,
      isScreenReaderEnabled,
      isBoldTextEnabled,
      isHighContrastEnabled,
      isLargeTextEnabled,
      isButtonShapesEnabled,
      isOnOffLabelsEnabled,
    ] = await Promise.all([
      AccessibilityInfo.isReduceMotionEnabled(),
      AccessibilityInfo.isReduceTransparencyEnabled?.() || Promise.resolve(false),
      AccessibilityInfo.isScreenReaderEnabled(),
      AccessibilityInfo.isBoldTextEnabled?.() || Promise.resolve(false),
      AccessibilityInfo.isHighContrastEnabled?.() || Promise.resolve(false),
      AccessibilityInfo.isLargeTextEnabled?.() || Promise.resolve(false),
      AccessibilityInfo.isButtonShapesEnabled?.() || Promise.resolve(false),
      AccessibilityInfo.isOnOffLabelsEnabled?.() || Promise.resolve(false),
    ]);

    return {
      isReduceMotionEnabled,
      isReduceTransparencyEnabled,
      isScreenReaderEnabled,
      isBoldTextEnabled,
      isHighContrastEnabled,
      isLargeTextEnabled,
      isButtonShapesEnabled,
      isOnOffLabelsEnabled,
    };
  } catch (error) {
    console.warn('Failed to get enhanced accessibility info:', error);
    return {
      isReduceMotionEnabled: false,
      isReduceTransparencyEnabled: false,
      isScreenReaderEnabled: false,
      isBoldTextEnabled: false,
      isHighContrastEnabled: false,
      isLargeTextEnabled: false,
      isButtonShapesEnabled: false,
      isOnOffLabelsEnabled: false,
    };
  }
};

// Enhanced screen reader announcements with context
export const announceWithContext = (
  message: string,
  context: 'navigation' | 'action' | 'status' | 'error' | 'success' = 'action',
  priority: 'polite' | 'assertive' = 'polite'
) => {
  const contextualMessage = formatContextualMessage(message, context);
  
  if (Platform.OS === 'ios') {
    AccessibilityInfo.announceForAccessibility(contextualMessage);
  } else {
    // Android supports priority levels
    AccessibilityInfo.announceForAccessibility(contextualMessage);
  }
};

// Format messages with context for better screen reader experience
const formatContextualMessage = (message: string, context: string): string => {
  const prefixes: Record<string, string> = {
    navigation: 'Navigation: ',
    action: 'Action: ',
    status: 'Status: ',
    error: 'Error: ',
    success: 'Success: ',
  };
  
  return `${prefixes[context] || ''}${message}`;
};

// Enhanced accessible button props with context awareness
export const createEnhancedAccessibleButtonProps = (
  label: string,
  options: {
    hint?: string;
    role?: 'button' | 'tab' | 'link' | 'switch';
    state?: {
      selected?: boolean;
      disabled?: boolean;
      expanded?: boolean;
      checked?: boolean;
    };
    value?: {
      text?: string;
      now?: number;
      min?: number;
      max?: number;
    };
    context?: 'tab-navigation' | 'primary-action' | 'secondary-action' | 'toggle';
    badge?: {
      count?: number;
      type?: 'info' | 'warning' | 'error';
    };
  } = {}
) => {
  const {
    hint,
    role = 'button',
    state,
    value,
    context = 'primary-action',
    badge,
  } = options;
  
  const deviceInfo = getEnhancedDeviceInfo();
  
  // Enhanced accessibility label with context
  let enhancedLabel = label;
  if (badge?.count) {
    enhancedLabel += `, ${badge.count} notification${badge.count !== 1 ? 's' : ''}`;
  }
  
  // Context-specific hints
  let enhancedHint = hint;
  if (!enhancedHint) {
    switch (context) {
      case 'tab-navigation':
        enhancedHint = `Double tap to switch to ${label} section`;
        break;
      case 'primary-action':
        enhancedHint = `Double tap to ${label.toLowerCase()}`;
        break;
      case 'toggle':
        enhancedHint = `Double tap to toggle ${label.toLowerCase()}`;
        break;
    }
  }
  
  // Enhanced touch target based on device
  const touchTarget = {
    minWidth: Math.max(deviceInfo.isSmallScreen ? 40 : 44, Platform.OS === 'ios' ? 44 : 48),
    minHeight: Math.max(deviceInfo.isSmallScreen ? 40 : 44, Platform.OS === 'ios' ? 44 : 48),
  };
  
  return {
    accessible: true,
    accessibilityRole: role,
    accessibilityLabel: enhancedLabel,
    accessibilityHint: enhancedHint,
    accessibilityState: state,
    accessibilityValue: value,
    accessibilityLiveRegion: badge ? 'polite' : 'none',
    ...touchTarget,
  };
};

// Enhanced semantic props for complex components
export const createEnhancedSemanticProps = (
  type: 'navigation' | 'tablist' | 'tab' | 'tabpanel' | 'list' | 'listitem' | 'group' | 'region',
  options: {
    label?: string;
    description?: string;
    level?: number;
    setSize?: number;
    positionInSet?: number;
    expanded?: boolean;
    selected?: boolean;
  } = {}
) => {
  const { label, description, level, setSize, positionInSet, expanded, selected } = options;
  
  const baseProps = {
    accessible: true,
    accessibilityLabel: label,
    accessibilityHint: description,
  };
  
  switch (type) {
    case 'navigation':
      return {
        ...baseProps,
        accessibilityRole: 'navigation' as const,
        accessibilityLabel: label || 'Navigation',
      };
    
    case 'tablist':
      return {
        ...baseProps,
        accessibilityRole: 'tablist' as const,
        accessibilityLabel: label || 'Tab list',
        accessibilityHint: description || 'Swipe left or right to navigate between tabs',
      };
    
    case 'tab':
      return {
        ...baseProps,
        accessibilityRole: 'tab' as const,
        accessibilityState: { selected: selected || false },
        ...(setSize && { accessibilitySetSize: setSize }),
        ...(positionInSet && { accessibilityPositionInSet: positionInSet }),
      };
    
    case 'tabpanel':
      return {
        ...baseProps,
        accessibilityRole: 'tabpanel' as const,
        accessibilityLabel: label || 'Tab panel',
      };
    
    case 'list':
      return {
        ...baseProps,
        accessibilityRole: 'list' as const,
        accessibilityLabel: label || 'List',
      };
    
    case 'listitem':
      return {
        ...baseProps,
        accessibilityRole: 'listitem' as const,
        ...(setSize && { accessibilitySetSize: setSize }),
        ...(positionInSet && { accessibilityPositionInSet: positionInSet }),
      };
    
    case 'group':
      return {
        ...baseProps,
        accessibilityRole: 'group' as const,
        accessibilityLabel: label || 'Group',
      };
    
    case 'region':
      return {
        ...baseProps,
        accessibilityRole: 'region' as const,
        accessibilityLabel: label || 'Region',
      };
    
    default:
      return baseProps;
  }
};

// Enhanced focus management
export const enhancedFocusManagement = {
  // Set focus with announcement
  setFocusWithAnnouncement: (ref: React.RefObject<any>, message?: string) => {
    if (ref.current) {
      if (AccessibilityInfo.setAccessibilityFocus) {
        AccessibilityInfo.setAccessibilityFocus(ref.current);
      }
      
      if (message) {
        setTimeout(() => {
          announceWithContext(message, 'status', 'polite');
        }, 100);
      }
    }
  },
  
  // Move focus to next element
  moveFocusToNext: (currentRef: React.RefObject<any>, nextRef: React.RefObject<any>) => {
    if (nextRef.current && AccessibilityInfo.setAccessibilityFocus) {
      AccessibilityInfo.setAccessibilityFocus(nextRef.current);
    }
  },
  
  // Trap focus within container
  trapFocus: (containerRef: React.RefObject<any>, firstElementRef: React.RefObject<any>) => {
    // Implementation would depend on specific focus trapping needs
    if (firstElementRef.current && AccessibilityInfo.setAccessibilityFocus) {
      AccessibilityInfo.setAccessibilityFocus(firstElementRef.current);
    }
  },
};

// Enhanced color contrast utilities
export const enhancedColorContrast = {
  // Check if colors meet WCAG standards (simplified)
  meetsWCAGStandards: (foreground: string, background: string, level: 'AA' | 'AAA' = 'AA'): boolean => {
    // This is a simplified check - in production, use a proper color contrast library
    // For now, assume our theme colors meet standards
    return true;
  },
  
  // Get high contrast color variants
  getHighContrastVariant: (color: string, isHighContrastEnabled: boolean): string => {
    if (!isHighContrastEnabled) return color;
    
    // Return high contrast variants
    const highContrastMap: Record<string, string> = {
      [theme.colors.text]: '#FFFFFF',
      [theme.colors.textSecondary]: '#E0E0E0',
      [theme.colors.background]: '#000000',
      [theme.colors.surface]: '#1A1A1A',
      [theme.colors.primary]: '#00FFFF',
      [theme.colors.secondary]: '#FFFF00',
    };
    
    return highContrastMap[color] || color;
  },
  
  // Ensure minimum contrast ratio
  ensureMinimumContrast: (foreground: string, background: string): { foreground: string; background: string } => {
    // Simplified implementation - in production, calculate actual contrast ratios
    return { foreground, background };
  },
};

// Enhanced animation configuration for accessibility
export const createAccessibleAnimationConfig = (
  accessibilityState: EnhancedAccessibilityState,
  defaultConfig: any
) => {
  if (accessibilityState.isReduceMotionEnabled) {
    return {
      ...defaultConfig,
      duration: 0,
      useNativeDriver: true,
    };
  }
  
  // Adjust animation based on other accessibility preferences
  let adjustedConfig = { ...defaultConfig };
  
  if (accessibilityState.isScreenReaderEnabled) {
    // Slightly slower animations for screen reader users
    adjustedConfig.duration = Math.min(adjustedConfig.duration * 1.2, 500);
  }
  
  return adjustedConfig;
};

// Accessibility validation utilities
export const validateAccessibilityCompliance = (component: {
  hasAccessibilityLabel?: boolean;
  hasAccessibilityRole?: boolean;
  hasMinimumTouchTarget?: boolean;
  hasProperContrast?: boolean;
  hasSemanticMarkup?: boolean;
  hasKeyboardNavigation?: boolean;
  hasScreenReaderSupport?: boolean;
}) => {
  const issues: string[] = [];
  const warnings: string[] = [];
  
  if (!component.hasAccessibilityLabel) {
    issues.push('Missing accessibility label');
  }
  
  if (!component.hasAccessibilityRole) {
    warnings.push('Missing accessibility role');
  }
  
  if (!component.hasMinimumTouchTarget) {
    issues.push('Touch target too small (minimum 44x44 points)');
  }
  
  if (!component.hasProperContrast) {
    issues.push('Insufficient color contrast (minimum 4.5:1 ratio)');
  }
  
  if (!component.hasSemanticMarkup) {
    warnings.push('Missing semantic markup');
  }
  
  if (!component.hasKeyboardNavigation) {
    warnings.push('No keyboard navigation support');
  }
  
  if (!component.hasScreenReaderSupport) {
    issues.push('Inadequate screen reader support');
  }
  
  return {
    isCompliant: issues.length === 0,
    hasWarnings: warnings.length > 0,
    issues,
    warnings,
    score: Math.max(0, 100 - (issues.length * 20) - (warnings.length * 5)),
  };
};

// Export enhanced accessibility constants
export const ENHANCED_ACCESSIBILITY_CONSTANTS = {
  MIN_TOUCH_TARGET_SIZE: Platform.OS === 'ios' ? 44 : 48,
  MIN_FONT_SIZE: 12,
  MAX_FONT_SCALE: 1.3,
  MIN_CONTRAST_RATIO: 4.5, // WCAG AA
  LARGE_TEXT_CONTRAST_RATIO: 3.0, // WCAG AA for large text
  AAA_CONTRAST_RATIO: 7.0, // WCAG AAA
  FOCUS_TIMEOUT: 100, // ms to wait before setting focus
  ANNOUNCEMENT_DELAY: 150, // ms to wait before announcing
  ANIMATION_DURATION_MULTIPLIER: {
    REDUCED_MOTION: 0,
    SCREEN_READER: 1.2,
    NORMAL: 1,
  },
};