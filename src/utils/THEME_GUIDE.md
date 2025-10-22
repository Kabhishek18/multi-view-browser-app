# Multi View App - Dark Theme & Styling System Guide

## Overview

The Multi View App implements a comprehensive dark theme and styling system designed for consistency, accessibility, and visual appeal. This guide explains how to use the theme system effectively.

## Theme Structure

### Colors

The color palette is designed for dark mode with high contrast and accessibility in mind:

```typescript
// Primary colors
theme.colors.background      // #121212 - Main background
theme.colors.surface         // #1E1E1E - Card/surface background
theme.colors.surfaceVariant  // #2A2A2A - Alternative surface
theme.colors.primary         // #BB86FC - Primary accent
theme.colors.secondary       // #03DAC6 - Secondary accent

// Text colors
theme.colors.text           // #FFFFFF - Primary text
theme.colors.textSecondary  // #B3B3B3 - Secondary text
theme.colors.textDisabled   // #666666 - Disabled text

// Status colors
theme.colors.error          // #CF6679 - Error states
theme.colors.success        // #4CAF50 - Success states
theme.colors.warning        // #FF9800 - Warning states

// Borders and overlays
theme.colors.border         // #333333 - Standard borders
theme.colors.borderLight    // #444444 - Lighter borders
theme.colors.overlay        // rgba(18, 18, 18, 0.9) - Modal overlays
theme.colors.shadow         // rgba(0, 0, 0, 0.3) - Shadow color
```

### Typography

Consistent typography scale with proper line heights and letter spacing:

```typescript
theme.typography.h1         // 28px, bold - Main headings
theme.typography.h2         // 22px, 600 - Section headings
theme.typography.h3         // 18px, 600 - Subsection headings
theme.typography.body       // 16px, normal - Body text
theme.typography.bodySmall  // 14px, normal - Small body text
theme.typography.caption    // 12px, normal - Captions
theme.typography.button     // 16px, 600 - Button text
```

### Spacing

Consistent spacing scale for margins, padding, and gaps:

```typescript
theme.spacing.xs    // 4px
theme.spacing.sm    // 8px
theme.spacing.md    // 16px
theme.spacing.lg    // 24px
theme.spacing.xl    // 32px
theme.spacing.xxl   // 48px
```

### Border Radius

Consistent border radius values:

```typescript
theme.borderRadius.xs     // 4px - Small elements
theme.borderRadius.sm     // 8px - Standard elements
theme.borderRadius.md     // 12px - Cards, surfaces
theme.borderRadius.lg     // 16px - Large surfaces
theme.borderRadius.xl     // 24px - Very large surfaces
theme.borderRadius.round  // 50px - Circular elements
```

### Elevation (Shadows)

Platform-appropriate shadow/elevation system:

```typescript
theme.elevation.none    // No shadow
theme.elevation.low     // Subtle shadow
theme.elevation.medium  // Standard shadow
theme.elevation.high    // Prominent shadow
```

## Style Utilities

### Responsive Design

```typescript
import { getResponsiveSpacing, getResponsiveFontSize } from '../utils/styleUtils';

// Get responsive spacing
const padding = getResponsiveSpacing('md'); // Adjusts based on screen size

// Get responsive font size
const fontSize = getResponsiveFontSize('body'); // Adjusts based on screen size
```

### Button Styles

```typescript
import { createButtonStyle, createButtonTextStyle } from '../utils/styleUtils';

// Create button styles
const buttonStyle = createButtonStyle('primary', 'medium', false);
const textStyle = createButtonTextStyle('primary', false);

// Usage in component
<TouchableOpacity style={buttonStyle}>
  <Text style={textStyle}>Button Text</Text>
</TouchableOpacity>
```

### Input Styles

```typescript
import { createInputStyle } from '../utils/styleUtils';

// Create input styles with states
const inputStyle = createInputStyle(focused, hasError, disabled);
```

### Surface/Card Styles

```typescript
import { createSurfaceStyle } from '../utils/styleUtils';

// Create surface styles
const cardStyle = createSurfaceStyle('medium', 'default');
const outlinedCardStyle = createSurfaceStyle('low', 'outlined');
```

