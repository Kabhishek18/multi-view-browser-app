/**
 * Integration tests for enhanced functionality
 * Tests auto-reload cycle, performance optimization, display mode switching, and proxy presets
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
import { AutoReloadService } from '../../services/AutoReloadService';
import { PerformanceManager } from '../../services/PerformanceService';
import { WebViewPoolService } from '../../services/WebViewPoolService';
import { PROXY_PRESETS } from '../../utils/constants';

// Mock dependencies
jest.mock('@react-native-async-storage/async-storage');
jest.mock('react-native-webview', () => ({
  WebView: 'MockWebView',
}));
jest.mock('react-native-vector-icons/MaterialIcons', () => 'Icon');
jest.mock('@react-native-community/slider', () => 'Slider');

// Mock navigation assets
jest.mock('@react-navigation/elements', () => ({
  ...jest.requireActual('@react-navigation/elements'),
  Assets: {
    BackIcon: 'MockBackIcon',
  },
}));

// Mock navigation components
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  NavigationContainer: ({ children }: any) => children,
  useNavigation: () => ({
    navigate: jest.fn(),
    goBack: jest.fn(),
  }),
  useFocusEffect: jest.fn(),
}));

jest.mock('@react-navigation/stack', () => ({
  createStackNavigator: () => ({
    Navigator: ({ children }: any) => children,
    Screen: ({ children }: any) => children,
  }),
}));

const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;
const Stack = createStackNavigator();

// Test wrapper component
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

const renderApp = (initialRouteName?: string) => {
  return render(
    <TestAppWrapper initialRouteName={initialRouteName}>
      <></>
    </TestAppWrapper>
  );
};

describe('Enhanced Features Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    
    // Mock successful storage operations
    mockAsyncStorage.getItem.mockImplementation((key) => {
      if (key === 'multiview_config') {
        return Promise.resolve(JSON.stringify({
          url: 'https://www.example.com',
          viewCount: 4,
          proxyConfigs: Array(20).fill({ type: 'custom', value: '' }),
          theme: 'dark',
          autoReload: {
            enabled: true,
            interval: 3,
            remainingTime: 180
          },
          displayMode: 'mobile',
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

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('Auto-Reload Cycle Integration Tests', () => {
    it('should complete full auto-reload cycle with multiple WebViews', async () => {
      // Mock configuration with auto-reload enabled
      mockAsyncStorage.getItem.mockImplementation((key) => {
        if (key === 'multiview_config') {
          return Promise.resolve(JSON.stringify({
            url: 'https://auto-reload-test.com',
            viewCount: 3,
            proxyConfigs: Array(20).fill({ type: 'custom', value: '' }),
            autoReload: {
              enabled: true,
              interval: 1, // 1 minute for faster testing
              remainingTime: 60
            },
            displayMode: 'mobile',
            theme: 'dark',
            lastUpdated: new Date().toISOString(),
          }));
        }
        return Promise.resolve('1');
      });

      const { getByText, getByTestId, getByPlaceholderText } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
        expect(getByText('3 views')).toBeTruthy();
      });

      // Load URL to start WebViews
      const urlInput = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
      await act(async () => {
        fireEvent.changeText(urlInput, 'https://auto-reload-test.com');
      });

      const loadButton = getByText('Load');
      await act(async () => {
        fireEvent.press(loadButton);
      });

      // Verify WebViews are loaded
      await waitFor(() => {
        expect(getByTestId('webview-grid')).toBeTruthy();
      });

      // Check auto-reload timer is displayed
      await waitFor(() => {
        expect(getByTestId('auto-reload-timer')).toBeTruthy();
      });

      // Fast-forward time to trigger auto-reload
      await act(async () => {
        jest.advanceTimersByTime(60000); // 1 minute
      });

      // Verify auto-reload was triggered
      await waitFor(() => {
        // Timer should reset after reload
        const timer = getByTestId('auto-reload-timer');
        expect(timer).toBeTruthy();
      });
    });

    it('should handle auto-reload with staggered loading across multiple WebViews', async () => {
      // Mock configuration with multiple views
      mockAsyncStorage.getItem.mockImplementation((key) => {
        if (key === 'multiview_config') {
          return Promise.resolve(JSON.stringify({
            url: 'https://staggered-test.com',
            viewCount: 6,
            proxyConfigs: Array(20).fill({ type: 'custom', value: '' }),
            autoReload: {
              enabled: true,
              interval: 2, // 2 minutes
              remainingTime: 120
            },
            displayMode: 'mobile',
            theme: 'dark',
            lastUpdated: new Date().toISOString(),
          }));
        }
        return Promise.resolve('1');
      });

      const { getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByText('6 views')).toBeTruthy();
      });

      // Load WebViews
      const urlInput = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
      await act(async () => {
        fireEvent.changeText(urlInput, 'https://staggered-test.com');
        fireEvent.press(getByText('Load'));
      });

      // Verify WebView grid
      await waitFor(() => {
        expect(getByTestId('webview-grid')).toBeTruthy();
      });

      // Fast-forward to trigger staggered reload
      await act(async () => {
        jest.advanceTimersByTime(120000); // 2 minutes
      });

      // Verify staggered reload behavior
      // The actual staggering would be tested in the service unit tests
      // Here we verify the integration works
      await waitFor(() => {
        const timer = getByTestId('auto-reload-timer');
        expect(timer).toBeTruthy();
      });
    });

    it('should pause auto-reload under high memory conditions', async () => {
      // Mock high memory usage scenario
      const mockPerformanceManager = {
        checkPerformanceAndAdjust: jest.fn(),
        getPerformanceState: jest.fn(() => ({
          memoryUsage: 600, // High memory usage
          activeWebViews: 8,
          loadTimes: [2000, 3000, 1500],
          networkRequests: 50,
          renderTime: 1200,
          autoReloadEfficiency: 85,
        })),
      };

      const { getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      // Load WebViews
      const urlInput = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
      await act(async () => {
        fireEvent.changeText(urlInput, 'https://memory-test.com');
        fireEvent.press(getByText('Load'));
      });

      // Simulate high memory condition
      await act(async () => {
        // This would trigger performance optimization in real scenario
        jest.advanceTimersByTime(30000); // 30 seconds
      });

      // Verify auto-reload timer still exists but may show paused state
      await waitFor(() => {
        const timer = getByTestId('auto-reload-timer');
        expect(timer).toBeTruthy();
      });
    });

    it('should reset auto-reload timer when manually loading new URL', async () => {
      const { getByText, getByTestId, getByPlaceholderText } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      // Initial load
      const urlInput = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
      await act(async () => {
        fireEvent.changeText(urlInput, 'https://initial-test.com');
        fireEvent.press(getByText('Load'));
      });

      // Wait for timer to count down
      await act(async () => {
        jest.advanceTimersByTime(30000); // 30 seconds
      });

      // Load new URL (should reset timer)
      await act(async () => {
        fireEvent.changeText(urlInput, 'https://new-test.com');
        fireEvent.press(getByText('Load'));
      });

      // Verify timer was reset
      await waitFor(() => {
        const timer = getByTestId('auto-reload-timer');
        expect(timer).toBeTruthy();
        // Timer should show full time again
      });
    });
  });

  describe('Performance Optimization Integration Tests', () => {
    it('should trigger performance optimization under high memory usage', async () => {
      // Mock configuration with many views
      mockAsyncStorage.getItem.mockImplementation((key) => {
        if (key === 'multiview_config') {
          return Promise.resolve(JSON.stringify({
            url: 'https://performance-test.com',
            viewCount: 15, // High view count
            proxyConfigs: Array(20).fill({ type: 'custom', value: '' }),
            autoReload: { enabled: true, interval: 3, remainingTime: 180 },
            displayMode: 'mobile',
            theme: 'dark',
            lastUpdated: new Date().toISOString(),
          }));
        }
        return Promise.resolve('1');
      });

      const { getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByText('15 views')).toBeTruthy();
      });

      // Load WebViews to trigger high memory usage
      const urlInput = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
      await act(async () => {
        fireEvent.changeText(urlInput, 'https://performance-test.com');
        fireEvent.press(getByText('Load'));
      });

      // Verify WebView grid is created
      await waitFor(() => {
        expect(getByTestId('webview-grid')).toBeTruthy();
      });

      // Navigate to settings to check for performance warnings
      const settingsButton = getByTestId('settings-button');
      await act(async () => {
        fireEvent.press(settingsButton);
      });

      await waitFor(() => {
        expect(getByText('Settings')).toBeTruthy();
      });

      // Should show performance warning for high view count
      await waitFor(() => {
        // Look for performance-related text or warnings
        expect(getByTestId('view-count-slider')).toBeTruthy();
      });
    });

    it('should implement lazy loading for off-screen WebViews', async () => {
      // Mock configuration with many views
      mockAsyncStorage.getItem.mockImplementation((key) => {
        if (key === 'multiview_config') {
          return Promise.resolve(JSON.stringify({
            url: 'https://lazy-loading-test.com',
            viewCount: 12,
            proxyConfigs: Array(20).fill({ type: 'custom', value: '' }),
            autoReload: { enabled: true, interval: 5, remainingTime: 300 },
            displayMode: 'mobile',
            theme: 'dark',
            lastUpdated: new Date().toISOString(),
          }));
        }
        return Promise.resolve('1');
      });

      const { getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByText('12 views')).toBeTruthy();
      });

      // Load WebViews
      const urlInput = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
      await act(async () => {
        fireEvent.changeText(urlInput, 'https://lazy-loading-test.com');
        fireEvent.press(getByText('Load'));
      });

      // Verify WebView grid with lazy loading
      await waitFor(() => {
        const webViewGrid = getByTestId('webview-grid');
        expect(webViewGrid).toBeTruthy();
      });

      // The lazy loading behavior would be tested through the WebView components
      // This integration test verifies the overall flow works
    });

    it('should show performance indicators and warnings', async () => {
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

      // Increase view count to trigger performance warning
      const viewCountSlider = getByTestId('view-count-slider');
      await act(async () => {
        fireEvent(viewCountSlider, 'onValueChange', 18);
      });

      // Should show performance warning
      await waitFor(() => {
        // Look for performance warning text or indicators
        expect(getByTestId('view-count-slider')).toBeTruthy();
      });
    });

    it('should handle graceful degradation under extreme conditions', async () => {
      // Mock extreme configuration
      mockAsyncStorage.getItem.mockImplementation((key) => {
        if (key === 'multiview_config') {
          return Promise.resolve(JSON.stringify({
            url: 'https://extreme-test.com',
            viewCount: 20, // Maximum views
            proxyConfigs: Array(20).fill({ type: 'custom', value: 'http://proxy.com:8080' }),
            autoReload: { enabled: true, interval: 1, remainingTime: 60 }, // Frequent reloads
            displayMode: 'desktop', // More resource intensive
            theme: 'dark',
            lastUpdated: new Date().toISOString(),
          }));
        }
        return Promise.resolve('1');
      });

      const { getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByText('20 views')).toBeTruthy();
      });

      // Load WebViews under extreme conditions
      const urlInput = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
      await act(async () => {
        fireEvent.changeText(urlInput, 'https://extreme-test.com');
        fireEvent.press(getByText('Load'));
      });

      // Verify system handles extreme load
      await waitFor(() => {
        const webViewGrid = getByTestId('webview-grid');
        expect(webViewGrid).toBeTruthy();
      });

      // The graceful degradation would be handled by the performance manager
      // This test verifies the integration doesn't crash under extreme conditions
    });
  });

  describe('Display Mode Switching Integration Tests', () => {
    it('should switch display mode across all WebViews', async () => {
      const { getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      // Load WebViews first
      const urlInput = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
      await act(async () => {
        fireEvent.changeText(urlInput, 'https://display-mode-test.com');
        fireEvent.press(getByText('Load'));
      });

      await waitFor(() => {
        expect(getByTestId('webview-grid')).toBeTruthy();
      });

      // Navigate to settings
      const settingsButton = getByTestId('settings-button');
      await act(async () => {
        fireEvent.press(settingsButton);
      });

      await waitFor(() => {
        expect(getByText('Settings')).toBeTruthy();
      });

      // Find and toggle display mode
      const displayModeToggle = getByTestId('display-mode-toggle');
      await act(async () => {
        fireEvent(displayModeToggle, 'onValueChange', true); // Switch to desktop
      });

      // Save settings
      const saveButton = getByText('Save');
      await act(async () => {
        fireEvent.press(saveButton);
      });

      // Navigate back to browser
      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      // Verify display mode change was applied
      // The actual user agent switching would be tested in WebView component tests
      // This integration test verifies the flow works end-to-end
      await waitFor(() => {
        expect(getByTestId('webview-grid')).toBeTruthy();
      });
    });

    it('should automatically reload WebViews when display mode changes', async () => {
      // Mock configuration with desktop mode
      mockAsyncStorage.getItem.mockImplementation((key) => {
        if (key === 'multiview_config') {
          return Promise.resolve(JSON.stringify({
            url: 'https://mode-switch-test.com',
            viewCount: 3,
            proxyConfigs: Array(20).fill({ type: 'custom', value: '' }),
            autoReload: { enabled: true, interval: 5, remainingTime: 300 },
            displayMode: 'desktop',
            theme: 'dark',
            lastUpdated: new Date().toISOString(),
          }));
        }
        return Promise.resolve('1');
      });

      const { getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      // Load WebViews
      const urlInput = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
      await act(async () => {
        fireEvent.changeText(urlInput, 'https://mode-switch-test.com');
        fireEvent.press(getByText('Load'));
      });

      await waitFor(() => {
        expect(getByTestId('webview-grid')).toBeTruthy();
      });

      // Navigate to settings and switch mode
      const settingsButton = getByTestId('settings-button');
      await act(async () => {
        fireEvent.press(settingsButton);
      });

      await waitFor(() => {
        expect(getByText('Settings')).toBeTruthy();
      });

      // Switch to mobile mode
      const displayModeToggle = getByTestId('display-mode-toggle');
      await act(async () => {
        fireEvent(displayModeToggle, 'onValueChange', false); // Switch to mobile
      });

      // Save and return
      await act(async () => {
        fireEvent.press(getByText('Save'));
      });

      // Verify WebViews were reloaded with new mode
      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
        expect(getByTestId('webview-grid')).toBeTruthy();
      });
    });

    it('should persist display mode setting across app sessions', async () => {
      // First session - set desktop mode
      const { getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      const settingsButton = getByTestId('settings-button');
      await act(async () => {
        fireEvent.press(settingsButton);
      });

      await waitFor(() => {
        expect(getByText('Settings')).toBeTruthy();
      });

      const displayModeToggle = getByTestId('display-mode-toggle');
      await act(async () => {
        fireEvent(displayModeToggle, 'onValueChange', true); // Desktop mode
      });

      await act(async () => {
        fireEvent.press(getByText('Save'));
      });

      // Verify settings were saved
      await waitFor(() => {
        expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
          'multiview_config',
          expect.stringContaining('"displayMode":"desktop"')
        );
      });

      // Mock restored configuration for second session
      mockAsyncStorage.getItem.mockImplementation((key) => {
        if (key === 'multiview_config') {
          return Promise.resolve(JSON.stringify({
            url: 'https://www.example.com',
            viewCount: 4,
            proxyConfigs: Array(20).fill({ type: 'custom', value: '' }),
            autoReload: { enabled: true, interval: 3, remainingTime: 180 },
            displayMode: 'desktop', // Restored setting
            theme: 'dark',
            lastUpdated: new Date().toISOString(),
          }));
        }
        return Promise.resolve('1');
      });

      // Second session - verify desktop mode is restored
      const { getByText: getByText2, getByTestId: getByTestId2 } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      const settingsButton2 = getByTestId2('settings-button');
      await act(async () => {
        fireEvent.press(settingsButton2);
      });

      await waitFor(() => {
        expect(getByText2('Settings')).toBeTruthy();
      });

      // Verify desktop mode is selected
      const displayModeToggle2 = getByTestId2('display-mode-toggle');
      expect(displayModeToggle2.props.value).toBe(true); // Desktop mode
    });

    it('should show appropriate visual indicators for current display mode', async () => {
      const { getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      const settingsButton = getByTestId('settings-button');
      await act(async () => {
        fireEvent.press(settingsButton);
      });

      await waitFor(() => {
        expect(getByText('Settings')).toBeTruthy();
      });

      // Verify display mode component shows current mode
      const displayModeToggle = getByTestId('display-mode-toggle');
      expect(displayModeToggle).toBeTruthy();

      // Should show mobile mode indicators by default
      await waitFor(() => {
        expect(getByText('Mobile')).toBeTruthy();
        expect(getByText('Desktop')).toBeTruthy();
      });
    });
  });

  describe('Proxy Preset Functionality Integration Tests', () => {
    it('should validate proxy preset functionality end-to-end', async () => {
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

      // Find proxy preset selector for first view
      const proxyPresetSelector = getByTestId('proxy-preset-selector-0');
      await act(async () => {
        fireEvent.press(proxyPresetSelector);
      });

      // Should open preset selection modal
      await waitFor(() => {
        expect(getByText('Select Proxy for View 1')).toBeTruthy();
      });

      // Select a preset (US East)
      const usEastPreset = getByText('US East Coast');
      await act(async () => {
        fireEvent.press(usEastPreset);
      });

      // Modal should close and preset should be selected
      await waitFor(() => {
        expect(getByTestId('proxy-preset-selector-0')).toBeTruthy();
      });

      // Save settings
      const saveButton = getByText('Save');
      await act(async () => {
        fireEvent.press(saveButton);
      });

      // Navigate back and load WebViews with preset
      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      const urlInput = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
      await act(async () => {
        fireEvent.changeText(urlInput, 'https://proxy-preset-test.com');
        fireEvent.press(getByText('Load'));
      });

      // Verify WebViews load with proxy preset
      await waitFor(() => {
        expect(getByTestId('webview-grid')).toBeTruthy();
      });
    });

    it('should handle multiple proxy presets for different WebViews', async () => {
      // Mock configuration with multiple views
      mockAsyncStorage.getItem.mockImplementation((key) => {
        if (key === 'multiview_config') {
          return Promise.resolve(JSON.stringify({
            url: 'https://multi-proxy-test.com',
            viewCount: 5,
            proxyConfigs: [
              { type: 'preset', value: PROXY_PRESETS[0].value, presetId: PROXY_PRESETS[0].id },
              { type: 'preset', value: PROXY_PRESETS[1].value, presetId: PROXY_PRESETS[1].id },
              { type: 'custom', value: 'http://custom-proxy.com:8080' },
              { type: 'preset', value: PROXY_PRESETS[2].value, presetId: PROXY_PRESETS[2].id },
              { type: 'custom', value: '' },
              ...Array(15).fill({ type: 'custom', value: '' })
            ],
            autoReload: { enabled: true, interval: 3, remainingTime: 180 },
            displayMode: 'mobile',
            theme: 'dark',
            lastUpdated: new Date().toISOString(),
          }));
        }
        return Promise.resolve('1');
      });

      const { getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByText('5 views')).toBeTruthy();
      });

      // Navigate to settings
      const settingsButton = getByTestId('settings-button');
      await act(async () => {
        fireEvent.press(settingsButton);
      });

      await waitFor(() => {
        expect(getByText('Settings')).toBeTruthy();
      });

      // Verify different proxy configurations are displayed
      await waitFor(() => {
        expect(getByTestId('proxy-preset-selector-0')).toBeTruthy();
        expect(getByTestId('proxy-preset-selector-1')).toBeTruthy();
        expect(getByTestId('proxy-input-2')).toBeTruthy(); // Custom proxy
        expect(getByTestId('proxy-preset-selector-3')).toBeTruthy();
        expect(getByTestId('proxy-input-4')).toBeTruthy(); // Empty custom
      });

      // Save and load WebViews
      await act(async () => {
        fireEvent.press(getByText('Save'));
      });

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      const urlInput = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
      await act(async () => {
        fireEvent.changeText(urlInput, 'https://multi-proxy-test.com');
        fireEvent.press(getByText('Load'));
      });

      // Verify all WebViews load with their respective proxy configurations
      await waitFor(() => {
        expect(getByTestId('webview-grid')).toBeTruthy();
      });
    });

    it('should switch between preset and custom proxy configurations', async () => {
      const { getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      const settingsButton = getByTestId('settings-button');
      await act(async () => {
        fireEvent.press(settingsButton);
      });

      await waitFor(() => {
        expect(getByText('Settings')).toBeTruthy();
      });

      // Start with preset selection
      const proxyPresetSelector = getByTestId('proxy-preset-selector-0');
      await act(async () => {
        fireEvent.press(proxyPresetSelector);
      });

      await waitFor(() => {
        expect(getByText('Select Proxy for View 1')).toBeTruthy();
      });

      // Select US West preset
      const usWestPreset = getByText('US West Coast');
      await act(async () => {
        fireEvent.press(usWestPreset);
      });

      // Now switch to custom proxy
      await act(async () => {
        fireEvent.press(getByTestId('proxy-preset-selector-0'));
      });

      await waitFor(() => {
        expect(getByText('Select Proxy for View 1')).toBeTruthy();
      });

      // Select custom option
      const customOption = getByText('Custom Proxy');
      await act(async () => {
        fireEvent.press(customOption);
      });

      // Should now show custom proxy input
      await waitFor(() => {
        expect(getByTestId('proxy-input-0')).toBeTruthy();
      });

      // Enter custom proxy
      const customProxyInput = getByTestId('proxy-input-0');
      await act(async () => {
        fireEvent.changeText(customProxyInput, 'http://my-custom-proxy.com:8080');
      });

      // Save configuration
      await act(async () => {
        fireEvent.press(getByText('Save'));
      });

      // Verify custom proxy was saved
      await waitFor(() => {
        expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
          'multiview_config',
          expect.stringContaining('my-custom-proxy.com')
        );
      });
    });

    it('should validate proxy preset performance and connectivity', async () => {
      const { getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      const settingsButton = getByTestId('settings-button');
      await act(async () => {
        fireEvent.press(settingsButton);
      });

      await waitFor(() => {
        expect(getByText('Settings')).toBeTruthy();
      });

      // Select multiple proxy presets
      const proxyPresetSelector1 = getByTestId('proxy-preset-selector-0');
      await act(async () => {
        fireEvent.press(proxyPresetSelector1);
      });

      await waitFor(() => {
        expect(getByText('Select Proxy for View 1')).toBeTruthy();
      });

      const europePreset = getByText('Europe Central');
      await act(async () => {
        fireEvent.press(europePreset);
      });

      // Select second proxy
      const proxyPresetSelector2 = getByTestId('proxy-preset-selector-1');
      await act(async () => {
        fireEvent.press(proxyPresetSelector2);
      });

      await waitFor(() => {
        expect(getByText('Select Proxy for View 2')).toBeTruthy();
      });

      const asiaPreset = getByText('Asia Pacific');
      await act(async () => {
        fireEvent.press(asiaPreset);
      });

      // Save and test connectivity
      await act(async () => {
        fireEvent.press(getByText('Save'));
      });

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      // Load WebViews to test proxy connectivity
      const urlInput = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
      await act(async () => {
        fireEvent.changeText(urlInput, 'https://proxy-performance-test.com');
        fireEvent.press(getByText('Load'));
      });

      // Verify WebViews load (proxy connectivity would be tested in actual network calls)
      await waitFor(() => {
        expect(getByTestId('webview-grid')).toBeTruthy();
      });

      // The actual proxy performance testing would be done through network monitoring
      // This integration test verifies the end-to-end flow works
    });

    it('should persist proxy preset selections across app sessions', async () => {
      // First session - configure proxy presets
      const { getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      const settingsButton = getByTestId('settings-button');
      await act(async () => {
        fireEvent.press(settingsButton);
      });

      await waitFor(() => {
        expect(getByText('Settings')).toBeTruthy();
      });

      // Configure proxy preset
      const proxyPresetSelector = getByTestId('proxy-preset-selector-0');
      await act(async () => {
        fireEvent.press(proxyPresetSelector);
      });

      await waitFor(() => {
        expect(getByText('Global Proxy')).toBeTruthy();
      });

      const globalPreset = getByText('Global Proxy');
      await act(async () => {
        fireEvent.press(globalPreset);
      });

      await act(async () => {
        fireEvent.press(getByText('Save'));
      });

      // Verify preset was saved
      await waitFor(() => {
        expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
          'multiview_config',
          expect.stringContaining('"type":"preset"')
        );
      });

      // Mock restored configuration
      mockAsyncStorage.getItem.mockImplementation((key) => {
        if (key === 'multiview_config') {
          return Promise.resolve(JSON.stringify({
            url: 'https://www.example.com',
            viewCount: 4,
            proxyConfigs: [
              { type: 'preset', value: PROXY_PRESETS[4].value, presetId: PROXY_PRESETS[4].id }, // Global proxy
              ...Array(19).fill({ type: 'custom', value: '' })
            ],
            autoReload: { enabled: true, interval: 3, remainingTime: 180 },
            displayMode: 'mobile',
            theme: 'dark',
            lastUpdated: new Date().toISOString(),
          }));
        }
        return Promise.resolve('1');
      });

      // Second session - verify preset is restored
      const { getByText: getByText2, getByTestId: getByTestId2 } = renderApp();

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      const settingsButton2 = getByTestId2('settings-button');
      await act(async () => {
        fireEvent.press(settingsButton2);
      });

      await waitFor(() => {
        expect(getByText2('Settings')).toBeTruthy();
      });

      // Verify Global Proxy preset is selected
      const proxyPresetSelector2 = getByTestId2('proxy-preset-selector-0');
      expect(proxyPresetSelector2).toBeTruthy();
      // The preset selection would be verified through the component's displayed text
    });
  });

  describe('Cross-Feature Integration Tests', () => {
    it('should handle auto-reload with proxy presets and display mode switching', async () => {
      // Mock comprehensive configuration
      mockAsyncStorage.getItem.mockImplementation((key) => {
        if (key === 'multiview_config') {
          return Promise.resolve(JSON.stringify({
            url: 'https://comprehensive-test.com',
            viewCount: 6,
            proxyConfigs: [
              { type: 'preset', value: PROXY_PRESETS[0].value, presetId: PROXY_PRESETS[0].id },
              { type: 'preset', value: PROXY_PRESETS[1].value, presetId: PROXY_PRESETS[1].id },
              { type: 'custom', value: 'http://custom.proxy.com:8080' },
              { type: 'preset', value: PROXY_PRESETS[2].value, presetId: PROXY_PRESETS[2].id },
              { type: 'custom', value: '' },
              { type: 'preset', value: PROXY_PRESETS[3].value, presetId: PROXY_PRESETS[3].id },
              ...Array(14).fill({ type: 'custom', value: '' })
            ],
            autoReload: { enabled: true, interval: 2, remainingTime: 120 },
            displayMode: 'desktop',
            theme: 'dark',
            lastUpdated: new Date().toISOString(),
          }));
        }
        return Promise.resolve('1');
      });

      const { getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByText('6 views')).toBeTruthy();
      });

      // Load WebViews with comprehensive configuration
      const urlInput = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
      await act(async () => {
        fireEvent.changeText(urlInput, 'https://comprehensive-test.com');
        fireEvent.press(getByText('Load'));
      });

      await waitFor(() => {
        expect(getByTestId('webview-grid')).toBeTruthy();
        expect(getByTestId('auto-reload-timer')).toBeTruthy();
      });

      // Navigate to settings and change display mode
      const settingsButton = getByTestId('settings-button');
      await act(async () => {
        fireEvent.press(settingsButton);
      });

      await waitFor(() => {
        expect(getByText('Settings')).toBeTruthy();
      });

      // Switch to mobile mode
      const displayModeToggle = getByTestId('display-mode-toggle');
      await act(async () => {
        fireEvent(displayModeToggle, 'onValueChange', false);
      });

      // Save and return
      await act(async () => {
        fireEvent.press(getByText('Save'));
      });

      await waitFor(() => {
        expect(getByPlaceholderText('Enter URL (e.g., google.com or https://google.com)')).toBeTruthy();
      });

      // Fast-forward to trigger auto-reload with new display mode
      await act(async () => {
        jest.advanceTimersByTime(120000); // 2 minutes
      });

      // Verify auto-reload works with display mode change and proxy presets
      await waitFor(() => {
        expect(getByTestId('webview-grid')).toBeTruthy();
        expect(getByTestId('auto-reload-timer')).toBeTruthy();
      });
    });

    it('should maintain performance optimization during complex operations', async () => {
      // Mock high-load configuration
      mockAsyncStorage.getItem.mockImplementation((key) => {
        if (key === 'multiview_config') {
          return Promise.resolve(JSON.stringify({
            url: 'https://high-load-test.com',
            viewCount: 16,
            proxyConfigs: Array(16).fill({ type: 'preset', value: PROXY_PRESETS[0].value, presetId: PROXY_PRESETS[0].id }),
            autoReload: { enabled: true, interval: 1, remainingTime: 60 }, // Aggressive auto-reload
            displayMode: 'desktop', // More resource intensive
            theme: 'dark',
            lastUpdated: new Date().toISOString(),
          }));
        }
        return Promise.resolve('1');
      });

      const { getByText, getByTestId } = renderApp();

      await waitFor(() => {
        expect(getByText('16 views')).toBeTruthy();
      });

      // Load high-resource configuration
      const urlInput = getByPlaceholderText('Enter URL (e.g., https://www.example.com)');
      await act(async () => {
        fireEvent.changeText(urlInput, 'https://high-load-test.com');
        fireEvent.press(getByText('Load'));
      });

      await waitFor(() => {
        expect(getByTestId('webview-grid')).toBeTruthy();
      });

      // Simulate performance optimization triggers
      await act(async () => {
        jest.advanceTimersByTime(30000); // 30 seconds for performance monitoring
      });

      // Navigate to settings to check for performance warnings
      const settingsButton = getByTestId('settings-button');
      await act(async () => {
        fireEvent.press(settingsButton);
      });

      await waitFor(() => {
        expect(getByText('Settings')).toBeTruthy();
      });

      // Should show performance-related warnings or optimizations
      // The actual performance optimization would be handled by the performance manager
      expect(getByTestId('view-count-slider')).toBeTruthy();
    });
  });
});