// History-related type definitions and interfaces

import { ProxyConfig, AutoReloadConfig } from './types';

// History entry interface
export interface HistoryEntry {
  id: string;
  url: string;
  timestamp: number;
  viewCount: number;
  proxyConfigs: ProxyConfig[];
  displayMode: 'mobile' | 'desktop';
  autoReloadConfig: {
    enabled: boolean;
    interval: number;
  };
  sessionData: {
    loadTime: number;
    success: boolean;
    errorCount: number;
    duration: number;
  };
  metadata: {
    title?: string;
    favicon?: string;
    description?: string;
  };
}

// History statistics interface
export interface HistoryStats {
  totalEntries: number;
  successRate: number;
  averageLoadTime: number;
  mostVisitedUrls: Array<{
    url: string;
    count: number;
    lastVisited: number;
  }>;
  usageByDay: Record<string, number>;
}

// History search and filter options
export interface HistoryFilterOptions {
  dateRange: 'all' | 'today' | 'week' | 'month';
  successOnly: boolean;
  sortBy: 'timestamp' | 'url' | 'duration' | 'loadTime';
  sortOrder: 'asc' | 'desc';
}

// History service configuration
export interface HistoryServiceConfig {
  maxEntries: number;
  autoCleanupEnabled: boolean;
  retentionDays: number;
  enableMetadataCollection: boolean;
}

// History validation schema
export const historyEntrySchema = {
  id: { type: 'string', required: true },
  url: { type: 'string', required: true },
  timestamp: { type: 'number', required: true },
  viewCount: { type: 'number', min: 1, max: 20, required: true },
  proxyConfigs: {
    type: 'array',
    required: true,
    items: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['preset', 'custom'] },
        value: { type: 'string' },
        presetId: { type: 'string' }
      }
    }
  },
  displayMode: { type: 'string', enum: ['mobile', 'desktop'], required: true },
  autoReloadConfig: {
    type: 'object',
    required: true,
    properties: {
      enabled: { type: 'boolean' },
      interval: { type: 'number', min: 1, max: 10 }
    }
  },
  sessionData: {
    type: 'object',
    required: true,
    properties: {
      loadTime: { type: 'number', min: 0 },
      success: { type: 'boolean' },
      errorCount: { type: 'number', min: 0 },
      duration: { type: 'number', min: 0 }
    }
  },
  metadata: {
    type: 'object',
    properties: {
      title: { type: 'string' },
      favicon: { type: 'string' },
      description: { type: 'string' }
    }
  }
} as const;

// Default history service configuration
export const defaultHistoryConfig: HistoryServiceConfig = {
  maxEntries: 1000,
  autoCleanupEnabled: true,
  retentionDays: 30,
  enableMetadataCollection: true,
};

// History storage keys
export const HISTORY_STORAGE_KEYS = {
  HISTORY_ENTRIES: '@multi_view_app_history_entries',
  HISTORY_CONFIG: '@multi_view_app_history_config',
  HISTORY_STATS: '@multi_view_app_history_stats',
  HISTORY_VERSION: '@multi_view_app_history_version',
} as const;

// Current history schema version
export const CURRENT_HISTORY_VERSION = 1;