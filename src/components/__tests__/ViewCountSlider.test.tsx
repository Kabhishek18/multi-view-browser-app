import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import ViewCountSlider from '../ViewCountSlider';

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

// Mock the slider component since it's a native component
jest.mock('@react-native-community/slider', () => {
  const MockSlider = ({ onValueChange, onSlidingComplete, value, ...props }: any) => {
    const React = require('react');
    const { View, TouchableOpacity, Text } = require('react-native');
    
    return (
      <View testID="mock-slider">
        <TouchableOpacity
          testID="slider-increment"
          onPress={() => {
            const newValue = Math.min(20, value + 1);
            onValueChange?.(newValue);
            onSlidingComplete?.(newValue);
          }}
        >
          <Text>+</Text>
        </TouchableOpacity>
        <Text testID="slider-value">{value}</Text>
        <TouchableOpacity
          testID="slider-decrement"
          onPress={() => {
            const newValue = Math.max(1, value - 1);
            onValueChange?.(newValue);
            onSlidingComplete?.(newValue);
          }}
        >
          <Text>-</Text>
        </TouchableOpacity>
      </View>
    );
  };
  return MockSlider;
});

describe('ViewCountSlider', () => {
  const mockOnValueChange = jest.fn();

  beforeEach(() => {
    mockOnValueChange.mockClear();
  });

  it('renders with initial value', () => {
    const { getByText, getByTestId } = render(
      <ViewCountSlider value={3} onValueChange={mockOnValueChange} />
    );

    expect(getByText('Number of Views')).toBeTruthy();
    expect(getByTestId('slider-value')).toHaveTextContent('3');
  });

  it('calls onValueChange when slider value changes', () => {
    const { getByTestId } = render(
      <ViewCountSlider value={3} onValueChange={mockOnValueChange} />
    );

    const incrementButton = getByTestId('slider-increment');
    fireEvent.press(incrementButton);

    expect(mockOnValueChange).toHaveBeenCalledWith(4);
  });

  it('displays correct range labels', () => {
    const { getByText } = render(
      <ViewCountSlider value={5} onValueChange={mockOnValueChange} />
    );

    expect(getByText('1')).toBeTruthy();
    expect(getByText('20')).toBeTruthy();
  });

  it('shows preview when enabled', () => {
    const { getByText } = render(
      <ViewCountSlider value={4} onValueChange={mockOnValueChange} showPreview={true} />
    );

    expect(getByText('Grid Preview')).toBeTruthy();
    expect(getByText('4 views • 2×2 grid')).toBeTruthy();
  });

  it('hides preview when disabled', () => {
    const { queryByText } = render(
      <ViewCountSlider value={4} onValueChange={mockOnValueChange} showPreview={false} />
    );

    expect(queryByText('Grid Preview')).toBeNull();
  });

  it('updates display value when prop changes', () => {
    const { getByTestId, rerender } = render(
      <ViewCountSlider value={3} onValueChange={mockOnValueChange} />
    );

    expect(getByTestId('slider-value')).toHaveTextContent('3');

    rerender(
      <ViewCountSlider value={7} onValueChange={mockOnValueChange} />
    );

    expect(getByTestId('slider-value')).toHaveTextContent('7');
  });

  it('shows performance warning for high view counts', () => {
    const { getByText } = render(
      <ViewCountSlider value={15} onValueChange={mockOnValueChange} showPerformanceWarnings={true} />
    );

    expect(getByText('Very high view count - significant performance impact expected')).toBeTruthy();
  });

  it('shows memory usage indicator', () => {
    const { getByText } = render(
      <ViewCountSlider value={10} onValueChange={mockOnValueChange} currentMemoryUsage={100} />
    );

    expect(getByText('Estimated Memory Usage')).toBeTruthy();
    expect(getByText(/Current: 100MB \+ Estimated: \d+MB/)).toBeTruthy();
  });

  it('hides performance warning when disabled', () => {
    const { queryByText } = render(
      <ViewCountSlider value={15} onValueChange={mockOnValueChange} showPerformanceWarnings={false} />
    );

    expect(queryByText('Very high view count - significant performance impact expected')).toBeNull();
  });

  it('supports extended grid layouts for up to 20 views', () => {
    const { getByText } = render(
      <ViewCountSlider value={20} onValueChange={mockOnValueChange} showPreview={true} />
    );

    expect(getByText('20 views • 4×5 grid')).toBeTruthy();
  });
});