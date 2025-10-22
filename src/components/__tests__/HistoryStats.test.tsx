import React from 'react';
import { render } from '@testing-library/react-native';
import HistoryStats from '../HistoryStats';
import { HistoryEntry } from '../../utils/historyTypes';

// Mock react-native-vector-icons
jest.mock('react-native-vector-icons/MaterialIcons', () => 'Icon');

// Mock Dimensions
jest.mock('react-native/Libraries/Utilities/Dimensions', () => ({
  get: jest.fn(() => ({ width: 375, height: 812 })),
}));

const createMockHistoryEntry = (overrides: Partial<HistoryEntry> = {}): HistoryEntry => ({
  id: 'test-id',
  url: 'https://example.com',
  timestamp: Date.now(),
  viewCount: 4,
  proxyConfigs: [],
  displayMode: 'mobile',
  autoReloadConfig: {
    enabled: false,
    interval: 5,
  },
  sessionData: {
    loadTime: 1500,
    success: true,
    errorCount: 0,
    duration: 30000,
  },
  metadata: {
    title: 'Example Site',
  },
  ...overrides,
});

describe('HistoryStats', () => {
  it('should render null when history is empty', () => {
    const { container } = render(<HistoryStats history={[]} />);
    expect(container.children).toHaveLength(0);
  });

  it('should render statistics when history has entries', () => {
    const history = [
      createMockHistoryEntry({
        url: 'https://google.com',
        sessionData: { loadTime: 1000, success: true, errorCount: 0, duration: 15000 },
      }),
      createMockHistoryEntry({
        url: 'https://github.com',
        sessionData: { loadTime: 2000, success: true, errorCount: 0, duration: 25000 },
      }),
      createMockHistoryEntry({
        url: 'https://google.com',
        sessionData: { loadTime: 1500, success: false, errorCount: 1, duration: 5000 },
      }),
    ];

    const { getByText } = render(<HistoryStats history={history} />);

    // Check if main statistics are displayed
    expect(getByText('Statistics')).toBeTruthy();
    expect(getByText('3')).toBeTruthy(); // Total entries
    expect(getByText('66.7%')).toBeTruthy(); // Success rate (2/3)
  });

  it('should calculate performance metrics correctly', () => {
    const history = [
      createMockHistoryEntry({
        sessionData: { loadTime: 1000, success: true, errorCount: 0, duration: 15000 }, // Fast load
      }),
      createMockHistoryEntry({
        sessionData: { loadTime: 6000, success: true, errorCount: 0, duration: 25000 }, // Slow load
      }),
      createMockHistoryEntry({
        sessionData: { loadTime: 2000, success: false, errorCount: 1, duration: 5000 }, // Failed load
      }),
    ];

    const { getByText } = render(<HistoryStats history={history} />);

    // Check performance breakdown
    expect(getByText('Performance Breakdown')).toBeTruthy();
    expect(getByText('1 (33.3%)')).toBeTruthy(); // Fast loads
    expect(getByText('1 (33.3%)')).toBeTruthy(); // Slow loads
    expect(getByText('1 (33.3%)')).toBeTruthy(); // Failed loads
  });

  it('should show most visited URLs', () => {
    const history = [
      createMockHistoryEntry({ url: 'https://google.com' }),
      createMockHistoryEntry({ url: 'https://google.com' }),
      createMockHistoryEntry({ url: 'https://github.com' }),
    ];

    const { getByText } = render(<HistoryStats history={history} />);

    expect(getByText('Most Visited URLs')).toBeTruthy();
    expect(getByText('google.com')).toBeTruthy();
    expect(getByText('2 visits')).toBeTruthy();
  });

  it('should handle time range selection', () => {
    const now = Date.now();
    const history = [
      createMockHistoryEntry({ timestamp: now - (2 * 24 * 60 * 60 * 1000) }), // 2 days ago
      createMockHistoryEntry({ timestamp: now - (10 * 24 * 60 * 60 * 1000) }), // 10 days ago
      createMockHistoryEntry({ timestamp: now - (40 * 24 * 60 * 60 * 1000) }), // 40 days ago
    ];

    const { getByText } = render(<HistoryStats history={history} />);

    // Should show time range selector
    expect(getByText('7d')).toBeTruthy();
    expect(getByText('30d')).toBeTruthy();
    expect(getByText('All')).toBeTruthy();
  });

  it('should show usage trend chart when data is available', () => {
    const now = Date.now();
    const history = [
      createMockHistoryEntry({ timestamp: now - (1 * 24 * 60 * 60 * 1000) }),
      createMockHistoryEntry({ timestamp: now - (2 * 24 * 60 * 60 * 1000) }),
      createMockHistoryEntry({ timestamp: now - (3 * 24 * 60 * 60 * 1000) }),
    ];

    const { getByText } = render(<HistoryStats history={history} />);

    expect(getByText('Usage Trend')).toBeTruthy();
  });

  it('should show insights and trends', () => {
    const history = [
      createMockHistoryEntry(),
      createMockHistoryEntry(),
      createMockHistoryEntry(),
    ];

    const { getByText } = render(<HistoryStats history={history} />);

    expect(getByText('Insights & Trends')).toBeTruthy();
    expect(getByText('Daily Average')).toBeTruthy();
  });
});