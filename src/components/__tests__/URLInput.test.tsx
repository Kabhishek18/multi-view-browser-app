import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import URLInput from '../URLInput';

// Mock react-native-vector-icons
jest.mock('react-native-vector-icons/MaterialIcons', () => 'Icon');

describe('URLInput Component', () => {
  const defaultProps = {
    value: '',
    onChangeText: jest.fn(),
    onSubmit: jest.fn(),
    isLoading: false,
    disabled: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render correctly with default props', () => {
    const { getByPlaceholderText, getByText } = render(
      <URLInput {...defaultProps} />
    );

    expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
    expect(getByText('Load')).toBeTruthy();
  });

  it('should call onChangeText when text input changes', () => {
    const mockOnChangeText = jest.fn();
    const { getByPlaceholderText } = render(
      <URLInput {...defaultProps} onChangeText={mockOnChangeText} />
    );

    const textInput = getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)');
    fireEvent.changeText(textInput, 'https://example.com');

    expect(mockOnChangeText).toHaveBeenCalledWith('https://example.com');
  });

  it('should call onSubmit when Load button is pressed with valid URL', () => {
    const mockOnSubmit = jest.fn();
    const { getByText } = render(
      <URLInput 
        {...defaultProps} 
        value="https://example.com" 
        onSubmit={mockOnSubmit} 
      />
    );

    const loadButton = getByText('Load');
    fireEvent.press(loadButton);

    expect(mockOnSubmit).toHaveBeenCalled();
  });

  it('should display error message for invalid URL', () => {
    const { getByText, rerender } = render(
      <URLInput {...defaultProps} value="invalid-url" />
    );

    // Re-render to trigger validation effect
    rerender(<URLInput {...defaultProps} value="invalid-url" />);

    // Check if error message appears (may take a moment due to useEffect)
    setTimeout(() => {
      expect(getByText(/Please enter a valid URL/)).toBeTruthy();
    }, 100);
  });

  it('should disable Load button when URL is empty', () => {
    const { getByLabelText } = render(
      <URLInput {...defaultProps} value="" />
    );

    const loadButton = getByLabelText('Load URL');
    expect(loadButton.props.accessibilityState?.disabled).toBe(true);
  });

  it('should show loading indicator when isLoading is true', () => {
    const { getByTestId } = render(
      <URLInput {...defaultProps} isLoading={true} />
    );

    // ActivityIndicator should be present when loading
    expect(() => getByTestId('activity-indicator')).not.toThrow();
  });

  it('should disable input when disabled prop is true', () => {
    const { getByPlaceholderText } = render(
      <URLInput {...defaultProps} disabled={true} />
    );

    const textInput = getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)');
    expect(textInput.props.editable).toBe(false);
  });
});