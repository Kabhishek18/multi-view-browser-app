import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import PerformanceToast from '../PerformanceToast';

// Mock react-native-vector-icons
jest.mock('react-native-vector-icons/MaterialIcons', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return ({ name, size, color, ...props }: any) => (
    <Text testID={`icon-${name}`} {...props}>
      {name}
    </Text>
  );
});

describe('PerformanceToast', () => {
  const mockOnDismiss = jest.fn();
  const mockOnOptimize = jest.fn();

  beforeEach(() => {
    mockOnDismiss.mockClear();
    mockOnOptimize.mockClear();
  });

  it('renders when visible', () => {
    const { getByText } = render(
      <PerformanceToast
        visible={true}
        type="memory"
        severity="high"
        message="High memory usage detected"
        onDismiss={mockOnDismiss}
        onOptimize={mockOnOptimize}
      />
    );

    expect(getByText('High memory usage detected')).toBeTruthy();
  });

  it('does not render when not visible', () => {
    const { queryByText } = render(
      <PerformanceToast
        visible={false}
        type="memory"
        severity="high"
        message="High memory usage detected"
        onDismiss={mockOnDismiss}
        onOptimize={mockOnOptimize}
      />
    );

    expect(queryByText('High memory usage detected')).toBeNull();
  });

  it('calls onDismiss when dismiss button is pressed', () => {
    const { getByLabelText } = render(
      <PerformanceToast
        visible={true}
        type="memory"
        severity="high"
        message="High memory usage detected"
        onDismiss={mockOnDismiss}
        onOptimize={mockOnOptimize}
      />
    );

    const dismissButton = getByLabelText('Dismiss notification');
    fireEvent.press(dismissButton);

    expect(mockOnDismiss).toHaveBeenCalledTimes(1);
  });

  it('calls onOptimize when optimize button is pressed', () => {
    const { getByLabelText } = render(
      <PerformanceToast
        visible={true}
        type="memory"
        severity="high"
        message="High memory usage detected"
        onDismiss={mockOnDismiss}
        onOptimize={mockOnOptimize}
      />
    );

    const optimizeButton = getByLabelText('Optimize performance');
    fireEvent.press(optimizeButton);

    expect(mockOnOptimize).toHaveBeenCalledTimes(1);
  });

  it('shows correct icon for different types and severities', () => {
    const { getByTestId, rerender } = render(
      <PerformanceToast
        visible={true}
        type="memory"
        severity="critical"
        message="Critical memory usage"
        onDismiss={mockOnDismiss}
      />
    );

    expect(getByTestId('icon-error')).toBeTruthy();

    rerender(
      <PerformanceToast
        visible={true}
        type="cpu"
        severity="high"
        message="High CPU usage"
        onDismiss={mockOnDismiss}
      />
    );

    expect(getByTestId('icon-warning')).toBeTruthy();

    rerender(
      <PerformanceToast
        visible={true}
        type="network"
        severity="medium"
        message="Network activity"
        onDismiss={mockOnDismiss}
      />
    );

    expect(getByTestId('icon-network-check')).toBeTruthy();
  });

  it('hides optimize button when showOptimizeButton is false', () => {
    const { queryByLabelText } = render(
      <PerformanceToast
        visible={true}
        type="memory"
        severity="high"
        message="High memory usage detected"
        onDismiss={mockOnDismiss}
        onOptimize={mockOnOptimize}
        showOptimizeButton={false}
      />
    );

    expect(queryByLabelText('Optimize performance')).toBeNull();
  });

  it('hides optimize button when onOptimize is not provided', () => {
    const { queryByLabelText } = render(
      <PerformanceToast
        visible={true}
        type="memory"
        severity="high"
        message="High memory usage detected"
        onDismiss={mockOnDismiss}
      />
    );

    expect(queryByLabelText('Optimize performance')).toBeNull();
  });
});