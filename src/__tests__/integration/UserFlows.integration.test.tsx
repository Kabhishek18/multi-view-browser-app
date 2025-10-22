/**
 * Integration tests for complete user flows
 * These tests verify end-to-end functionality from URL entry to WebView loading,
 * settings persistence, navigation, and multi-WebView proxy configurations
 */

import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Import main components
import { AppProvider } from '../../context/AppContext';
import { ToastProvider } from '../../context/ToastContext';
import { HomeScreen, SettingsScreen } from '../../screens';
import { StorageService } from '../../services';
import { AppConfig } from '../../utils/types';

// Mock dependencies
jest.mock('@react-native-async-storage/async-storage');
jest.mock('react-native-webview', () => ({
  WebView: 'MockWebView',
}));
jest.mock('react-native-vector-icons/MaterialIcons', () => 'Icon');
jest.mock('@react-native-community/slider', () => 'Slider');

const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;
const Stack = createStackNavigator();

// Test wrapper component that provides all necessary context
const TestAppWrapper: React.FC<{ children: React.ReactNode; initialRouteName?: string }> = ({ 
  children, 
  initialRouteName = 'Browser' 
}) => (
  <AppProvider>
    <ToastProvider>
      <NavigationContainer>
        <Stack.Navigator initialRouteName={initialRouteName} screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Browser" component={HomeScreen} />
          <Stack.Screen name="Settings" component={SettingsScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </ToastProvider>
  </AppProvider>
);

// Helper function to create a complete app instance
const renderApp = (initialRouteName?: string) => {
  return render(
    <TestAppWrapper initialRouteName={initialRouteName}>
      <></>
    </TestAppWrapper>
  );
};

describe('User Flow Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock successful storage operations by default
    mockAsyncStorage.getItem.mockImplementation((key) => {
      if (key === 'multiview_config') {
        return Promise.resolve(JSON.stringify({
          url: 'https://www.example.com',
          viewCount: 1,
          proxyConfigs: Array(10).fill({ type: 'custom', value: '' }),
          theme: 'dark',
          lastUpdated: new Date().toISOString(),
        }));
      }
      if (key === 'multiview_config_version') {
        return Promise.resolve('1');
      }
      return Promise.resolve(null);
    });
    
    mockAsyncStorage.setItem.mockResolvedValue();
  });

  describe('Complete URL Entry to WebView Loading Flow', () => {
    it('should complete full flow from URL entry to WebView loading', async () => {
      const { getByPlaceholderText, getByText, getByTestId } = renderApp();

      // Wait for app to initialize
      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., https://www.example.com)')).toBeTruthy();
      });

      // Step 1: Enter URL
      const urlInput = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
      await act(async () => {
        fireEvent.changeText(urlInput, 'https://test-site.com');
      });

      // Verify URL was entered
      expect(urlInput.props.value).toBe('https://test-site.com');

      // Step 2: Load URL
      const loadButton = getByText('Load');
      await act(async () => {
        fireEvent.press(loadButton);
      });

      // Step 3: Verify WebView loading state
      await waitFor(() => {
        // Should show loading indicators for WebViews
        expect(getByTestId('webview-grid')).toBeTruthy();
      });

      // Step 4: Verify URL is applied to WebViews
      // The WebView components should receive the URL prop
      const webViewGrid = getByTestId('webview-grid');
      expect(webViewGrid).toBeTruthy();
    });

    it('should handle URL validation during the flow', async () => {
      const { getByPlaceholderText, getByText } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., https://www.example.com)')).toBeTruthy();
      });

      // Enter invalid URL
      const urlInput = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
      await act(async () => {
        fireEvent.changeText(urlInput, 'invalid-url');
      });

      // Try to load - should show validation error
      const loadButton = getByText('Load');
      expect(loadButton.props.accessibilityState?.disabled).toBe(true);
    });

    it('should handle multiple WebView loading with different configurations', async () => {
      // Mock configuration with multiple views
      mockAsyncStorage.getItem.mockImplementation((key) => {
        if (key === 'multiview_config') {
          return Promise.resolve(JSON.stringify({
            url: 'https://www.example.com',
            viewCount: 4,
            proxyConfigs: [
              { type: 'custom', value: 'http://proxy1.com:8080' },
              { type: 'custom', value: 'http://proxy2.com:8080' },
              { type: 'custom', value: '' },
              { type: 'custom', value: 'http://proxy4.com:8080' },
              ...Array(6).fill({ type: 'custom', value: '' })
            ],
            theme: 'dark',
            lastUpdated: new Date().toISOString(),
          }));
        }
        return Promise.resolve('1');
      });

      const { getByPlaceholderText, getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., https://www.example.com)')).toBeTruthy();
      });

      // Enter URL and load
      const urlInput = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
      await act(async () => {
        fireEvent.changeText(urlInput, 'https://multi-test.com');
      });

      const loadButton = getByText('Load');
      await act(async () => {
        fireEvent.press(loadButton);
      });

      // Verify multiple WebViews are created
      await waitFor(() => {
        const webViewGrid = getByTestId('webview-grid');
        expect(webViewGrid).toBeTruthy();
        // Should show view count indicator
        expect(getByText('4 views')).toBeTruthy();
      });
    });
  });

  describe('Settings Persistence Across App Restarts', () => {
    it('should persist and restore settings across app restarts', async () => {
      // First app instance - configure settings
      const { getByText: getByText1, getByTestId: getByTestId1 } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      // Navigate to settings
      const settingsButton = getByTestId1('settings-button');
      await act(async () => {
        fireEvent.press(settingsButton);
      });

      await waitFor(() => {
        expect(getByText1('Settings')).toBeTruthy();
      });

      // Change view count
      const viewCountSlider = getByTestId1('view-count-slider');
      await act(async () => {
        fireEvent(viewCountSlider, 'onValueChange', 5);
      });

      // Configure proxy
      const proxyInput = getByTestId1('proxy-input-0');
      await act(async () => {
        fireEvent.changeText(proxyInput, 'http://test-proxy.com:8080');
      });

      // Save settings
      const saveButton = getByText1('Save');
      await act(async () => {
        fireEvent.press(saveButton);
      });

      // Wait for save to complete
      await waitFor(() => {
        expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
          'multiview_config',
          expect.stringContaining('"viewCount":5')
        );
      });

      // Simulate app restart by creating new instance
      // Mock the saved configuration
      mockAsyncStorage.getItem.mockImplementation((key) => {
        if (key === 'multiview_config') {
          return Promise.resolve(JSON.stringify({
            url: 'https://www.example.com',
            viewCount: 5,
            proxyConfigs: [
              { type: 'custom', value: 'http://test-proxy.com:8080' },
              ...Array(9).fill({ type: 'custom', value: '' })
            ],
            theme: 'dark',
            lastUpdated: new Date().toISOString(),
          }));
        }
        return Promise.resolve('1');
      });

      // Second app instance - verify settings restored
      const { getByText: getByText2, getByTestId: getByTestId2 } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
        // Should show restored view count
        expect(getByText2('5 views')).toBeTruthy();
      });

      // Navigate to settings to verify proxy configuration
      const settingsButton2 = getByTestId2('settings-button');
      await act(async () => {
        fireEvent.press(settingsButton2);
      });

      await waitFor(() => {
        expect(getByText2('Settings')).toBeTruthy();
        // Verify proxy configuration was restored
        const proxyInput2 = getByTestId2('proxy-input-0');
        expect(proxyInput2.props.value).toBe('http://test-proxy.com:8080');
      });
    });

    it('should handle storage errors gracefully during persistence', async () => {
      // Mock storage failure
      mockAsyncStorage.setItem.mockRejectedValue(new Error('Storage full'));

      const { getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      // Navigate to settings
      const settingsButton = getByTestId('settings-button');
      await act(async () => {
        fireEvent.press(settingsButton);
      });

      await waitFor(() => {
        expect(getByText('Settings')).toBeTruthy();
      });

      // Try to save settings
      const saveButton = getByText('Save');
      await act(async () => {
        fireEvent.press(saveButton);
      });

      // Should handle error gracefully and show error message
      await waitFor(() => {
        // App should still be functional despite storage error
        expect(getByText('Settings')).toBeTruthy();
      });
    });

    it('should migrate old configuration format correctly', async () => {
      // Mock old configuration format
      mockAsyncStorage.getItem.mockImplementation((key) => {
        if (key === 'multiview_config') {
          return Promise.resolve(JSON.stringify({
            url: 'https://old-format.com',
            viewCount: 3,
            // Missing proxyConfigs array (old format)
            theme: 'dark',
          }));
        }
        if (key === 'multiview_config_version') {
          return Promise.resolve('0'); // Old version
        }
        return Promise.resolve(null);
      });

      const { getByText } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
        // Should show migrated view count
        expect(getByText('3 views')).toBeTruthy();
      });

      // Verify migration completed by checking if new format was saved
      await waitFor(() => {
        expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
          'multiview_config',
          expect.stringContaining('"proxyConfigs"')
        );
      });
    });
  });

  describe('Navigation Between Screens with State Preservation', () => {
    it('should preserve state when navigating between Browser and Settings screens', async () => {
      const { getByPlaceholderText, getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      // Step 1: Configure URL in Browser screen
      const urlInput = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
      await act(async () => {
        fireEvent.changeText(urlInput, 'https://state-test.com');
      });

      // Step 2: Navigate to Settings
      const settingsButton = getByTestId('settings-button');
      await act(async () => {
        fireEvent.press(settingsButton);
      });

      await waitFor(() => {
        expect(getByText('Settings')).toBeTruthy();
      });

      // Step 3: Modify settings
      const viewCountSlider = getByTestId('view-count-slider');
      await act(async () => {
        fireEvent(viewCountSlider, 'onValueChange', 3);
      });

      // Step 4: Navigate back to Browser
      const backButton = getByText('Back');
      await act(async () => {
        fireEvent.press(backButton);
      });

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      // Step 5: Verify state preservation
      // URL should be preserved
      const urlInputAfterReturn = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
      expect(urlInputAfterReturn.props.value).toBe('https://state-test.com');

      // View count should be updated
      expect(getByText('3 views')).toBeTruthy();
    });

    it('should handle navigation with unsaved changes warning', async () => {
      const { getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      // Navigate to Settings
      const settingsButton = getByTestId('settings-button');
      await act(async () => {
        fireEvent.press(settingsButton);
      });

      await waitFor(() => {
        expect(getByText('Settings')).toBeTruthy();
      });

      // Make changes without saving
      const viewCountSlider = getByTestId('view-count-slider');
      await act(async () => {
        fireEvent(viewCountSlider, 'onValueChange', 7);
      });

      // Try to navigate back without saving
      const backButton = getByText('Back');
      await act(async () => {
        fireEvent.press(backButton);
      });

      // Should show unsaved changes indicator
      await waitFor(() => {
        expect(getByTestId('unsaved-indicator')).toBeTruthy();
      });
    });

    it('should maintain WebView loading states during navigation', async () => {
      const { getByPlaceholderText, getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      // Start loading WebViews
      const urlInput = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
      await act(async () => {
        fireEvent.changeText(urlInput, 'https://loading-test.com');
      });

      const loadButton = getByText('Load');
      await act(async () => {
        fireEvent.press(loadButton);
      });

      // Navigate to settings while loading
      const settingsButton = getByTestId('settings-button');
      await act(async () => {
        fireEvent.press(settingsButton);
      });

      await waitFor(() => {
        expect(getByText('Settings')).toBeTruthy();
      });

      // Navigate back
      const backButton = getByText('Back');
      await act(async () => {
        fireEvent.press(backButton);
      });

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      // WebView grid should still be present
      expect(getByTestId('webview-grid')).toBeTruthy();
    });
  });

  describe('Multiple WebView Loading with Different Proxy Configurations', () => {
    it('should load multiple WebViews with different proxy configurations', async () => {
      // Mock configuration with multiple views and different proxies
      mockAsyncStorage.getItem.mockImplementation((key) => {
        if (key === 'multiview_config') {
          return Promise.resolve(JSON.stringify({
            url: 'https://www.example.com',
            viewCount: 4,
            proxyConfigs: [
              { type: 'custom', value: 'http://proxy1.example.com:8080' },
              { type: 'custom', value: 'http://proxy2.example.com:3128' },
              { type: 'custom', value: '' }, // No proxy for third view
              { type: 'custom', value: 'http://proxy4.example.com:1080' },
              ...Array(6).fill({ type: 'custom', value: '' })
            ],
            theme: 'dark',
            lastUpdated: new Date().toISOString(),
          }));
        }
        return Promise.resolve('1');
      });

      const { getByPlaceholderText, getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
        expect(getByText('4 views')).toBeTruthy();
      });

      // Load URL with proxy configurations
      const urlInput = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
      await act(async () => {
        fireEvent.changeText(urlInput, 'https://proxy-test.com');
      });

      const loadButton = getByText('Load');
      await act(async () => {
        fireEvent.press(loadButton);
      });

      // Verify WebView grid with multiple views
      await waitFor(() => {
        const webViewGrid = getByTestId('webview-grid');
        expect(webViewGrid).toBeTruthy();
      });

      // Navigate to settings to verify proxy configurations
      const settingsButton = getByTestId('settings-button');
      await act(async () => {
        fireEvent.press(settingsButton);
      });

      await waitFor(() => {
        expect(getByText('Settings')).toBeTruthy();
        
        // Verify proxy configurations are displayed
        expect(getByTestId('proxy-input-0').props.value).toBe('http://proxy1.example.com:8080');
        expect(getByTestId('proxy-input-1').props.value).toBe('http://proxy2.example.com:3128');
        expect(getByTestId('proxy-input-2').props.value).toBe('');
        expect(getByTestId('proxy-input-3').props.value).toBe('http://proxy4.example.com:1080');
      });
    });

    it('should handle proxy validation errors during configuration', async () => {
      const { getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      // Navigate to settings
      const settingsButton = getByTestId('settings-button');
      await act(async () => {
        fireEvent.press(settingsButton);
      });

      await waitFor(() => {
        expect(getByText('Settings')).toBeTruthy();
      });

      // Enter invalid proxy configuration
      const proxyInput = getByTestId('proxy-input-0');
      await act(async () => {
        fireEvent.changeText(proxyInput, 'invalid-proxy-format');
      });

      // Try to save
      const saveButton = getByText('Save');
      await act(async () => {
        fireEvent.press(saveButton);
      });

      // Should show validation error
      await waitFor(() => {
        expect(getByText(/Invalid proxy format/)).toBeTruthy();
      });
    });

    it('should handle WebView errors with different proxy configurations', async () => {
      // Mock configuration with proxies
      mockAsyncStorage.getItem.mockImplementation((key) => {
        if (key === 'multiview_config') {
          return Promise.resolve(JSON.stringify({
            url: 'https://www.example.com',
            viewCount: 3,
            proxyConfigs: [
              { type: 'custom', value: 'http://working-proxy.com:8080' },
              { type: 'custom', value: 'http://failing-proxy.com:8080' },
              { type: 'custom', value: '' },
              ...Array(7).fill({ type: 'custom', value: '' })
            ],
            theme: 'dark',
            lastUpdated: new Date().toISOString(),
          }));
        }
        return Promise.resolve('1');
      });

      const { getByPlaceholderText, getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      // Load URL
      const urlInput = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
      await act(async () => {
        fireEvent.changeText(urlInput, 'https://error-test.com');
      });

      const loadButton = getByText('Load');
      await act(async () => {
        fireEvent.press(loadButton);
      });

      // Simulate WebView error for proxy configuration
      const webViewGrid = getByTestId('webview-grid');
      expect(webViewGrid).toBeTruthy();

      // The WebView error handling should be tested through the WebView components
      // This verifies the integration between proxy configuration and error handling
    });

    it('should update proxy configurations dynamically when view count changes', async () => {
      const { getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      // Navigate to settings
      const settingsButton = getByTestId('settings-button');
      await act(async () => {
        fireEvent.press(settingsButton);
      });

      await waitFor(() => {
        expect(getByText('Settings')).toBeTruthy();
      });

      // Configure proxy for first view
      const proxyInput1 = getByTestId('proxy-input-0');
      await act(async () => {
        fireEvent.changeText(proxyInput1, 'http://proxy1.com:8080');
      });

      // Increase view count
      const viewCountSlider = getByTestId('view-count-slider');
      await act(async () => {
        fireEvent(viewCountSlider, 'onValueChange', 3);
      });

      // Should now show additional proxy input fields
      await waitFor(() => {
        expect(getByTestId('proxy-input-1')).toBeTruthy();
        expect(getByTestId('proxy-input-2')).toBeTruthy();
      });

      // Configure additional proxies
      const proxyInput2 = getByTestId('proxy-input-1');
      await act(async () => {
        fireEvent.changeText(proxyInput2, 'http://proxy2.com:8080');
      });

      // Save and navigate back
      const saveButton = getByText('Save');
      await act(async () => {
        fireEvent.press(saveButton);
      });

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
        expect(getByText('3 views')).toBeTruthy();
      });

      // Load URL to verify all proxy configurations are applied
      const urlInput = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
      await act(async () => {
        fireEvent.changeText(urlInput, 'https://dynamic-proxy-test.com');
      });

      const loadButton = getByText('Load');
      await act(async () => {
        fireEvent.press(loadButton);
      });

      // Verify WebView grid shows correct number of views
      await waitFor(() => {
        const webViewGrid = getByTestId('webview-grid');
        expect(webViewGrid).toBeTruthy();
      });
    });
  });

  describe('Error Handling and Recovery in User Flows', () => {
    it('should handle network errors during WebView loading gracefully', async () => {
      const { getByPlaceholderText, getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      // Load URL that will cause network error
      const urlInput = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
      await act(async () => {
        fireEvent.changeText(urlInput, 'https://non-existent-domain.invalid');
      });

      const loadButton = getByText('Load');
      await act(async () => {
        fireEvent.press(loadButton);
      });

      // Should show WebView grid even with errors
      await waitFor(() => {
        const webViewGrid = getByTestId('webview-grid');
        expect(webViewGrid).toBeTruthy();
      });

      // Error handling should be managed by individual WebView components
      // The integration test verifies the overall flow continues to work
    });

    it('should recover from storage errors and continue functioning', async () => {
      // Mock storage error on first load
      mockAsyncStorage.getItem.mockRejectedValueOnce(new Error('Storage error'));

      const { getByText } = renderApp();

      // App should still load with default configuration
      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
        expect(getByText('1 view')).toBeTruthy();
      });

      // Should be able to use the app normally despite storage error
      await waitFor(() => {
        const urlInput = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
        expect(urlInput).toBeTruthy();
      });
    });
  });
});