import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import DisplayModeToggle from '../DisplayModeToggle';
import { AppProvider } from '../../context/AppContext';
import { ToastProvider } from '../../context/ToastContext';

// Mock the context to provide a controlled environment
const MockedProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ToastProvider>
    <AppProvider>
      {children}
    </AppProvider>
  </ToastProvider>
);

describe('DisplayModeToggle', () => {
  it('renders correctly with default mobile mode', () => {
    const { getByText, getByRole } = render(
      <MockedProviders>
        <DisplayModeToggle />
      </MockedProviders>
    );

    expect(getByText('Display Mode')).toBeTruthy();
    expect(getByText('Mobile')).toBeTruthy();
    expect(getByText('Desktop')).toBeTruthy();
    expect(getByRole('switch')).toBeTruthy();
  });

  it('shows correct description for mobile mode', () => {
    const { getByText } = render(
      <MockedProviders>
        <DisplayModeToggle showDescription={true} />
      </MockedProviders>
    );

    expect(getByText(/mobile-optimized version/)).toBeTruthy();
    expect(getByText(/automatically reload all WebViews/)).toBeTruthy();
  });

  it('toggles between mobile and desktop modes', () => {
    const { getByRole, getByText } = render(
      <MockedProviders>
        <DisplayModeToggle showDescription={true} />
      </MockedProviders>
    );

    const toggle = getByRole('switch');
    
    // Initially should be mobile mode (switch off)
    expect(getByText(/mobile-optimized version/)).toBeTruthy();
    
    // Toggle to desktop mode
    fireEvent(toggle, 'valueChange', true);
    
    // Should now show desktop description
    expect(getByText(/desktop version with full features/)).toBeTruthy();
  });

  it('shows visual indicators for current mode', () => {
    const { getByText } = render(
      <MockedProviders>
        <DisplayModeToggle />
      </MockedProviders>
    );

    expect(getByText('Mobile View')).toBeTruthy();
    expect(getByText('Desktop View')).toBeTruthy();
    expect(getByText('Touch-optimized layout')).toBeTruthy();
    expect(getByText('Full-featured layout')).toBeTruthy();
  });
});