import { Dimensions, Platform } from 'react-native';
import { theme } from './constants';

// Get current screen dimensions
export const getScreenDimensions = () => {
  const { width, height } = Dimensions.get('window');
  return { width, height };
};

// Check if device is in landscape mode
export const isLandscape = (): boolean => {
  const { width, height } = getScreenDimensions();
  return width > height;
};

// Get responsive spacing based on screen size
export const getResponsiveSpacing = (size: keyof typeof theme.spacing): number => {
  const { width } = getScreenDimensions();
  const baseSpacing = theme.spacing[size];
  
  if (width < theme.breakpoints.small) {
    return Math.max(baseSpacing * 0.75, theme.spacing.xs);
  }
  if (width > theme.breakpoints.large) {
    return baseSpacing * 1.25;
  }
  return baseSpacing;
};

// Get responsive font size
export const getResponsiveFontSize = (size: keyof typeof theme.typography): number => {
  const { width } = getScreenDimensions();
  const baseFontSize = theme.typography[size].fontSize;
  
  if (width < theme.breakpoints.small) {
    return Math.max(baseFontSize * 0.9, 12);
  }
  if (width > theme.breakpoints.large) {
    return baseFontSize * 1.1;
  }
  return baseFontSize;
};

// Create interactive button styles with visual feedback
export const createButtonStyle = (
  variant: 'primary' | 'secondary' | 'outline' | 'ghost' = 'primary',
  size: 'small' | 'medium' | 'large' = 'medium',
  disabled: boolean = false
) => {
  const baseStyle = {
    borderRadius: theme.borderRadius.sm,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    flexDirection: 'row' as const,
  };

  // Size variations
  const sizeStyles = {
    small: {
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xs,
      minHeight: 32,
    },
    medium: {
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      minHeight: 44,
    },
    large: {
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      minHeight: 52,
    },
  };

  // Variant styles
  const variantStyles = {
    primary: {
      backgroundColor: disabled ? theme.colors.border : theme.colors.primary,
      borderWidth: 0,
    },
    secondary: {
      backgroundColor: disabled ? theme.colors.border : theme.colors.secondary,
      borderWidth: 0,
    },
    outline: {
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: disabled ? theme.colors.border : theme.colors.primary,
    },
    ghost: {
      backgroundColor: 'transparent',
      borderWidth: 0,
    },
  };

  return {
    ...baseStyle,
    ...sizeStyles[size],
    ...variantStyles[variant],
    opacity: disabled ? 0.6 : 1,
  };
};

// Create text style for buttons
export const createButtonTextStyle = (
  variant: 'primary' | 'secondary' | 'outline' | 'ghost' = 'primary',
  disabled: boolean = false
) => {
  const baseStyle = {
    ...theme.typography.button,
    textAlign: 'center' as const,
  };

  const colorMap = {
    primary: disabled ? theme.colors.textDisabled : theme.colors.text,
    secondary: disabled ? theme.colors.textDisabled : theme.colors.background,
    outline: disabled ? theme.colors.textDisabled : theme.colors.primary,
    ghost: disabled ? theme.colors.textDisabled : theme.colors.text,
  };

  return {
    ...baseStyle,
    color: colorMap[variant],
  };
};

// Create input field styles with focus states
export const createInputStyle = (
  focused: boolean = false,
  hasError: boolean = false,
  disabled: boolean = false
) => {
  let borderColor = theme.colors.border;
  let backgroundColor = theme.colors.surface;

  if (hasError) {
    borderColor = theme.colors.error;
  } else if (focused) {
    borderColor = theme.colors.primary;
  }

  if (disabled) {
    backgroundColor = theme.colors.surfaceVariant;
    borderColor = theme.colors.border;
  }

  return {
    backgroundColor,
    borderWidth: focused || hasError ? 2 : 1,
    borderColor,
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    minHeight: 48,
    ...theme.typography.body,
    color: disabled ? theme.colors.textDisabled : theme.colors.text,
  };
};

