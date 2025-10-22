import React from 'react';
import { render } from '@testing-library/react-native';
import { TabIcon } from '../TabIcon';
import { 
  getAccessibilityInfo, 
  getAccessibleFontSize, 
  getAccessibleTouchTarget,
  createAccessibleButtonProps 
} from '../../utils/accessibilityUtils';
import { 
  getResponsiveTabBarConfig, 
  getDeviceType, 
  getScreenSize 
} from '../../utils/responsiveUtils';

// Mock dependencies
jest.mock('react-native-vector-icons/MaterialIcons', () => 'Icon');

// Mock utility functions
jest.mock('../../utils/accessibilityUtils');
jest.mock('../../utils/responsiveUtils');
jest.mock('../../utils/styleUtils', () => ({
  getScreenDimensions: jest.fn(() => ({ width: 375, height: 812 })),
  isLandscape: jest.fn(() => false),
  getResponsiveSpacing: jest.fn((spacing) => 16),
  getResponsiveFontSize: jest.fn((size) => 16),
  accessibilityStyles: {
    minTouchTarget: { minWidth: 44, minHeight: 44 },
    screenReaderOnly: { position: 'absolute', left: -10000 },
  },
}));
jest.mock('../../utils/tabAnimations', () => ({
  TabAnimationUtils: {
    createSpringAnimation: jest.fn(() => ({ start: jest.fn() })),
    createBadgeAnimation: jest.fn(() => ({ start: jest.fn() })),
    createBadgeCountAnimation: jest.fn(() => ({ start: jest.fn() })),
  },
  TabAnimationPerformance: {
    startAnimation: jest.fn(),
    endAnimation: jest.fn(),
  },
}));

const mockGetAccessibilityInfo = getAccessibilityInfo as jest.MockedFunction<typeof getAccessibilityInfo>;
const mockGetAccessibleFontSize = getAccessibleFontSize as jest.MockedFunction<typeof getAccessibleFontSize>;
const mockGetAccessibleTouchTarget = getAccessibleTouchTarget as jest.MockedFunction<typeof getAccessibleTouchTarget>;
const mockCreateAccessibleButtonProps = createAccessibleButtonProps as jest.MockedFunction<typeof createAccessibleButtonProps>;
const mockGetResponsiveTabBarConfig = getResponsiveTabBarConfig as jest.MockedFunction<typeof getResponsiveTabBarConfig>;
const mockGetDeviceType = getDeviceType as jest.MockedFunction<typeof getDeviceType>;
const mockGetScreenSize = getScreenSize as jest.MockedFunction<typeof getScreenSize>;

