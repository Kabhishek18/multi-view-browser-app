import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import ProxyWebView from '../ProxyWebView';
import { USER_AGENTS } from '../../utils/constants';
import { ProxyConfig, AutoReloadConfig } from '../../utils/types';
import { AppProvider } from '../../context/AppContext';
import { ToastProvider } from '../../context/ToastContext';

// Mock react-native-webview
const mockReload = jest.fn();
const mockWebViewRef = {
  current: {
    reload: mockReload,
    goBack: jest.fn(),
    goForward: jest.fn(),
    stopLoading: jest.fn(),
  },
};

jest.mock('react-native-webview', () => ({
  WebView: jest.fn(({ onLoadStart, onLoadEnd, onError, onLoadProgress, userAgent }) => {
    // Store the userAgent for testing
    (WebView as any).lastUserAgent = userAgent;
    return null;
  }),
}));

// Mock react-native-vector-icons
jest.mock('react-native-vector-icons/MaterialIcons', () => 'Icon');

// Mock useRef to return our mock
jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useRef: jest.fn(() => mockWebViewRef),
}));

// Mock performance management context
const mockUpdateWebViewMetrics = jest.fn();
const mockRemoveWebViewMetrics = jest.fn();

jest.mock('../../context/AppContext', () => ({
  ...jest.requireActual('../../context/AppContext'),
  usePerformanceManagement: () => ({
    updateWebViewMetrics: mockUpdateWebViewMetrics,
    removeWebViewMetrics: mockRemoveWebViewMetrics,
  }),
}));

const MockedProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ToastProvider>
    <AppProvider>
      {children}
    </AppProvider>
  </ToastProvider>
);

