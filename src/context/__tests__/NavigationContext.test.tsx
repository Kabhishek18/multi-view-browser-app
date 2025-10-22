import React from 'react';
import { render, act, waitFor } from '@testing-library/react-native';
import { AppProvider, useNavigationManagement, useAppState } from '../AppContext';
import { Text } from 'react-native';

// Test component that uses navigation management
const TestNavigationComponent: React.FC = () => {
  const { navigationState, updateActiveTab, getTabBadge } = useNavigationManagement();
  const appState = useAppState();
  
  // Don't render until app is initialized
  if (!navigationState) {
    return <Text testID="loading">Loading...</Text>;
  }
  
  return (
    <>
      <Text testID="active-tab">{navigationState.activeTab}</Text>
      <Text testID="tab-history">{navigationState.tabHistory.join(',')}</Text>
      <Text testID="history-badge">{getTabBadge('History').show ? 'visible' : 'hidden'}</Text>
      <Text testID="performance-badge">{getTabBadge('Performance').show ? 'visible' : 'hidden'}</Text>
    </>
  );
};

describe('Navigation Context Integration', () => {
  it('should provide navigation state and methods', async () => {
    const { getByTestId } = render(
      <AppProvider>
        <TestNavigationComponent />
      </AppProvider>
    );

    // Wait for initialization
    await waitFor(() => {
      expect(getByTestId('active-tab')).toBeTruthy();
    });

    // Check initial state
    expect(getByTestId('active-tab').children[0]).toBe('Home');
    expect(getByTestId('tab-history').children[0]).toBe('Home');
    expect(getByTestId('history-badge').children[0]).toBe('hidden');
    expect(getByTestId('performance-badge').children[0]).toBe('hidden');
  });

  it('should update navigation state when switching tabs', async () => {
    let navigationMethods: any;
    
    const TestComponent: React.FC = () => {
      navigationMethods = useNavigationManagement();
      return <TestNavigationComponent />;
    };

    const { getByTestId } = render(
      <AppProvider>
        <TestComponent />
      </AppProvider>
    );

    // Wait for initialization
    await waitFor(() => {
      expect(getByTestId('active-tab')).toBeTruthy();
      expect(navigationMethods).toBeTruthy();
    });

    // Switch to History tab
    await act(async () => {
      navigationMethods.updateActiveTab('History');
    });

    expect(getByTestId('active-tab').children[0]).toBe('History');
    expect(getByTestId('tab-history').children[0]).toBe('History,Home');
  });

  it('should handle tab state updates', async () => {
    let navigationMethods: any;
    
    const TestComponent: React.FC = () => {
      navigationMethods = useNavigationManagement();
      const { navigationState } = navigationMethods;
      
      if (!navigationState) {
        return <Text testID="loading">Loading...</Text>;
      }
      
      return (
        <>
          <TestNavigationComponent />
          <Text testID="history-search">
            {navigationState.tabStates.History?.searchQuery || 'empty'}
          </Text>
        </>
      );
    };

    const { getByTestId } = render(
      <AppProvider>
        <TestComponent />
      </AppProvider>
    );

    // Wait for initialization
    await waitFor(() => {
      expect(getByTestId('active-tab')).toBeTruthy();
      expect(navigationMethods).toBeTruthy();
    });

    // Update tab state
    await act(async () => {
      navigationMethods.updateTabState('History', { searchQuery: 'test search' });
    });

    expect(getByTestId('history-search').children[0]).toBe('test search');
  });

  it('should reset navigation state', async () => {
    let navigationMethods: any;
    
    const TestComponent: React.FC = () => {
      navigationMethods = useNavigationManagement();
      return <TestNavigationComponent />;
    };

    const { getByTestId } = render(
      <AppProvider>
        <TestComponent />
      </AppProvider>
    );

    // Wait for initialization
    await waitFor(() => {
      expect(getByTestId('active-tab')).toBeTruthy();
      expect(navigationMethods).toBeTruthy();
    });

    // Make some changes
    await act(async () => {
      navigationMethods.updateActiveTab('Performance');
      navigationMethods.updateTabState('History', { searchQuery: 'test' });
    });

    expect(getByTestId('active-tab').children[0]).toBe('Performance');

    // Reset state
    await act(async () => {
      navigationMethods.resetTabState();
    });

    expect(getByTestId('active-tab').children[0]).toBe('Home');
    expect(getByTestId('tab-history').children[0]).toBe('Home');
  });
});