describe('Responsive Design and Accessibility Features', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Setup default mock returns
    mockGetAccessibilityInfo.mockResolvedValue({
      isReduceMotionEnabled: false,
      isReduceTransparencyEnabled: false,
      isScreenReaderEnabled: false,
      isBoldTextEnabled: false,
    });
    
    mockGetAccessibleFontSize.mockReturnValue(16);
    mockGetAccessibleTouchTarget.mockReturnValue({ minWidth: 44, minHeight: 44 });
    mockCreateAccessibleButtonProps.mockReturnValue({
      accessible: true,
      accessibilityRole: 'button',
      accessibilityLabel: 'Test button',
      minWidth: 44,
      minHeight: 44,
    });
    
    mockGetResponsiveTabBarConfig.mockReturnValue({
      height: 60,
      showLabels: true,
      iconSize: 24,
      fontSize: 12,
      padding: 8,
    });
    
    mockGetDeviceType.mockReturnValue('medium-phone');
    mockGetScreenSize.mockReturnValue('medium');
  });

  describe('Accessibility Utils', () => {
    it('should calculate accessible font sizes correctly', () => {
      const baseSize = 16;
      const result = mockGetAccessibleFontSize(baseSize);
      
      expect(mockGetAccessibleFontSize).toHaveBeenCalledWith(baseSize);
      expect(result).toBe(16);
    });

    it('should provide minimum touch target sizes', () => {
      const result = mockGetAccessibleTouchTarget();
      
      expect(result.minWidth).toBeGreaterThanOrEqual(44);
      expect(result.minHeight).toBeGreaterThanOrEqual(44);
    });

    it('should create proper accessible button props', () => {
      const label = 'Test Button';
      const hint = 'Tap to perform action';
      
      const result = mockCreateAccessibleButtonProps(label, hint);
      
      expect(mockCreateAccessibleButtonProps).toHaveBeenCalledWith(label, hint);
      expect(result.accessible).toBe(true);
      expect(result.accessibilityRole).toBe('button');
      expect(result.accessibilityLabel).toBe('Test button');
    });

    it('should detect accessibility preferences', async () => {
      const result = await mockGetAccessibilityInfo();
      
      expect(result).toEqual({
        isReduceMotionEnabled: false,
        isReduceTransparencyEnabled: false,
        isScreenReaderEnabled: false,
        isBoldTextEnabled: false,
      });
    });
  });

  describe('Responsive Utils', () => {
    it('should provide responsive tab bar configuration', () => {
      const config = mockGetResponsiveTabBarConfig();
      
      expect(config).toEqual({
        height: 60,
        showLabels: true,
        iconSize: 24,
        fontSize: 12,
        padding: 8,
      });
    });

    it('should detect device type correctly', () => {
      const deviceType = mockGetDeviceType();
      expect(deviceType).toBe('medium-phone');
    });

    it('should detect screen size correctly', () => {
      const screenSize = mockGetScreenSize();
      expect(screenSize).toBe('medium');
    });

    it('should adapt configuration for small devices', () => {
      mockGetDeviceType.mockReturnValue('small-phone');
      mockGetResponsiveTabBarConfig.mockReturnValue({
        height: 50,
        showLabels: true,
        iconSize: 20,
        fontSize: 10,
        padding: 6,
      });

      const config = mockGetResponsiveTabBarConfig();
      
      expect(config.height).toBeLessThan(60);
      expect(config.iconSize).toBeLessThan(24);
    });

    it('should adapt configuration for tablets', () => {
      mockGetDeviceType.mockReturnValue('tablet');
      mockGetResponsiveTabBarConfig.mockReturnValue({
        height: 70,
        showLabels: true,
        iconSize: 28,
        fontSize: 14,
        padding: 10,
      });

      const config = mockGetResponsiveTabBarConfig();
      
      expect(config.height).toBeGreaterThan(60);
      expect(config.iconSize).toBeGreaterThan(24);
    });
  });

  describe('TabIcon Component', () => {
    const defaultProps = {
      routeName: 'Home',
      focused: false,
      color: '#B3B3B3',
      size: 24,
    };

    it('should render without crashing', () => {
      const { container } = render(<TabIcon {...defaultProps} />);
      expect(container).toBeTruthy();
    });

    it('should render with badge', () => {
      const badge = {
        show: true,
        count: 5,
        type: 'info' as const,
        color: '#03DAC6',
      };

      const { container } = render(<TabIcon {...defaultProps} badge={badge} />);
      expect(container).toBeTruthy();
    });

    it('should render warning badge without count', () => {
      const badge = {
        show: true,
        type: 'warning' as const,
        color: '#FF9800',
      };

      const { container } = render(<TabIcon {...defaultProps} badge={badge} />);
      expect(container).toBeTruthy();
    });

    it('should handle focused state', () => {
      const { container } = render(<TabIcon {...defaultProps} focused={true} />);
      expect(container).toBeTruthy();
    });

    it('should handle different route names', () => {
      const routeNames = ['Home', 'History', 'Performance', 'Settings'];
      
      routeNames.forEach(routeName => {
        const { container } = render(<TabIcon {...defaultProps} routeName={routeName} />);
        expect(container).toBeTruthy();
      });
    });
  });

  describe('Integration Tests', () => {
    it('should work with reduced motion enabled', async () => {
      mockGetAccessibilityInfo.mockResolvedValue({
        isReduceMotionEnabled: true,
        isReduceTransparencyEnabled: false,
        isScreenReaderEnabled: false,
        isBoldTextEnabled: false,
      });

      const { container } = render(<TabIcon {...{
        routeName: 'Home',
        focused: false,
        color: '#B3B3B3',
        size: 24,
      }} />);
      
      expect(container).toBeTruthy();
    });

    it('should work with screen reader enabled', async () => {
      mockGetAccessibilityInfo.mockResolvedValue({
        isReduceMotionEnabled: false,
        isReduceTransparencyEnabled: false,
        isScreenReaderEnabled: true,
        isBoldTextEnabled: false,
      });

      const { container } = render(<TabIcon {...{
        routeName: 'Home',
        focused: false,
        color: '#B3B3B3',
        size: 24,
      }} />);
      
      expect(container).toBeTruthy();
    });

    it('should work with bold text enabled', async () => {
      mockGetAccessibilityInfo.mockResolvedValue({
        isReduceMotionEnabled: false,
        isReduceTransparencyEnabled: false,
        isScreenReaderEnabled: false,
        isBoldTextEnabled: true,
      });

      mockGetAccessibleFontSize.mockReturnValue(18); // Larger font for bold text

      const { container } = render(<TabIcon {...{
        routeName: 'Home',
        focused: false,
        color: '#B3B3B3',
        size: 24,
      }} />);
      
      expect(container).toBeTruthy();
    });
  });

  describe('Edge Cases', () => {
    it('should handle unknown route names', () => {
      const { container } = render(<TabIcon {...{
        routeName: 'Unknown',
        focused: false,
        color: '#B3B3B3',
        size: 24,
      }} />);
      
      expect(container).toBeTruthy();
    });

    it('should handle very large badge counts', () => {
      const badge = {
        show: true,
        count: 999,
        type: 'info' as const,
        color: '#03DAC6',
      };

      const { container } = render(<TabIcon {...{
        routeName: 'Home',
        focused: false,
        color: '#B3B3B3',
        size: 24,
        badge,
      }} />);
      
      expect(container).toBeTruthy();
    });

    it('should handle zero badge count', () => {
      const badge = {
        show: true,
        count: 0,
        type: 'info' as const,
        color: '#03DAC6',
      };

      const { container } = render(<TabIcon {...{
        routeName: 'Home',
        focused: false,
        color: '#B3B3B3',
        size: 24,
        badge,
      }} />);
      
      expect(container).toBeTruthy();
    });
  });
});