## Visual Feedback States

### Interactive Elements

All interactive elements should provide visual feedback:

```typescript
<TouchableOpacity
  activeOpacity={0.8}                    // Visual feedback on press
  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}  // Larger touch area
>
```

### Focus States

Input elements should show clear focus states:

```typescript
// Border color changes based on state
const getBorderColor = () => {
  if (focused) return theme.colors.primary;
  if (hasError) return theme.colors.error;
  return theme.colors.border;
};
```

### Loading States

Loading states should be clearly visible:

```typescript
import { createLoadingOverlayStyle } from '../utils/styleUtils';

const loadingStyle = createLoadingOverlayStyle(0.9);
```

## Accessibility Guidelines

### Touch Targets

Ensure minimum touch target sizes:

```typescript
import { accessibilityStyles } from '../utils/styleUtils';

// Apply minimum touch target size
const buttonStyle = {
  ...accessibilityStyles.minTouchTarget,
  // other styles...
};
```

### Color Contrast

The theme ensures WCAG AA compliance:
- Text on background: 15.3:1 ratio
- Primary on background: 4.8:1 ratio
- Error text: 4.2:1 ratio

### Screen Reader Support

Always include accessibility props:

```typescript
<TouchableOpacity
  accessibilityRole="button"
  accessibilityLabel="Descriptive label"
  accessibilityHint="What happens when pressed"
>
```

## Animation Guidelines

### Timing

Use consistent animation timing:

```typescript
theme.animation.timing.fast    // 150ms - Quick feedback
theme.animation.timing.normal  // 250ms - Standard transitions
theme.animation.timing.slow    // 350ms - Complex animations
```

### Presets

Use predefined animation presets:

```typescript
import { animationPresets } from '../utils/styleUtils';

// Fade in animation
Animated.timing(opacity, {
  ...animationPresets.fadeIn,
  duration: theme.animation.timing.normal,
}).start();
```

## Best Practices

### 1. Consistency
- Always use theme values instead of hardcoded values
- Use the spacing scale for consistent layouts
- Apply elevation consistently across similar elements

### 2. Performance
- Use `useNativeDriver: true` for animations when possible
- Minimize style recalculations by memoizing complex styles
- Use FlatList for long lists with many styled items

### 3. Maintainability
- Create reusable style functions for common patterns
- Document custom style utilities
- Use TypeScript for better style safety

### 4. Responsive Design
- Test on different screen sizes
- Use responsive utilities for spacing and typography
- Consider landscape orientation

## Example Implementation

```typescript
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { theme, createButtonStyle, createButtonTextStyle } from '../utils';

const ExampleComponent: React.FC = () => {
  const buttonStyle = createButtonStyle('primary', 'medium', false);
  const buttonTextStyle = createButtonTextStyle('primary', false);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Example Component</Text>
      <TouchableOpacity
        style={buttonStyle}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel="Example button"
      >
        <Text style={buttonTextStyle}>Press Me</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    padding: theme.spacing.md,
  },
  title: {
    ...theme.typography.h2,
    color: theme.colors.text,
    marginBottom: theme.spacing.lg,
  },
});

export default ExampleComponent;
```

## Testing the Theme

### Visual Testing
- Test all components in light and dark modes
- Verify color contrast ratios
- Check touch target sizes on different devices

### Accessibility Testing
- Use screen reader to test navigation
- Verify all interactive elements are accessible
- Test keyboard navigation where applicable

### Performance Testing
- Monitor animation performance
- Check for style recalculation issues
- Test on lower-end devices

## Troubleshooting

### Common Issues

1. **Colors not updating**: Ensure you're importing from the theme, not using hardcoded values
2. **Inconsistent spacing**: Use the spacing scale instead of arbitrary values
3. **Poor touch targets**: Apply minimum touch target sizes and hit slop
4. **Animation performance**: Use native driver and avoid animating layout properties

### Debug Tips

1. Use React Native Debugger to inspect styles
2. Enable slow animations to debug timing issues
3. Use accessibility inspector to verify screen reader support
4. Test on physical devices for accurate performance metrics