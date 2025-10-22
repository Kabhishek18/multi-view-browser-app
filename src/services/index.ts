// Service classes for data management and validation
export { StorageService, STORAGE_KEYS, defaultConfig } from './StorageService';
export { ValidationService, GridLayoutService } from './ValidationService';
export { AppInitializationService } from './AppInitializationService';
export { WebViewPoolService, webViewPool, defaultPoolConfig } from './WebViewPoolService';
export { 
  AutoReloadService, 
  createAutoReloadService, 
  defaultAutoReloadServiceConfig 
} from './AutoReloadService';
export { 
  PerformanceManager, 
  createPerformanceManager, 
  defaultPerformanceConfig,
  EnhancedPerformanceService,
  createEnhancedPerformanceService
} from './PerformanceService';
export { NavigationStateService, navigationStateService } from './NavigationStateService';
export { HistoryService, historyService } from './HistoryService';
export { DataMigrationService, CURRENT_MIGRATION_VERSION } from './DataMigrationService';
export type { ValidationResult } from './ValidationService';
export type { WebViewPoolItem, PoolPerformanceMetrics, WebViewPoolConfig } from './WebViewPoolService';
export type { 
  AutoReloadServiceConfig, 
  AutoReloadTimerState, 
  AutoReloadCallbacks 
} from './AutoReloadService';
export type { 
  CPUMetrics,
  MemoryMetrics,
  NetworkMetrics,
  WebViewMetrics,
  PerformanceAlert,
  PerformanceOptimization,
  PerformanceManagerConfig,
  TabMetrics,
  PerformanceRecommendation,
  TabUsagePattern,
  RealTimeMetrics,
  PerformanceThresholds
} from './PerformanceService';
export type { MigrationResult } from './DataMigrationService';