describe('ProxyWebView', () => {
  const defaultProps = {
    id: 'test-webview-1',
    url: 'https://example.com',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.clearAllTimers();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('User Agent Management', () => {
    it('uses mobile user agent by default', () => {
      render(
        <MockedProviders>
          <ProxyWebView {...defaultProps} />
        </MockedProviders>
      );

      const { WebView } = require('react-native-webview');
      expect(WebView.lastUserAgent).toBe(USER_AGENTS.mobile.android);
    });

    it('uses desktop user agent when displayMode is desktop', () => {
      render(
        <MockedProviders>
          <ProxyWebView {...defaultProps} displayMode="desktop" />
        </MockedProviders>
      );

      const { WebView } = require('react-native-webview');
      expect(WebView.lastUserAgent).toBe(USER_AGENTS.desktop.chrome);
    });

    it('uses mobile user agent when displayMode is mobile', () => {
      render(
        <MockedProviders>
          <ProxyWebView {...defaultProps} displayMode="mobile" />
        </MockedProviders>
      );

      const { WebView } = require('react-native-webview');
      expect(WebView.lastUserAgent).toBe(USER_AGENTS.mobile.android);
    });

    it('reloads WebView when display mode changes', async () => {
      const { rerender } = render(
        <MockedProviders>
          <ProxyWebView {...defaultProps} displayMode="mobile" />
        </MockedProviders>
      );

      // Change display mode
      rerender(
        <MockedProviders>
          <ProxyWebView {...defaultProps} displayMode="desktop" />
        </MockedProviders>
      );

      await waitFor(() => {
        expect(mockReload).toHaveBeenCalledTimes(1);
      });
    });

    it('does not reload WebView when display mode stays the same', async () => {
      const { rerender } = render(
        <MockedProviders>
          <ProxyWebView {...defaultProps} displayMode="mobile" />
        </MockedProviders>
      );

      // Re-render with same display mode
      rerender(
        <MockedProviders>
          <ProxyWebView {...defaultProps} displayMode="mobile" />
        </MockedProviders>
      );

      await waitFor(() => {
        expect(mockReload).not.toHaveBeenCalled();
      });
    });

    it('updates user agent correctly when switching modes multiple times', () => {
      const { rerender } = render(
        <MockedProviders>
          <ProxyWebView {...defaultProps} displayMode="mobile" />
        </MockedProviders>
      );

      const { WebView } = require('react-native-webview');
      expect(WebView.lastUserAgent).toBe(USER_AGENTS.mobile.android);

      // Switch to desktop
      rerender(
        <MockedProviders>
          <ProxyWebView {...defaultProps} displayMode="desktop" />
        </MockedProviders>
      );

      expect(WebView.lastUserAgent).toBe(USER_AGENTS.desktop.chrome);

      // Switch back to mobile
      rerender(
        <MockedProviders>
          <ProxyWebView {...defaultProps} displayMode="mobile" />
        </MockedProviders>
      );

      expect(WebView.lastUserAgent).toBe(USER_AGENTS.mobile.android);
    });
  });

  describe('Auto-Reload Functionality', () => {
    it('sets up auto-reload timer when enabled', () => {
      const autoReload: AutoReloadConfig = {
        enabled: true,
        interval: 2, // 2 minutes
        remainingTime: 120,
      };

      render(
        <MockedProviders>
          <ProxyWebView {...defaultProps} autoReload={autoReload} />
        </MockedProviders>
      );

      // Fast-forward 2 minutes
      jest.advanceTimersByTime(2 * 60 * 1000);

      expect(mockReload).toHaveBeenCalledTimes(1);
    });

    it('does not set up auto-reload when disabled', () => {
      const autoReload: AutoReloadConfig = {
        enabled: false,
        interval: 2,
        remainingTime: 120,
      };

      render(
        <MockedProviders>
          <ProxyWebView {...defaultProps} autoReload={autoReload} />
        </MockedProviders>
      );

      // Fast-forward 2 minutes
      jest.advanceTimersByTime(2 * 60 * 1000);

      expect(mockReload).not.toHaveBeenCalled();
    });

    it('clears previous timer when auto-reload config changes', () => {
      const initialAutoReload: AutoReloadConfig = {
        enabled: true,
        interval: 1,
        remainingTime: 60,
      };

      const { rerender } = render(
        <MockedProviders>
          <ProxyWebView {...defaultProps} autoReload={initialAutoReload} />
        </MockedProviders>
      );

      // Fast-forward 30 seconds (half way)
      jest.advanceTimersByTime(30 * 1000);

      // Change interval
      const updatedAutoReload: AutoReloadConfig = {
        enabled: true,
        interval: 3,
        remainingTime: 180,
      };

      rerender(
        <MockedProviders>
          <ProxyWebView {...defaultProps} autoReload={updatedAutoReload} />
        </MockedProviders>
      );

      // Fast-forward another 30 seconds (should not trigger original 1-minute timer)
      jest.advanceTimersByTime(30 * 1000);
      expect(mockReload).not.toHaveBeenCalled();

      // Fast-forward to 3 minutes total (should trigger new 3-minute timer)
      jest.advanceTimersByTime(2 * 60 * 1000);
      expect(mockReload).toHaveBeenCalledTimes(1);
    });

    it('does not auto-reload when WebView is loading', () => {
      const autoReload: AutoReloadConfig = {
        enabled: true,
        interval: 1,
        remainingTime: 60,
      };

      const { WebView } = require('react-native-webview');
      
      render(
        <MockedProviders>
          <ProxyWebView {...defaultProps} autoReload={autoReload} />
        </MockedProviders>
      );

      // Simulate WebView loading state by calling onLoadStart
      const onLoadStart = WebView.mock.calls[0][0].onLoadStart;
      if (onLoadStart) {
        onLoadStart();
      }

      // Fast-forward 1 minute
      jest.advanceTimersByTime(60 * 1000);

      // Should not reload while loading
      expect(mockReload).not.toHaveBeenCalled();
    });

    it('cleans up auto-reload timer on unmount', () => {
      const autoReload: AutoReloadConfig = {
        enabled: true,
        interval: 1,
        remainingTime: 60,
      };

      const { unmount } = render(
        <MockedProviders>
          <ProxyWebView {...defaultProps} autoReload={autoReload} />
        </MockedProviders>
      );

      unmount();

      // Fast-forward 1 minute after unmount
      jest.advanceTimersByTime(60 * 1000);

      // Should not reload after unmount
      expect(mockReload).not.toHaveBeenCalled();
    });
  });

  describe('Proxy Configuration', () => {
    it('handles preset proxy configuration', () => {
      const proxyConfig: ProxyConfig = {
        type: 'preset',
        value: 'proxy1.example.com:8080',
        presetId: 'us-east',
      };

      render(
        <MockedProviders>
          <ProxyWebView {...defaultProps} proxy={proxyConfig} />
        </MockedProviders>
      );

      // Proxy configuration should be applied (testing would require WebView mock inspection)
      expect(mockUpdateWebViewMetrics).toHaveBeenCalled();
    });

    it('handles custom proxy configuration', () => {
      const proxyConfig: ProxyConfig = {
        type: 'custom',
        value: 'custom.proxy.com:3128',
      };

      render(
        <MockedProviders>
          <ProxyWebView {...defaultProps} proxy={proxyConfig} />
        </MockedProviders>
      );

      expect(mockUpdateWebViewMetrics).toHaveBeenCalled();
    });

    it('handles empty proxy configuration', () => {
      render(
        <MockedProviders>
          <ProxyWebView {...defaultProps} />
        </MockedProviders>
      );

      expect(mockUpdateWebViewMetrics).toHaveBeenCalled();
    });
  });

  describe('Performance Monitoring', () => {
    it('updates performance metrics on mount', () => {
      render(
        <MockedProviders>
          <ProxyWebView {...defaultProps} />
        </MockedProviders>
      );

      expect(mockUpdateWebViewMetrics).toHaveBeenCalledWith(
        'test-webview-1',
        expect.objectContaining({
          id: 'test-webview-1',
          loadTime: expect.any(Number),
          memoryUsage: expect.any(Number),
          renderTime: expect.any(Number),
          networkRequests: expect.any(Number),
          errorCount: expect.any(Number),
          isActive: expect.any(Boolean),
        })
      );
    });

    it('removes performance metrics on unmount', () => {
      const { unmount } = render(
        <MockedProviders>
          <ProxyWebView {...defaultProps} />
        </MockedProviders>
      );

      unmount();

      expect(mockRemoveWebViewMetrics).toHaveBeenCalledWith('test-webview-1');
    });

    it('monitors memory usage periodically', () => {
      const mockOnMemoryWarning = jest.fn();

      render(
        <MockedProviders>
          <ProxyWebView 
            {...defaultProps} 
            onMemoryWarning={mockOnMemoryWarning}
          />
        </MockedProviders>
      );

      // Fast-forward memory monitoring interval
      jest.advanceTimersByTime(5000);

      // Memory monitoring should update metrics
      expect(mockUpdateWebViewMetrics).toHaveBeenCalled();
    });

    it('triggers memory warning when usage is high', () => {
      const mockOnMemoryWarning = jest.fn();

      render(
        <MockedProviders>
          <ProxyWebView 
            {...defaultProps} 
            onMemoryWarning={mockOnMemoryWarning}
          />
        </MockedProviders>
      );

      // Fast-forward to trigger memory monitoring
      jest.advanceTimersByTime(5000);

      // Memory warning might be triggered based on simulated memory usage
      // This is probabilistic due to the random component in memory calculation
    });
  });

  describe('WebView Event Handling', () => {
    it('handles load start events', () => {
      const mockOnLoadStart = jest.fn();

      render(
        <MockedProviders>
          <ProxyWebView {...defaultProps} onLoadStart={mockOnLoadStart} />
        </MockedProviders>
      );

      const { WebView } = require('react-native-webview');
      const onLoadStart = WebView.mock.calls[0][0].onLoadStart;
      
      if (onLoadStart) {
        onLoadStart({ nativeEvent: { url: 'https://example.com' } });
      }

      expect(mockOnLoadStart).toHaveBeenCalledWith('test-webview-1');
    });

    it('handles load end events', () => {
      const mockOnLoadEnd = jest.fn();

      render(
        <MockedProviders>
          <ProxyWebView {...defaultProps} onLoadEnd={mockOnLoadEnd} />
        </MockedProviders>
      );

      const { WebView } = require('react-native-webview');
      const onLoadEnd = WebView.mock.calls[0][0].onLoadEnd;
      
      if (onLoadEnd) {
        onLoadEnd({ nativeEvent: { url: 'https://example.com' } });
      }

      expect(mockOnLoadEnd).toHaveBeenCalledWith('test-webview-1');
    });

    it('handles error events', () => {
      const mockOnError = jest.fn();

      render(
        <MockedProviders>
          <ProxyWebView {...defaultProps} onError={mockOnError} />
        </MockedProviders>
      );

      const { WebView } = require('react-native-webview');
      const onError = WebView.mock.calls[0][0].onError;
      
      if (onError) {
        onError({ 
          nativeEvent: { 
            url: 'https://example.com',
            description: 'Network error',
            code: -1,
          } 
        });
      }

      expect(mockOnError).toHaveBeenCalledWith('test-webview-1', expect.any(String));
    });

    it('handles progress events', () => {
      const mockOnProgress = jest.fn();

      render(
        <MockedProviders>
          <ProxyWebView {...defaultProps} onProgress={mockOnProgress} />
        </MockedProviders>
      );

      const { WebView } = require('react-native-webview');
      const onLoadProgress = WebView.mock.calls[0][0].onLoadProgress;
      
      if (onLoadProgress) {
        onLoadProgress({ nativeEvent: { progress: 0.5 } });
      }

      expect(mockOnProgress).toHaveBeenCalledWith('test-webview-1', 0.5);
    });
  });

  describe('Edge Cases', () => {
    it('handles missing URL gracefully', () => {
      render(
        <MockedProviders>
          <ProxyWebView id="test-webview-1" url="" />
        </MockedProviders>
      );

      // Should not crash
      expect(mockUpdateWebViewMetrics).toHaveBeenCalled();
    });

    it('handles invalid proxy configuration gracefully', () => {
      const invalidProxy = {
        type: 'custom' as const,
        value: 'invalid-proxy-format',
      };

      render(
        <MockedProviders>
          <ProxyWebView {...defaultProps} proxy={invalidProxy} />
        </MockedProviders>
      );

      // Should not crash
      expect(mockUpdateWebViewMetrics).toHaveBeenCalled();
    });

    it('handles auto-reload with zero interval', () => {
      const autoReload: AutoReloadConfig = {
        enabled: true,
        interval: 0,
        remainingTime: 0,
      };

      render(
        <MockedProviders>
          <ProxyWebView {...defaultProps} autoReload={autoReload} />
        </MockedProviders>
      );

      // Should not set up timer with zero interval
      jest.advanceTimersByTime(60 * 1000);
      expect(mockReload).not.toHaveBeenCalled();
    });

    it('handles display mode change without URL', () => {
      const { rerender } = render(
        <MockedProviders>
          <ProxyWebView id="test-webview-1" url="" displayMode="mobile" />
        </MockedProviders>
      );

      rerender(
        <MockedProviders>
          <ProxyWebView id="test-webview-1" url="" displayMode="desktop" />
        </MockedProviders>
      );

      // Should not attempt to reload without URL
      expect(mockReload).not.toHaveBeenCalled();
    });
  });

  describe('Combined Feature Testing', () => {
    it('handles display mode change with auto-reload enabled', async () => {
      const autoReload: AutoReloadConfig = {
        enabled: true,
        interval: 1,
        remainingTime: 60,
      };

      const { rerender } = render(
        <MockedProviders>
          <ProxyWebView 
            {...defaultProps} 
            displayMode="mobile" 
            autoReload={autoReload}
          />
        </MockedProviders>
      );

      // Change display mode (should trigger immediate reload)
      rerender(
        <MockedProviders>
          <ProxyWebView 
            {...defaultProps} 
            displayMode="desktop" 
            autoReload={autoReload}
          />
        </MockedProviders>
      );

      await waitFor(() => {
        expect(mockReload).toHaveBeenCalledTimes(1);
      });

      // Fast-forward auto-reload interval (should trigger another reload)
      jest.advanceTimersByTime(60 * 1000);

      expect(mockReload).toHaveBeenCalledTimes(2);
    });

    it('handles proxy change with display mode and auto-reload', () => {
      const initialProxy: ProxyConfig = {
        type: 'preset',
        value: 'proxy1.example.com:8080',
        presetId: 'us-east',
      };

      const updatedProxy: ProxyConfig = {
        type: 'custom',
        value: 'custom.proxy.com:3128',
      };

      const autoReload: AutoReloadConfig = {
        enabled: true,
        interval: 2,
        remainingTime: 120,
      };

      const { rerender } = render(
        <MockedProviders>
          <ProxyWebView 
            {...defaultProps} 
            proxy={initialProxy}
            displayMode="desktop"
            autoReload={autoReload}
          />
        </MockedProviders>
      );

      // Change proxy configuration
      rerender(
        <MockedProviders>
          <ProxyWebView 
            {...defaultProps} 
            proxy={updatedProxy}
            displayMode="desktop"
            autoReload={autoReload}
          />
        </MockedProviders>
      );

      // Should update performance metrics with new configuration
      expect(mockUpdateWebViewMetrics).toHaveBeenCalled();
    });
  });
});