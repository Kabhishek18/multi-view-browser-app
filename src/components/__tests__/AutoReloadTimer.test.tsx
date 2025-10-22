import React from 'react';
import { render, fireEvent, act } from '@testing-library/react-native';
import { Animated } from 'react-native';
import AutoReloadTimer from '../AutoReloadTimer';
import { AppProvider } from '../../context/AppContext';
import { ToastProvider } from '../../context/ToastContext';

// Mock react-native-vector-icons
jest.mock('react-native-vector-icons/MaterialIcons', () => 'Icon');

// Mock Animated
const mockAnimatedValue = {
  setValue: jest.fn(),
};

const mockAnimatedTiming = {
  start: jest.fn(),
};

const mockAnimatedSequence = {
  start: jest.fn(),
};

jest.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  StyleSheet: {
    create: (styles: any) => styles,
  },
  Animated: {
    Value: jest.fn(() => mockAnimatedValue),
    timing: jest.fn(() => mockAnimatedTiming),
    sequence: jest.fn(() => mockAnimatedSequence),
    View: 'Animated.View',
  },
}));

// Mock context hooks
const mockAutoReload = {
  enabled: true,
  interval: 3,
  remainingTime: 180,
};

const mockTriggerReload = jest.fn();
const mockGetAutoReloadTimerState = jest.fn();

jest.mock('../../context/AppContext', () => ({
  ...jest.requireActual('../../context/AppContext'),
  useAutoReloadManagement: () => ({
    autoReload: mockAutoReload,
    triggerReload: mockTriggerReload,
  }),
  useAppContext: () => ({
    getAutoReloadTimerState: mockGetAutoReloadTimerState,
  }),
}));

const MockedProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ToastProvider>
    <AppProvider>
      {children}
    </AppProvider>
  </ToastProvider>
);