// Create card/surface styles with elevation
export const createSurfaceStyle = (
  elevation: keyof typeof theme.elevation = 'low',
  variant: 'default' | 'outlined' = 'default'
) => {
  const baseStyle = {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
  };

  if (variant === 'outlined') {
    return {
      ...baseStyle,
      borderWidth: 1,
      borderColor: theme.colors.border,
      ...theme.elevation.none,
    };
  }

  return {
    ...baseStyle,
    ...theme.elevation[elevation],
  };
};

// Create loading overlay style
export const createLoadingOverlayStyle = (opacity: number = 0.9) => ({
  position: 'absolute' as const,
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: `rgba(18, 18, 18, ${opacity})`,
  justifyContent: 'center' as const,
  alignItems: 'center' as const,
  zIndex: 1000,
});

// Create error message style
export const createErrorMessageStyle = () => ({
  ...theme.typography.caption,
  color: theme.colors.error,
  marginTop: theme.spacing.xs,
  marginHorizontal: theme.spacing.xs,
});

// Create success message style
export const createSuccessMessageStyle = () => ({
  ...theme.typography.caption,
  color: theme.colors.success,
  marginTop: theme.spacing.xs,
  marginHorizontal: theme.spacing.xs,
});

// Platform-specific styles
export const platformStyles = {
  // iOS specific styles
  ios: {
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  // Android specific styles
  android: {
    elevation: 4,
  },
  // Get platform-specific shadow/elevation
  shadow: Platform.select({
    ios: {
      shadowColor: theme.colors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
    },
    android: {
      elevation: 4,
    },
    default: {},
  }),
};

// Enhanced accessibility helpers
export const accessibilityStyles = {
  // Minimum touch target size (44x44 points on iOS, 48x48 dp on Android)
  minTouchTarget: {
    minWidth: Platform.OS === 'ios' ? 44 : 48,
    minHeight: Platform.OS === 'ios' ? 44 : 48,
  },
  // Screen reader only content
  screenReaderOnly: {
    position: 'absolute' as const,
    left: -10000,
    top: 'auto',
    width: 1,
    height: 1,
    overflow: 'hidden' as const,
  },
  // Focus indicator for keyboard navigation
  focusIndicator: {
    borderWidth: 2,
    borderColor: theme.colors.primary,
    borderStyle: 'solid' as const,
  },
  // High contrast mode support
  highContrast: {
    borderWidth: 1,
    borderColor: theme.colors.text,
  },
};

// Animation presets
export const animationPresets = {
  fadeIn: {
    from: { opacity: 0 },
    to: { opacity: 1 },
  },
  fadeOut: {
    from: { opacity: 1 },
    to: { opacity: 0 },
  },
  slideInFromRight: {
    from: { transform: [{ translateX: 300 }] },
    to: { transform: [{ translateX: 0 }] },
  },
  slideInFromLeft: {
    from: { transform: [{ translateX: -300 }] },
    to: { transform: [{ translateX: 0 }] },
  },
  scaleIn: {
    from: { transform: [{ scale: 0.8 }], opacity: 0 },
    to: { transform: [{ scale: 1 }], opacity: 1 },
  },
  scaleOut: {
    from: { transform: [{ scale: 1 }], opacity: 1 },
    to: { transform: [{ scale: 0.8 }], opacity: 0 },
  },
};

// Helper to create consistent spacing
export const createSpacingStyle = (
  top?: keyof typeof theme.spacing,
  right?: keyof typeof theme.spacing,
  bottom?: keyof typeof theme.spacing,
  left?: keyof typeof theme.spacing
) => ({
  paddingTop: top ? theme.spacing[top] : undefined,
  paddingRight: right ? theme.spacing[right] : undefined,
  paddingBottom: bottom ? theme.spacing[bottom] : undefined,
  paddingLeft: left ? theme.spacing[left] : undefined,
});

// Helper to create consistent margins
export const createMarginStyle = (
  top?: keyof typeof theme.spacing,
  right?: keyof typeof theme.spacing,
  bottom?: keyof typeof theme.spacing,
  left?: keyof typeof theme.spacing
) => ({
  marginTop: top ? theme.spacing[top] : undefined,
  marginRight: right ? theme.spacing[right] : undefined,
  marginBottom: bottom ? theme.spacing[bottom] : undefined,
  marginLeft: left ? theme.spacing[left] : undefined,
});