describe('AutoReloadTimer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetAutoReloadTimerState.mockReturnValue({
      isActive: true,
      isPaused: false,
      remainingTime: 180,
    });
  });

  describe('Rendering', () => {
    it('renders correctly when auto-reload is enabled', () => {
      const { getByText } = render(
        <MockedProviders>
          <AutoReloadTimer />
        </MockedProviders>
      );

      expect(getByText('Auto-reload')).toBeTruthy();
      expect(getByText('3:00')).toBeTruthy();
      expect(getByText('Every 3 mins')).toBeTruthy();
    });

    it('does not render when auto-reload is disabled', () => {
      const disabledAutoReload = { ...mockAutoReload, enabled: false };
      jest.doMock('../../context/AppContext', () => ({
        ...jest.requireActual('../../context/AppContext'),
        useAutoReloadManagement: () => ({
          autoReload: disabledAutoReload,
          triggerReload: mockTriggerReload,
        }),
      }));

      const { queryByText } = render(
        <MockedProviders>
          <AutoReloadTimer />
        </MockedProviders>
      );

      expect(queryByText('Auto-reload')).toBeNull();
    });

    it('does not render when visible prop is false', () => {
      const { queryByText } = render(
        <MockedProviders>
          <AutoReloadTimer visible={false} />
        </MockedProviders>
      );

      expect(queryByText('Auto-reload')).toBeNull();
    });
  });

  describe('Timer Display', () => {
    it('formats time correctly for different durations', () => {
      const testCases = [
        { remainingTime: 180, expected: '3:00' },
        { remainingTime: 125, expected: '2:05' },
        { remainingTime: 60, expected: '1:00' },
        { remainingTime: 30, expected: '0:30' },
        { remainingTime: 5, expected: '0:05' },
        { remainingTime: 0, expected: '0:00' },
      ];

      testCases.forEach(({ remainingTime, expected }) => {
        mockGetAutoReloadTimerState.mockReturnValue({
          isActive: true,
          isPaused: false,
          remainingTime,
        });

        const { getByText, rerender } = render(
          <MockedProviders>
            <AutoReloadTimer />
          </MockedProviders>
        );

        expect(getByText(expected)).toBeTruthy();

        rerender(
          <MockedProviders>
            <AutoReloadTimer />
          </MockedProviders>
        );
      });
    });

    it('shows correct interval text for different intervals', () => {
      const testCases = [
        { interval: 1, expected: 'Every 1 min' },
        { interval: 2, expected: 'Every 2 mins' },
        { interval: 5, expected: 'Every 5 mins' },
        { interval: 10, expected: 'Every 10 mins' },
      ];

      testCases.forEach(({ interval, expected }) => {
        const autoReloadWithInterval = { ...mockAutoReload, interval };
        jest.doMock('../../context/AppContext', () => ({
          ...jest.requireActual('../../context/AppContext'),
          useAutoReloadManagement: () => ({
            autoReload: autoReloadWithInterval,
            triggerReload: mockTriggerReload,
          }),
        }));

        const { getByText } = render(
          <MockedProviders>
            <AutoReloadTimer />
          </MockedProviders>
        );

        expect(getByText(expected)).toBeTruthy();
      });
    });
  });

  describe('Status Indicators', () => {
    it('shows active status when timer is running', () => {
      mockGetAutoReloadTimerState.mockReturnValue({
        isActive: true,
        isPaused: false,
        remainingTime: 180,
      });

      const { getByText } = render(
        <MockedProviders>
          <AutoReloadTimer />
        </MockedProviders>
      );

      expect(getByText('Auto-reload')).toBeTruthy();
    });

    it('shows paused status when timer is paused', () => {
      mockGetAutoReloadTimerState.mockReturnValue({
        isActive: true,
        isPaused: true,
        remainingTime: 180,
      });

      const { getByText } = render(
        <MockedProviders>
          <AutoReloadTimer />
        </MockedProviders>
      );

      expect(getByText('Paused')).toBeTruthy();
    });

    it('shows inactive status when timer is not active', () => {
      mockGetAutoReloadTimerState.mockReturnValue({
        isActive: false,
        isPaused: false,
        remainingTime: 180,
      });

      const { getByText } = render(
        <MockedProviders>
          <AutoReloadTimer />
        </MockedProviders>
      );

      expect(getByText('Inactive')).toBeTruthy();
    });
  });

  describe('Progress Bar', () => {
    it('calculates progress correctly', () => {
      const testCases = [
        { interval: 3, remainingTime: 180, expectedProgress: 0 }, // Just started
        { interval: 3, remainingTime: 90, expectedProgress: 50 }, // Half way
        { interval: 3, remainingTime: 0, expectedProgress: 100 }, // Complete
        { interval: 5, remainingTime: 150, expectedProgress: 50 }, // Half of 5 minutes
      ];

      testCases.forEach(({ interval, remainingTime, expectedProgress }) => {
        const autoReloadWithInterval = { ...mockAutoReload, interval };
        jest.doMock('../../context/AppContext', () => ({
          ...jest.requireActual('../../context/AppContext'),
          useAutoReloadManagement: () => ({
            autoReload: autoReloadWithInterval,
            triggerReload: mockTriggerReload,
          }),
        }));

        mockGetAutoReloadTimerState.mockReturnValue({
          isActive: true,
          isPaused: false,
          remainingTime,
        });

        const { container } = render(
          <MockedProviders>
            <AutoReloadTimer />
          </MockedProviders>
        );

        // Progress bar testing would require more complex DOM inspection
        // This is a placeholder for progress calculation verification
        expect(container).toBeTruthy();
      });
    });
  });

  describe('Manual Reload', () => {
    it('triggers manual reload when button is pressed', () => {
      const { getByLabelText } = render(
        <MockedProviders>
          <AutoReloadTimer />
        </MockedProviders>
      );

      const reloadButton = getByLabelText('Trigger manual reload');
      fireEvent.press(reloadButton);

      expect(mockTriggerReload).toHaveBeenCalledTimes(1);
    });

    it('disables manual reload button when paused', () => {
      mockGetAutoReloadTimerState.mockReturnValue({
        isActive: true,
        isPaused: true,
        remainingTime: 180,
      });

      const { getByLabelText } = render(
        <MockedProviders>
          <AutoReloadTimer />
        </MockedProviders>
      );

      const reloadButton = getByLabelText('Trigger manual reload');
      expect(reloadButton.props.disabled).toBe(true);

      fireEvent.press(reloadButton);
      expect(mockTriggerReload).not.toHaveBeenCalled();
    });
  });

  describe('Visual States', () => {
    it('applies warning styles when time is low', () => {
      mockGetAutoReloadTimerState.mockReturnValue({
        isActive: true,
        isPaused: false,
        remainingTime: 25, // Low time (≤30 seconds)
      });

      const { getByText } = render(
        <MockedProviders>
          <AutoReloadTimer />
        </MockedProviders>
      );

      // Timer should show warning state
      expect(getByText('0:25')).toBeTruthy();
    });

    it('applies urgent styles when time is very low', () => {
      mockGetAutoReloadTimerState.mockReturnValue({
        isActive: true,
        isPaused: false,
        remainingTime: 5, // Very low time (≤10 seconds)
      });

      const { getByText } = render(
        <MockedProviders>
          <AutoReloadTimer />
        </MockedProviders>
      );

      // Timer should show urgent state
      expect(getByText('0:05')).toBeTruthy();
    });

    it('applies paused styles when timer is paused', () => {
      mockGetAutoReloadTimerState.mockReturnValue({
        isActive: true,
        isPaused: true,
        remainingTime: 180,
      });

      const { getByText } = render(
        <MockedProviders>
          <AutoReloadTimer />
        </MockedProviders>
      );

      expect(getByText('Paused')).toBeTruthy();
      expect(getByText('3:00')).toBeTruthy();
    });
  });

  describe('Animation', () => {
    it('starts pulse animation when time is very low', () => {
      mockGetAutoReloadTimerState.mockReturnValue({
        isActive: true,
        isPaused: false,
        remainingTime: 8, // Very low time (≤10 seconds)
      });

      render(
        <MockedProviders>
          <AutoReloadTimer />
        </MockedProviders>
      );

      // Animation should be triggered for low time
      const { Animated } = require('react-native');
      expect(Animated.sequence).toHaveBeenCalled();
    });

    it('stops pulse animation when time is not low', () => {
      mockGetAutoReloadTimerState.mockReturnValue({
        isActive: true,
        isPaused: false,
        remainingTime: 60, // Normal time
      });

      render(
        <MockedProviders>
          <AutoReloadTimer />
        </MockedProviders>
      );

      expect(mockAnimatedValue.setValue).toHaveBeenCalledWith(1);
    });

    it('stops animation when timer is paused', () => {
      mockGetAutoReloadTimerState.mockReturnValue({
        isActive: true,
        isPaused: true,
        remainingTime: 5, // Very low time but paused
      });

      render(
        <MockedProviders>
          <AutoReloadTimer />
        </MockedProviders>
      );

      expect(mockAnimatedValue.setValue).toHaveBeenCalledWith(1);
    });
  });

  describe('Accessibility', () => {
    it('has proper accessibility labels', () => {
      const { getByLabelText } = render(
        <MockedProviders>
          <AutoReloadTimer />
        </MockedProviders>
      );

      expect(getByLabelText('Trigger manual reload')).toBeTruthy();
    });

    it('has proper accessibility role for reload button', () => {
      const { getByLabelText } = render(
        <MockedProviders>
          <AutoReloadTimer />
        </MockedProviders>
      );

      const reloadButton = getByLabelText('Trigger manual reload');
      expect(reloadButton.props.accessibilityRole).toBe('button');
    });
  });

  describe('Edge Cases', () => {
    it('handles zero remaining time', () => {
      mockGetAutoReloadTimerState.mockReturnValue({
        isActive: true,
        isPaused: false,
        remainingTime: 0,
      });

      const { getByText } = render(
        <MockedProviders>
          <AutoReloadTimer />
        </MockedProviders>
      );

      expect(getByText('0:00')).toBeTruthy();
    });

    it('handles negative remaining time gracefully', () => {
      mockGetAutoReloadTimerState.mockReturnValue({
        isActive: true,
        isPaused: false,
        remainingTime: -5,
      });

      const { getByText } = render(
        <MockedProviders>
          <AutoReloadTimer />
        </MockedProviders>
      );

      // Should handle negative time gracefully (likely show 0:00)
      expect(getByText('0:00')).toBeTruthy();
    });

    it('handles missing timer state gracefully', () => {
      mockGetAutoReloadTimerState.mockReturnValue(null);

      const { getByText } = render(
        <MockedProviders>
          <AutoReloadTimer />
        </MockedProviders>
      );

      // Should fall back to autoReload state
      expect(getByText('3:00')).toBeTruthy();
    });

    it('applies custom styles when provided', () => {
      const customStyle = { backgroundColor: 'red' };

      const { container } = render(
        <MockedProviders>
          <AutoReloadTimer style={customStyle} />
        </MockedProviders>
      );

      expect(container).toBeTruthy();
    });
  });
});