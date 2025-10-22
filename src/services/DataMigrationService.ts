import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppConfig, NavigationState, TabName } from '../utils/types';
import { StorageService, defaultConfig } from './StorageService';
import { ValidationService } from './ValidationService';

// Migration version constants
export const CURRENT_MIGRATION_VERSION = 3;
export const MIGRATION_STORAGE_KEY = '@multi_view_app_migration_version';

// Legacy storage keys that might exist from previous versions
const LEGACY_STORAGE_KEYS = {
  OLD_CONFIG: '@multi_view_config', // Pre-v1 config key
  OLD_NAVIGATION: '@navigation_state', // Pre-v2 navigation key
  OLD_SETTINGS: '@app_settings', // Pre-v1 settings key
  OLD_PROXY_CONFIGS: '@proxy_configurations', // Pre-v1 proxy configs
  OLD_AUTO_RELOAD: '@auto_reload_settings', // Pre-v1 auto-reload settings
} as const;

// Migration result interface
export interface MigrationResult {
  success: boolean;
  version: number;
  migratedData: {
    config?: AppConfig;
    navigationState?: NavigationState;
  };
  warnings: string[];
  errors: string[];
}

// Legacy data structures for backward compatibility
interface LegacyConfig {
  url?: string;
  viewCount?: number;
  proxyConfigs?: any[];
  theme?: string;
  autoReload?: any;
  displayMode?: string;
  [key: string]: any;
}

interface LegacyNavigationState {
  currentScreen?: string;
  history?: string[];
  lastActiveTime?: number;
  [key: string]: any;
}

/**
 * DataMigrationService handles migration of data from older app versions
 * to the new bottom navigation structure with backward compatibility
 */
export class DataMigrationService {
  private static migrationPromise: Promise<MigrationResult> | null = null;

  /**
   * Perform data migration for existing app installations
   * @returns Promise that resolves to migration result
   */
  static async performMigration(): Promise<MigrationResult> {
    // Return existing promise if migration is already in progress
    if (this.migrationPromise) {
      return this.migrationPromise;
    }

    // Create migration promise
    this.migrationPromise = this.executeMigration();
    
    try {
      const result = await this.migrationPromise;
      console.log('Data migration completed:', result);
      return result;
    } catch (error) {
      console.error('Data migration failed:', error);
      // Reset promise on failure to allow retry
      this.migrationPromise = null;
      throw error;
    }
  }

  /**
   * Check if migration is needed by comparing current version with stored version
   * @returns Promise that resolves to boolean indicating if migration is needed
   */
  static async isMigrationNeeded(): Promise<boolean> {
    try {
      const storedVersion = await this.getCurrentMigrationVersion();
      const needsMigration = storedVersion < CURRENT_MIGRATION_VERSION;
      
      console.log(`Migration check: stored version ${storedVersion}, current version ${CURRENT_MIGRATION_VERSION}, needs migration: ${needsMigration}`);
      return needsMigration;
    } catch (error) {
      console.warn('Failed to check migration status:', error);
      // Assume migration is needed if we can't determine the version
      return true;
    }
  }

  /**
   * Get the current migration version from storage
   * @returns Promise that resolves to the stored migration version
   */
  static async getCurrentMigrationVersion(): Promise<number> {
    try {
      const versionString = await AsyncStorage.getItem(MIGRATION_STORAGE_KEY);
      if (!versionString) return 0;
      
      const version = parseInt(versionString, 10);
      return isNaN(version) ? 0 : version;
    } catch (error) {
      console.warn('Failed to get migration version:', error);
      return 0;
    }
  }

  /**
   * Set the current migration version in storage
   * @param version - Migration version to store
   * @returns Promise that resolves when version is stored
   */
  static async setMigrationVersion(version: number): Promise<void> {
    try {
      await AsyncStorage.setItem(MIGRATION_STORAGE_KEY, version.toString());
    } catch (error) {
      console.warn('Failed to set migration version:', error);
      throw error;
    }
  }

  /**
   * Execute the migration process
   * @returns Promise that resolves to migration result
   */
  private static async executeMigration(): Promise<MigrationResult> {
    const result: MigrationResult = {
      success: false,
      version: 0,
      migratedData: {},
      warnings: [],
      errors: [],
    };

    try {
      console.log('Starting data migration process...');
      const startTime = Date.now();

      // Get current migration version
      const currentVersion = await this.getCurrentMigrationVersion();
      result.version = currentVersion;

      // Detect legacy data
      const legacyData = await this.detectLegacyData();
      
      if (legacyData.hasLegacyData) {
        console.log('Legacy data detected, performing migration...');
        
        // Migrate configuration data
        const configMigration = await this.migrateConfigurationData(legacyData);
        if (configMigration.config) {
          result.migratedData.config = configMigration.config;
        }
        result.warnings.push(...configMigration.warnings);
        result.errors.push(...configMigration.errors);

        // Migrate navigation state
        const navigationMigration = await this.migrateNavigationState(legacyData);
        if (navigationMigration.navigationState) {
          result.migratedData.navigationState = navigationMigration.navigationState;
        }
        result.warnings.push(...navigationMigration.warnings);
        result.errors.push(...navigationMigration.errors);

        // Clean up legacy data
        await this.cleanupLegacyData(legacyData);
        result.warnings.push('Legacy data cleaned up');
      } else {
        console.log('No legacy data found, checking for version-specific migrations...');
        
        // Perform version-specific migrations
        const versionMigration = await this.performVersionSpecificMigrations(currentVersion);
        result.migratedData = { ...result.migratedData, ...versionMigration.migratedData };
        result.warnings.push(...versionMigration.warnings);
        result.errors.push(...versionMigration.errors);
      }

      // Validate migrated data
      const validation = await this.validateMigratedData(result.migratedData);
      if (!validation.isValid) {
        result.warnings.push(...validation.warnings);
        result.errors.push(...validation.errors);
        
        // Apply fallbacks for invalid data
        const fallbacks = await this.applyDataFallbacks(result.migratedData, validation);
        result.migratedData = fallbacks.data;
        result.warnings.push(...fallbacks.warnings);
      }

      // Update migration version
      await this.setMigrationVersion(CURRENT_MIGRATION_VERSION);

      // Calculate success
      result.success = result.errors.length === 0;
      
      const duration = Date.now() - startTime;
      console.log(`Data migration completed in ${duration}ms with ${result.warnings.length} warnings and ${result.errors.length} errors`);

      return result;

    } catch (error) {
      console.error('Migration execution failed:', error);
      result.success = false;
      result.errors.push(error instanceof Error ? error.message : 'Unknown migration error');
      return result;
    }
  }

  /**
   * Detect legacy data from previous app versions
   * @returns Promise that resolves to legacy data detection result
   */
  private static async detectLegacyData(): Promise<{
    hasLegacyData: boolean;
    legacyConfig?: LegacyConfig;
    legacyNavigation?: LegacyNavigationState;
    legacyKeys: string[];
  }> {
    const result = {
      hasLegacyData: false,
      legacyKeys: [] as string[],
    };

    try {
      // Check for legacy storage keys
      const legacyChecks = await Promise.all([
        AsyncStorage.getItem(LEGACY_STORAGE_KEYS.OLD_CONFIG),
        AsyncStorage.getItem(LEGACY_STORAGE_KEYS.OLD_NAVIGATION),
        AsyncStorage.getItem(LEGACY_STORAGE_KEYS.OLD_SETTINGS),
        AsyncStorage.getItem(LEGACY_STORAGE_KEYS.OLD_PROXY_CONFIGS),
        AsyncStorage.getItem(LEGACY_STORAGE_KEYS.OLD_AUTO_RELOAD),
      ]);

      const legacyKeyNames = Object.values(LEGACY_STORAGE_KEYS);
      
      for (let i = 0; i < legacyChecks.length; i++) {
        if (legacyChecks[i] !== null) {
          result.hasLegacyData = true;
          result.legacyKeys.push(legacyKeyNames[i]);
        }
      }

      // Parse legacy configuration if found
      if (legacyChecks[0]) {
        try {
          result.legacyConfig = JSON.parse(legacyChecks[0]);
        } catch (error) {
          console.warn('Failed to parse legacy config:', error);
        }
      }

      // Parse legacy navigation if found
      if (legacyChecks[1]) {
        try {
          result.legacyNavigation = JSON.parse(legacyChecks[1]);
        } catch (error) {
          console.warn('Failed to parse legacy navigation:', error);
        }
      }

      console.log(`Legacy data detection: ${result.hasLegacyData ? 'found' : 'not found'}, keys: ${result.legacyKeys.join(', ')}`);
      return result;

    } catch (error) {
      console.warn('Legacy data detection failed:', error);
      return result;
    }
  }

  /**
   * Migrate configuration data from legacy format
   * @param legacyData - Detected legacy data
   * @returns Promise that resolves to configuration migration result
   */
  private static async migrateConfigurationData(legacyData: any): Promise<{
    config?: AppConfig;
    warnings: string[];
    errors: string[];
  }> {
    const result = {
      warnings: [] as string[],
      errors: [] as string[],
    };

    try {
      console.log('Migrating configuration data...');
      
      // Start with default configuration
      let migratedConfig: AppConfig = { ...defaultConfig };

      // Migrate from legacy config if available
      if (legacyData.legacyConfig) {
        const legacy = legacyData.legacyConfig;

        // Migrate URL
        if (typeof legacy.url === 'string' && legacy.url.trim()) {
          const urlValidation = ValidationService.validateURL(legacy.url);
          if (urlValidation.isValid) {
            migratedConfig.url = legacy.url;
          } else {
            result.warnings.push(`Invalid legacy URL "${legacy.url}", using default`);
          }
        }

        // Migrate view count
        if (typeof legacy.viewCount === 'number') {
          const viewCount = Math.max(1, Math.min(20, Math.floor(legacy.viewCount)));
          migratedConfig.viewCount = viewCount;
          if (viewCount !== legacy.viewCount) {
            result.warnings.push(`Legacy view count ${legacy.viewCount} adjusted to ${viewCount}`);
          }
        }

        // Migrate proxy configurations
        if (Array.isArray(legacy.proxyConfigs)) {
          const migratedProxies = await this.migrateProxyConfigurations(legacy.proxyConfigs);
          migratedConfig.proxyConfigs = migratedProxies.configs;
          result.warnings.push(...migratedProxies.warnings);
          result.errors.push(...migratedProxies.errors);
        }

        // Migrate theme
        if (typeof legacy.theme === 'string' && ['dark', 'light'].includes(legacy.theme)) {
          migratedConfig.theme = legacy.theme as 'dark' | 'light';
        }

        // Migrate display mode
        if (typeof legacy.displayMode === 'string' && ['mobile', 'desktop'].includes(legacy.displayMode)) {
          migratedConfig.displayMode = legacy.displayMode as 'mobile' | 'desktop';
        }

        // Migrate auto-reload settings
        if (legacy.autoReload && typeof legacy.autoReload === 'object') {
          const autoReloadMigration = this.migrateAutoReloadConfig(legacy.autoReload);
          migratedConfig.autoReload = autoReloadMigration.config;
          result.warnings.push(...autoReloadMigration.warnings);
        }

        // Migrate performance settings if they exist
        if (legacy.performanceSettings && typeof legacy.performanceSettings === 'object') {
          const perfMigration = this.migratePerformanceSettings(legacy.performanceSettings);
          migratedConfig.performanceSettings = perfMigration.settings;
          result.warnings.push(...perfMigration.warnings);
        }

        // Migrate privacy settings if they exist
        if (legacy.privacySettings && typeof legacy.privacySettings === 'object') {
          const privacyMigration = this.migratePrivacySettings(legacy.privacySettings);
          migratedConfig.privacySettings = privacyMigration.settings;
          result.warnings.push(...privacyMigration.warnings);
        }

        // Migrate debug settings if they exist
        if (legacy.debugSettings && typeof legacy.debugSettings === 'object') {
          const debugMigration = this.migrateDebugSettings(legacy.debugSettings);
          migratedConfig.debugSettings = debugMigration.settings;
          result.warnings.push(...debugMigration.warnings);
        }
      }

      // Set migration timestamp
      migratedConfig.lastUpdated = new Date();

      console.log('Configuration migration completed');
      return { config: migratedConfig, ...result };

    } catch (error) {
      console.error('Configuration migration failed:', error);
      result.errors.push(error instanceof Error ? error.message : 'Configuration migration failed');
      return result;
    }
  }

  /**
   * Migrate proxy configurations from legacy format
   * @param legacyProxies - Legacy proxy configuration array
   * @returns Promise that resolves to migrated proxy configurations
   */
  private static async migrateProxyConfigurations(legacyProxies: any[]): Promise<{
    configs: AppConfig['proxyConfigs'];
    warnings: string[];
    errors: string[];
  }> {
    const result = {
      configs: [] as AppConfig['proxyConfigs'],
      warnings: [] as string[],
      errors: [] as string[],
    };

    try {
      // Ensure we have exactly 20 proxy configs
      const migratedConfigs = Array(20).fill(null).map(() => ({ type: 'custom' as const, value: '' }));

      for (let i = 0; i < Math.min(legacyProxies.length, 20); i++) {
        const legacyProxy = legacyProxies[i];

        if (typeof legacyProxy === 'string') {
          // Old string format - convert to new ProxyConfig format
          if (legacyProxy.trim()) {
            const proxyValidation = ValidationService.validateProxy(legacyProxy);
            if (proxyValidation.isValid) {
              migratedConfigs[i] = { type: 'custom', value: legacyProxy };
            } else {
              result.warnings.push(`Invalid legacy proxy at index ${i}: ${proxyValidation.error}`);
            }
          }
        } else if (legacyProxy && typeof legacyProxy === 'object') {
          // Already in new format or partially migrated
          if (legacyProxy.type && legacyProxy.value !== undefined) {
            migratedConfigs[i] = {
              type: ['preset', 'custom'].includes(legacyProxy.type) ? legacyProxy.type : 'custom',
              value: typeof legacyProxy.value === 'string' ? legacyProxy.value : '',
              ...(legacyProxy.presetId && { presetId: legacyProxy.presetId }),
            };
          } else {
            result.warnings.push(`Invalid legacy proxy object at index ${i}, using default`);
          }
        }
      }

      result.configs = migratedConfigs;
      return result;

    } catch (error) {
      console.error('Proxy configuration migration failed:', error);
      result.errors.push('Proxy configuration migration failed');
      result.configs = Array(20).fill(null).map(() => ({ type: 'custom' as const, value: '' }));
      return result;
    }
  }

  /**
   * Migrate auto-reload configuration from legacy format
   * @param legacyAutoReload - Legacy auto-reload configuration
   * @returns Migrated auto-reload configuration with warnings
   */
  private static migrateAutoReloadConfig(legacyAutoReload: any): {
    config: AppConfig['autoReload'];
    warnings: string[];
  } {
    const result = {
      config: { ...defaultConfig.autoReload },
      warnings: [] as string[],
    };

    try {
      // Migrate enabled flag
      if (typeof legacyAutoReload.enabled === 'boolean') {
        result.config.enabled = legacyAutoReload.enabled;
      }

      // Migrate interval
      if (typeof legacyAutoReload.interval === 'number') {
        const interval = Math.max(1, Math.min(10, Math.floor(legacyAutoReload.interval)));
        result.config.interval = interval;
        if (interval !== legacyAutoReload.interval) {
          result.warnings.push(`Auto-reload interval ${legacyAutoReload.interval} adjusted to ${interval}`);
        }
      }

      // Migrate remaining time
      if (typeof legacyAutoReload.remainingTime === 'number') {
        result.config.remainingTime = Math.max(0, legacyAutoReload.remainingTime);
      } else {
        // Calculate remaining time from interval
        result.config.remainingTime = result.config.interval * 60;
      }

      return result;

    } catch (error) {
      console.warn('Auto-reload migration failed:', error);
      result.warnings.push('Auto-reload migration failed, using defaults');
      return result;
    }
  }

  /**
   * Migrate performance settings from legacy format
   * @param legacyPerformance - Legacy performance settings
   * @returns Migrated performance settings with warnings
   */
  private static migratePerformanceSettings(legacyPerformance: any): {
    settings: AppConfig['performanceSettings'];
    warnings: string[];
  } {
    const result = {
      settings: { ...defaultConfig.performanceSettings },
      warnings: [] as string[],
    };

    try {
      // Migrate max active views
      if (typeof legacyPerformance.maxActiveViews === 'number') {
        const maxViews = Math.max(1, Math.min(20, Math.floor(legacyPerformance.maxActiveViews)));
        result.settings.maxActiveViews = maxViews;
        if (maxViews !== legacyPerformance.maxActiveViews) {
          result.warnings.push(`Max active views ${legacyPerformance.maxActiveViews} adjusted to ${maxViews}`);
        }
      }

      // Migrate memory threshold
      if (typeof legacyPerformance.memoryThreshold === 'number') {
        const threshold = Math.max(100, legacyPerformance.memoryThreshold);
        result.settings.memoryThreshold = threshold;
        if (threshold !== legacyPerformance.memoryThreshold) {
          result.warnings.push(`Memory threshold ${legacyPerformance.memoryThreshold} adjusted to ${threshold}`);
        }
      }

      // Migrate boolean settings
      if (typeof legacyPerformance.enableLazyLoading === 'boolean') {
        result.settings.enableLazyLoading = legacyPerformance.enableLazyLoading;
      }

      if (typeof legacyPerformance.enableWebViewPooling === 'boolean') {
        result.settings.enableWebViewPooling = legacyPerformance.enableWebViewPooling;
      }

      return result;

    } catch (error) {
      console.warn('Performance settings migration failed:', error);
      result.warnings.push('Performance settings migration failed, using defaults');
      return result;
    }
  }

  /**
   * Migrate privacy settings from legacy format
   * @param legacyPrivacy - Legacy privacy settings
   * @returns Migrated privacy settings with warnings
   */
  private static migratePrivacySettings(legacyPrivacy: any): {
    settings: AppConfig['privacySettings'];
    warnings: string[];
  } {
    const result = {
      settings: { ...defaultConfig.privacySettings },
      warnings: [] as string[],
    };

    try {
      // Migrate history retention days
      if (typeof legacyPrivacy.historyRetentionDays === 'number') {
        if (legacyPrivacy.historyRetentionDays === -1 || legacyPrivacy.historyRetentionDays >= 1) {
          result.settings.historyRetentionDays = legacyPrivacy.historyRetentionDays;
        } else {
          result.warnings.push(`Invalid history retention days ${legacyPrivacy.historyRetentionDays}, using default`);
        }
      }

      // Migrate analytics setting
      if (typeof legacyPrivacy.enableAnalytics === 'boolean') {
        result.settings.enableAnalytics = legacyPrivacy.enableAnalytics;
      }

      return result;

    } catch (error) {
      console.warn('Privacy settings migration failed:', error);
      result.warnings.push('Privacy settings migration failed, using defaults');
      return result;
    }
  }

  /**
   * Migrate debug settings from legacy format
   * @param legacyDebug - Legacy debug settings
   * @returns Migrated debug settings with warnings
   */
  private static migrateDebugSettings(legacyDebug: any): {
    settings: AppConfig['debugSettings'];
    warnings: string[];
  } {
    const result = {
      settings: { ...defaultConfig.debugSettings },
      warnings: [] as string[],
    };

    try {
      // Migrate boolean debug settings
      if (typeof legacyDebug.debugMode === 'boolean') {
        result.settings.debugMode = legacyDebug.debugMode;
      }

      if (typeof legacyDebug.showPerformanceOverlay === 'boolean') {
        result.settings.showPerformanceOverlay = legacyDebug.showPerformanceOverlay;
      }

      if (typeof legacyDebug.enableVerboseLogging === 'boolean') {
        result.settings.enableVerboseLogging = legacyDebug.enableVerboseLogging;
      }

      return result;

    } catch (error) {
      console.warn('Debug settings migration failed:', error);
      result.warnings.push('Debug settings migration failed, using defaults');
      return result;
    }
  }

  /**
   * Migrate navigation state from legacy format to new tab-based format
   * @param legacyData - Detected legacy data
   * @returns Promise that resolves to navigation migration result
   */
  private static async migrateNavigationState(legacyData: any): Promise<{
    navigationState?: NavigationState;
    warnings: string[];
    errors: string[];
  }> {
    const result = {
      warnings: [] as string[],
      errors: [] as string[],
    };

    try {
      console.log('Migrating navigation state...');

      // Create default navigation state
      const migratedNavigation: NavigationState = {
        activeTab: 'Home',
        tabHistory: ['Home'],
        lastActiveTime: {
          Home: Date.now(),
          History: 0,
          Performance: 0,
          Settings: 0,
        },
        tabStates: {
          Home: {},
          History: {},
          Performance: {},
          Settings: {},
        },
      };

      // Migrate from legacy navigation if available
      if (legacyData.legacyNavigation) {
        const legacy = legacyData.legacyNavigation;

        // Map legacy screen names to new tab names
        const screenToTabMap: Record<string, TabName> = {
          'Browser': 'Home',
          'Home': 'Home',
          'Settings': 'Settings',
          'History': 'History',
          'Performance': 'Performance',
          // Add other legacy screen mappings as needed
        };

        // Migrate active screen to active tab
        if (typeof legacy.currentScreen === 'string') {
          const mappedTab = screenToTabMap[legacy.currentScreen];
          if (mappedTab) {
            migratedNavigation.activeTab = mappedTab;
            migratedNavigation.lastActiveTime[mappedTab] = Date.now();
            result.warnings.push(`Migrated active screen "${legacy.currentScreen}" to tab "${mappedTab}"`);
          } else {
            result.warnings.push(`Unknown legacy screen "${legacy.currentScreen}", defaulting to Home tab`);
          }
        }

        // Migrate navigation history
        if (Array.isArray(legacy.history)) {
          const migratedHistory: TabName[] = [];
          for (const screen of legacy.history) {
            const mappedTab = screenToTabMap[screen];
            if (mappedTab && !migratedHistory.includes(mappedTab)) {
              migratedHistory.push(mappedTab);
            }
          }
          if (migratedHistory.length > 0) {
            migratedNavigation.tabHistory = migratedHistory.slice(0, 10); // Limit to 10 entries
          }
        }

        // Migrate last active time if available
        if (typeof legacy.lastActiveTime === 'number') {
          migratedNavigation.lastActiveTime[migratedNavigation.activeTab] = legacy.lastActiveTime;
        }
      }

      console.log('Navigation state migration completed');
      return { navigationState: migratedNavigation, ...result };

    } catch (error) {
      console.error('Navigation state migration failed:', error);
      result.errors.push(error instanceof Error ? error.message : 'Navigation state migration failed');
      return result;
    }
  }

  /**
   * Perform version-specific migrations for incremental updates
   * @param currentVersion - Current migration version
   * @returns Promise that resolves to version-specific migration result
   */
  private static async performVersionSpecificMigrations(currentVersion: number): Promise<{
    migratedData: {
      config?: AppConfig;
      navigationState?: NavigationState;
    };
    warnings: string[];
    errors: string[];
  }> {
    const result = {
      migratedData: {},
      warnings: [] as string[],
      errors: [] as string[],
    };

    try {
      console.log(`Performing version-specific migrations from version ${currentVersion}...`);

      // Migration from version 0 to 1: Basic structure setup
      if (currentVersion < 1) {
        console.log('Performing migration to version 1...');
        
        // Ensure basic configuration structure exists
        try {
          const existingConfig = await StorageService.loadConfig();
          
          // Validate and fix any structural issues
          const fixedConfig = await this.fixConfigurationStructure(existingConfig);
          if (fixedConfig.hasChanges) {
            result.migratedData.config = fixedConfig.config;
            result.warnings.push(...fixedConfig.warnings);
          }
        } catch (error) {
          result.warnings.push('Failed to load existing config during v1 migration, will use defaults');
        }
      }

      // Migration from version 1 to 2: Navigation state introduction
      if (currentVersion < 2) {
        console.log('Performing migration to version 2...');
        
        // Initialize navigation state if it doesn't exist
        try {
          const { navigationStateService } = require('./NavigationStateService');
          await navigationStateService.loadNavigationState();
          
          // Get current navigation state
          const currentNavState = navigationStateService.getNavigationState();
          result.migratedData.navigationState = currentNavState;
          result.warnings.push('Navigation state initialized for tab navigation');
        } catch (error) {
          result.warnings.push('Failed to initialize navigation state during v2 migration');
        }
      }

      // Migration from version 2 to 3: Enhanced settings and privacy controls
      if (currentVersion < 3) {
        console.log('Performing migration to version 3...');
        
        // Ensure all new settings fields are present
        try {
          const existingConfig = await StorageService.loadConfig();
          const enhancedConfig = await this.addEnhancedSettings(existingConfig);
          
          if (enhancedConfig.hasChanges) {
            result.migratedData.config = enhancedConfig.config;
            result.warnings.push(...enhancedConfig.warnings);
          }
        } catch (error) {
          result.warnings.push('Failed to add enhanced settings during v3 migration');
        }
      }

      console.log(`Version-specific migrations completed for version ${currentVersion}`);
      return result;

    } catch (error) {
      console.error('Version-specific migrations failed:', error);
      result.errors.push(error instanceof Error ? error.message : 'Version-specific migrations failed');
      return result;
    }
  }

  /**
   * Fix configuration structure issues
   * @param config - Configuration to fix
   * @returns Promise that resolves to fixed configuration result
   */
  private static async fixConfigurationStructure(config: AppConfig): Promise<{
    config: AppConfig;
    hasChanges: boolean;
    warnings: string[];
  }> {
    const result = {
      config: { ...config },
      hasChanges: false,
      warnings: [] as string[],
    };

    try {
      // Ensure proxy configs array has exactly 20 elements
      if (!Array.isArray(result.config.proxyConfigs) || result.config.proxyConfigs.length !== 20) {
        const newProxyConfigs = Array(20).fill(null).map(() => ({ type: 'custom' as const, value: '' }));
        
        if (Array.isArray(result.config.proxyConfigs)) {
          // Copy existing configs up to 20
          for (let i = 0; i < Math.min(result.config.proxyConfigs.length, 20); i++) {
            if (result.config.proxyConfigs[i] && typeof result.config.proxyConfigs[i] === 'object') {
              newProxyConfigs[i] = result.config.proxyConfigs[i];
            }
          }
        }
        
        result.config.proxyConfigs = newProxyConfigs;
        result.hasChanges = true;
        result.warnings.push('Fixed proxy configurations array structure');
      }

      // Ensure view count is within valid range
      if (typeof result.config.viewCount !== 'number' || result.config.viewCount < 1 || result.config.viewCount > 20) {
        const oldViewCount = result.config.viewCount;
        result.config.viewCount = Math.max(1, Math.min(20, Math.floor(result.config.viewCount || 2)));
        result.hasChanges = true;
        result.warnings.push(`Fixed view count from ${oldViewCount} to ${result.config.viewCount}`);
      }

      // Ensure auto-reload configuration is complete
      if (!result.config.autoReload || typeof result.config.autoReload !== 'object') {
        result.config.autoReload = { ...defaultConfig.autoReload };
        result.hasChanges = true;
        result.warnings.push('Fixed auto-reload configuration structure');
      } else {
        // Validate individual auto-reload fields
        if (typeof result.config.autoReload.enabled !== 'boolean') {
          result.config.autoReload.enabled = defaultConfig.autoReload.enabled;
          result.hasChanges = true;
        }
        if (typeof result.config.autoReload.interval !== 'number' || result.config.autoReload.interval < 1 || result.config.autoReload.interval > 10) {
          result.config.autoReload.interval = defaultConfig.autoReload.interval;
          result.hasChanges = true;
        }
        if (typeof result.config.autoReload.remainingTime !== 'number' || result.config.autoReload.remainingTime < 0) {
          result.config.autoReload.remainingTime = result.config.autoReload.interval * 60;
          result.hasChanges = true;
        }
      }

      // Ensure performance settings are complete
      if (!result.config.performanceSettings || typeof result.config.performanceSettings !== 'object') {
        result.config.performanceSettings = { ...defaultConfig.performanceSettings };
        result.hasChanges = true;
        result.warnings.push('Added missing performance settings');
      }

      return result;

    } catch (error) {
      console.warn('Configuration structure fix failed:', error);
      result.warnings.push('Configuration structure fix failed, some issues may remain');
      return result;
    }
  }

  /**
   * Add enhanced settings for version 3 migration
   * @param config - Configuration to enhance
   * @returns Promise that resolves to enhanced configuration result
   */
  private static async addEnhancedSettings(config: AppConfig): Promise<{
    config: AppConfig;
    hasChanges: boolean;
    warnings: string[];
  }> {
    const result = {
      config: { ...config },
      hasChanges: false,
      warnings: [] as string[],
    };

    try {
      // Add privacy settings if missing
      if (!result.config.privacySettings || typeof result.config.privacySettings !== 'object') {
        result.config.privacySettings = { ...defaultConfig.privacySettings };
        result.hasChanges = true;
        result.warnings.push('Added privacy settings');
      }

      // Add debug settings if missing
      if (!result.config.debugSettings || typeof result.config.debugSettings !== 'object') {
        result.config.debugSettings = { ...defaultConfig.debugSettings };
        result.hasChanges = true;
        result.warnings.push('Added debug settings');
      }

      // Ensure all performance settings fields are present
      const defaultPerf = defaultConfig.performanceSettings;
      const currentPerf = result.config.performanceSettings;
      
      if (typeof currentPerf.maxActiveViews !== 'number') {
        currentPerf.maxActiveViews = defaultPerf.maxActiveViews;
        result.hasChanges = true;
      }
      if (typeof currentPerf.memoryThreshold !== 'number') {
        currentPerf.memoryThreshold = defaultPerf.memoryThreshold;
        result.hasChanges = true;
      }
      if (typeof currentPerf.enableLazyLoading !== 'boolean') {
        currentPerf.enableLazyLoading = defaultPerf.enableLazyLoading;
        result.hasChanges = true;
      }
      if (typeof currentPerf.enableWebViewPooling !== 'boolean') {
        currentPerf.enableWebViewPooling = defaultPerf.enableWebViewPooling;
        result.hasChanges = true;
      }

      if (result.hasChanges) {
        result.warnings.push('Enhanced performance settings with missing fields');
      }

      return result;

    } catch (error) {
      console.warn('Enhanced settings addition failed:', error);
      result.warnings.push('Enhanced settings addition failed, some features may not be available');
      return result;
    }
  }

  /**
   * Validate migrated data for consistency and completeness
   * @param migratedData - Data to validate
   * @returns Promise that resolves to validation result
   */
  private static async validateMigratedData(migratedData: {
    config?: AppConfig;
    navigationState?: NavigationState;
  }): Promise<{
    isValid: boolean;
    warnings: string[];
    errors: string[];
  }> {
    const result = {
      isValid: true,
      warnings: [] as string[],
      errors: [] as string[],
    };

    try {
      // Validate configuration if present
      if (migratedData.config) {
        const configValidation = await this.validateMigratedConfig(migratedData.config);
        result.warnings.push(...configValidation.warnings);
        result.errors.push(...configValidation.errors);
        if (!configValidation.isValid) {
          result.isValid = false;
        }
      }

      // Validate navigation state if present
      if (migratedData.navigationState) {
        const navValidation = this.validateMigratedNavigationState(migratedData.navigationState);
        result.warnings.push(...navValidation.warnings);
        result.errors.push(...navValidation.errors);
        if (!navValidation.isValid) {
          result.isValid = false;
        }
      }

      return result;

    } catch (error) {
      console.error('Migrated data validation failed:', error);
      result.isValid = false;
      result.errors.push('Migrated data validation failed');
      return result;
    }
  }

  /**
   * Validate migrated configuration
   * @param config - Configuration to validate
   * @returns Promise that resolves to configuration validation result
   */
  private static async validateMigratedConfig(config: AppConfig): Promise<{
    isValid: boolean;
    warnings: string[];
    errors: string[];
  }> {
    const result = {
      isValid: true,
      warnings: [] as string[],
      errors: [] as string[],
    };

    try {
      // Use StorageService validation
      const validation = (StorageService as any).validateConfig(config);
      
      if (!validation.isValid) {
        result.isValid = false;
        result.errors.push(...validation.errors);
      }

      // Additional migration-specific validations
      if (config.viewCount < 1 || config.viewCount > 20) {
        result.errors.push(`Invalid view count: ${config.viewCount}`);
        result.isValid = false;
      }

      if (!Array.isArray(config.proxyConfigs) || config.proxyConfigs.length !== 20) {
        result.errors.push('Invalid proxy configurations array');
        result.isValid = false;
      }

      return result;

    } catch (error) {
      console.error('Configuration validation failed:', error);
      result.isValid = false;
      result.errors.push('Configuration validation failed');
      return result;
    }
  }

  /**
   * Validate migrated navigation state
   * @param navigationState - Navigation state to validate
   * @returns Navigation state validation result
   */
  private static validateMigratedNavigationState(navigationState: NavigationState): {
    isValid: boolean;
    warnings: string[];
    errors: string[];
  } {
    const result = {
      isValid: true,
      warnings: [] as string[],
      errors: [] as string[],
    };

    try {
      const validTabs: TabName[] = ['Home', 'History', 'Performance', 'Settings'];

      // Validate active tab
      if (!validTabs.includes(navigationState.activeTab)) {
        result.errors.push(`Invalid active tab: ${navigationState.activeTab}`);
        result.isValid = false;
      }

      // Validate tab history
      if (!Array.isArray(navigationState.tabHistory)) {
        result.errors.push('Tab history must be an array');
        result.isValid = false;
      } else {
        const invalidTabs = navigationState.tabHistory.filter(tab => !validTabs.includes(tab));
        if (invalidTabs.length > 0) {
          result.warnings.push(`Invalid tabs in history: ${invalidTabs.join(', ')}`);
        }
      }

      // Validate last active time
      if (!navigationState.lastActiveTime || typeof navigationState.lastActiveTime !== 'object') {
        result.errors.push('Last active time must be an object');
        result.isValid = false;
      } else {
        for (const tab of validTabs) {
          if (typeof navigationState.lastActiveTime[tab] !== 'number') {
            result.warnings.push(`Missing or invalid last active time for tab: ${tab}`);
          }
        }
      }

      // Validate tab states
      if (!navigationState.tabStates || typeof navigationState.tabStates !== 'object') {
        result.errors.push('Tab states must be an object');
        result.isValid = false;
      }

      return result;

    } catch (error) {
      console.error('Navigation state validation failed:', error);
      result.isValid = false;
      result.errors.push('Navigation state validation failed');
      return result;
    }
  }

  /**
   * Apply fallbacks for invalid migrated data
   * @param migratedData - Data to apply fallbacks to
   * @param validation - Validation result
   * @returns Promise that resolves to data with fallbacks applied
   */
  private static async applyDataFallbacks(
    migratedData: { config?: AppConfig; navigationState?: NavigationState },
    validation: { warnings: string[]; errors: string[] }
  ): Promise<{
    data: { config?: AppConfig; navigationState?: NavigationState };
    warnings: string[];
  }> {
    const result = {
      data: { ...migratedData },
      warnings: [] as string[],
    };

    try {
      // Apply configuration fallbacks
      if (migratedData.config && validation.errors.some(error => error.includes('config') || error.includes('Configuration'))) {
        console.log('Applying configuration fallbacks...');
        
        // Use default configuration as base
        result.data.config = { ...defaultConfig };
        
        // Try to preserve valid parts of the migrated config
        if (migratedData.config.url) {
          const urlValidation = ValidationService.validateURL(migratedData.config.url);
          if (urlValidation.isValid) {
            result.data.config.url = migratedData.config.url;
          }
        }
        
        if (typeof migratedData.config.viewCount === 'number' && migratedData.config.viewCount >= 1 && migratedData.config.viewCount <= 20) {
          result.data.config.viewCount = migratedData.config.viewCount;
        }
        
        if (migratedData.config.theme && ['dark', 'light'].includes(migratedData.config.theme)) {
          result.data.config.theme = migratedData.config.theme;
        }
        
        if (migratedData.config.displayMode && ['mobile', 'desktop'].includes(migratedData.config.displayMode)) {
          result.data.config.displayMode = migratedData.config.displayMode;
        }
        
        result.warnings.push('Applied configuration fallbacks due to validation errors');
      }

      // Apply navigation state fallbacks
      if (migratedData.navigationState && validation.errors.some(error => error.includes('navigation') || error.includes('Tab'))) {
        console.log('Applying navigation state fallbacks...');
        
        result.data.navigationState = {
          activeTab: 'Home',
          tabHistory: ['Home'],
          lastActiveTime: {
            Home: Date.now(),
            History: 0,
            Performance: 0,
            Settings: 0,
          },
          tabStates: {
            Home: {},
            History: {},
            Performance: {},
            Settings: {},
          },
        };
        
        result.warnings.push('Applied navigation state fallbacks due to validation errors');
      }

      return result;

    } catch (error) {
      console.error('Fallback application failed:', error);
      result.warnings.push('Fallback application failed, some data may be invalid');
      return result;
    }
  }

  /**
   * Clean up legacy data after successful migration
   * @param legacyData - Legacy data detection result
   * @returns Promise that resolves when cleanup is complete
   */
  private static async cleanupLegacyData(legacyData: any): Promise<void> {
    try {
      console.log('Cleaning up legacy data...');
      
      // Remove legacy storage keys
      const keysToRemove = legacyData.legacyKeys || [];
      
      if (keysToRemove.length > 0) {
        await Promise.all(
          keysToRemove.map(key => 
            AsyncStorage.removeItem(key).catch(error => 
              console.warn(`Failed to remove legacy key ${key}:`, error)
            )
          )
        );
        
        console.log(`Cleaned up ${keysToRemove.length} legacy storage keys`);
      }

    } catch (error) {
      console.warn('Legacy data cleanup failed:', error);
      // Don't throw as cleanup failure is not critical
    }
  }

  /**
   * Create a backup of current data before migration
   * @returns Promise that resolves to backup result
   */
  static async createMigrationBackup(): Promise<{
    success: boolean;
    backupKey?: string;
    error?: string;
  }> {
    try {
      console.log('Creating migration backup...');
      
      const backupKey = `@multi_view_app_migration_backup_${Date.now()}`;
      
      // Collect current data
      const currentData = {
        config: null as any,
        navigationState: null as any,
        timestamp: Date.now(),
        version: await this.getCurrentMigrationVersion(),
      };

      // Try to load current configuration
      try {
        currentData.config = await StorageService.loadConfig();
      } catch (error) {
        console.warn('Failed to backup current config:', error);
      }

      // Try to load current navigation state
      try {
        const { navigationStateService } = require('./NavigationStateService');
        currentData.navigationState = navigationStateService.getNavigationState();
      } catch (error) {
        console.warn('Failed to backup current navigation state:', error);
      }

      // Save backup
      await AsyncStorage.setItem(backupKey, JSON.stringify(currentData));
      
      console.log(`Migration backup created with key: ${backupKey}`);
      return { success: true, backupKey };

    } catch (error) {
      console.error('Migration backup creation failed:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown backup error' 
      };
    }
  }

  /**
   * Restore data from a migration backup
   * @param backupKey - Backup key to restore from
   * @returns Promise that resolves to restore result
   */
  static async restoreFromBackup(backupKey: string): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      console.log(`Restoring from backup: ${backupKey}`);
      
      // Load backup data
      const backupString = await AsyncStorage.getItem(backupKey);
      if (!backupString) {
        throw new Error('Backup not found');
      }

      const backupData = JSON.parse(backupString);
      
      // Restore configuration if available
      if (backupData.config) {
        await StorageService.saveConfig(backupData.config);
        console.log('Configuration restored from backup');
      }

      // Restore navigation state if available
      if (backupData.navigationState) {
        const { navigationStateService } = require('./NavigationStateService');
        navigationStateService.state = backupData.navigationState;
        await navigationStateService.saveNavigationState();
        console.log('Navigation state restored from backup');
      }

      // Restore migration version
      if (typeof backupData.version === 'number') {
        await this.setMigrationVersion(backupData.version);
        console.log(`Migration version restored to ${backupData.version}`);
      }

      console.log('Backup restoration completed successfully');
      return { success: true };

    } catch (error) {
      console.error('Backup restoration failed:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown restore error' 
      };
    }
  }

  /**
   * List available migration backups
   * @returns Promise that resolves to list of available backups
   */
  static async listMigrationBackups(): Promise<Array<{
    key: string;
    timestamp: number;
    version: number;
  }>> {
    try {
      const allKeys = await AsyncStorage.getAllKeys();
      const backupKeys = allKeys.filter(key => key.startsWith('@multi_view_app_migration_backup_'));
      
      const backups = [];
      
      for (const key of backupKeys) {
        try {
          const backupString = await AsyncStorage.getItem(key);
          if (backupString) {
            const backupData = JSON.parse(backupString);
            backups.push({
              key,
              timestamp: backupData.timestamp || 0,
              version: backupData.version || 0,
            });
          }
        } catch (error) {
          console.warn(`Failed to parse backup ${key}:`, error);
        }
      }
      
      // Sort by timestamp (newest first)
      backups.sort((a, b) => b.timestamp - a.timestamp);
      
      return backups;

    } catch (error) {
      console.error('Failed to list migration backups:', error);
      return [];
    }
  }

  /**
   * Clean up old migration backups (keep only the 3 most recent)
   * @returns Promise that resolves when cleanup is complete
   */
  static async cleanupOldBackups(): Promise<void> {
    try {
      const backups = await this.listMigrationBackups();
      
      // Keep only the 3 most recent backups
      const backupsToDelete = backups.slice(3);
      
      if (backupsToDelete.length > 0) {
        await Promise.all(
          backupsToDelete.map(backup => 
            AsyncStorage.removeItem(backup.key).catch(error => 
              console.warn(`Failed to remove old backup ${backup.key}:`, error)
            )
          )
        );
        
        console.log(`Cleaned up ${backupsToDelete.length} old migration backups`);
      }

    } catch (error) {
      console.warn('Migration backup cleanup failed:', error);
    }
  }

  /**
   * Preserve user preferences during migration
   * @param oldConfig - Old configuration
   * @param newConfig - New configuration
   * @returns Configuration with preserved user preferences
   */
  static preserveUserPreferences(oldConfig: any, newConfig: AppConfig): AppConfig {
    const preserved = { ...newConfig };

    try {
      // Preserve user's URL preference
      if (oldConfig.url && typeof oldConfig.url === 'string' && oldConfig.url !== defaultConfig.url) {
        try {
          const urlValidation = ValidationService.validateURL(oldConfig.url);
          if (urlValidation.isValid) {
            preserved.url = oldConfig.url;
          }
        } catch (error) {
          console.warn('URL validation failed during preference preservation:', error);
        }
      }

      // Preserve user's view count preference
      if (typeof oldConfig.viewCount === 'number' && oldConfig.viewCount !== defaultConfig.viewCount) {
        const viewCount = Math.max(1, Math.min(20, Math.floor(oldConfig.viewCount)));
        preserved.viewCount = viewCount;
      }

      // Preserve user's theme preference
      if (oldConfig.theme && oldConfig.theme !== defaultConfig.theme && ['dark', 'light'].includes(oldConfig.theme)) {
        preserved.theme = oldConfig.theme;
      }

      // Preserve user's display mode preference
      if (oldConfig.displayMode && oldConfig.displayMode !== defaultConfig.displayMode && ['mobile', 'desktop'].includes(oldConfig.displayMode)) {
        preserved.displayMode = oldConfig.displayMode;
      }

      // Preserve user's auto-reload preferences
      if (oldConfig.autoReload && typeof oldConfig.autoReload === 'object') {
        if (typeof oldConfig.autoReload.enabled === 'boolean') {
          preserved.autoReload.enabled = oldConfig.autoReload.enabled;
        }
        if (typeof oldConfig.autoReload.interval === 'number' && oldConfig.autoReload.interval >= 1 && oldConfig.autoReload.interval <= 10) {
          preserved.autoReload.interval = oldConfig.autoReload.interval;
          preserved.autoReload.remainingTime = oldConfig.autoReload.interval * 60;
        }
      }

      // Preserve user's performance preferences
      if (oldConfig.performanceSettings && typeof oldConfig.performanceSettings === 'object') {
        const oldPerf = oldConfig.performanceSettings;
        if (typeof oldPerf.maxActiveViews === 'number' && oldPerf.maxActiveViews >= 1 && oldPerf.maxActiveViews <= 20) {
          preserved.performanceSettings.maxActiveViews = oldPerf.maxActiveViews;
        }
        if (typeof oldPerf.memoryThreshold === 'number' && oldPerf.memoryThreshold >= 100) {
          preserved.performanceSettings.memoryThreshold = oldPerf.memoryThreshold;
        }
        if (typeof oldPerf.enableLazyLoading === 'boolean') {
          preserved.performanceSettings.enableLazyLoading = oldPerf.enableLazyLoading;
        }
        if (typeof oldPerf.enableWebViewPooling === 'boolean') {
          preserved.performanceSettings.enableWebViewPooling = oldPerf.enableWebViewPooling;
        }
      }

      // Preserve user's privacy preferences
      if (oldConfig.privacySettings && typeof oldConfig.privacySettings === 'object') {
        const oldPrivacy = oldConfig.privacySettings;
        if (typeof oldPrivacy.historyRetentionDays === 'number' && (oldPrivacy.historyRetentionDays === -1 || oldPrivacy.historyRetentionDays >= 1)) {
          preserved.privacySettings.historyRetentionDays = oldPrivacy.historyRetentionDays;
        }
        if (typeof oldPrivacy.enableAnalytics === 'boolean') {
          preserved.privacySettings.enableAnalytics = oldPrivacy.enableAnalytics;
        }
      }

      // Preserve user's debug preferences
      if (oldConfig.debugSettings && typeof oldConfig.debugSettings === 'object') {
        const oldDebug = oldConfig.debugSettings;
        if (typeof oldDebug.debugMode === 'boolean') {
          preserved.debugSettings.debugMode = oldDebug.debugMode;
        }
        if (typeof oldDebug.showPerformanceOverlay === 'boolean') {
          preserved.debugSettings.showPerformanceOverlay = oldDebug.showPerformanceOverlay;
        }
        if (typeof oldDebug.enableVerboseLogging === 'boolean') {
          preserved.debugSettings.enableVerboseLogging = oldDebug.enableVerboseLogging;
        }
      }

      console.log('User preferences preserved during migration');
      return preserved;

    } catch (error) {
      console.warn('Failed to preserve user preferences:', error);
      return newConfig;
    }
  }

  /**
   * Handle emergency data recovery when all else fails
   * @returns Promise that resolves to emergency recovery result
   */
  static async performEmergencyRecovery(): Promise<{
    success: boolean;
    config: AppConfig;
    message: string;
  }> {
    try {
      console.log('Performing emergency data recovery...');

      // Create a minimal working configuration
      const emergencyConfig: AppConfig = {
        url: 'https://www.google.com',
        viewCount: 1,
        proxyConfigs: Array(20).fill(null).map(() => ({ type: 'custom' as const, value: '' })),
        theme: 'dark',
        autoReload: {
          enabled: false,
          interval: 3,
          remainingTime: 180,
        },
        displayMode: 'mobile',
        performanceSettings: {
          maxActiveViews: 5,
          memoryThreshold: 256,
          enableLazyLoading: true,
          enableWebViewPooling: true,
        },
        privacySettings: {
          historyRetentionDays: 30,
          enableAnalytics: false,
        },
        debugSettings: {
          debugMode: false,
          showPerformanceOverlay: false,
          enableVerboseLogging: false,
        },
        lastUpdated: new Date(),
      };

      // Try to save the emergency configuration
      await StorageService.saveConfig(emergencyConfig);

      // Reset migration version to current
      await this.setMigrationVersion(CURRENT_MIGRATION_VERSION);

      console.log('Emergency recovery completed successfully');
      return {
        success: true,
        config: emergencyConfig,
        message: 'Emergency recovery completed, app reset to safe defaults',
      };

    } catch (error) {
      console.error('Emergency recovery failed:', error);
      
      // Return in-memory configuration as last resort
      const lastResortConfig: AppConfig = {
        url: 'https://www.example.com',
        viewCount: 1,
        proxyConfigs: [{ type: 'custom', value: '' }],
        theme: 'dark',
        autoReload: { enabled: false, interval: 3, remainingTime: 180 },
        displayMode: 'mobile',
        performanceSettings: {
          maxActiveViews: 1,
          memoryThreshold: 128,
          enableLazyLoading: false,
          enableWebViewPooling: false,
        },
        privacySettings: {
          historyRetentionDays: 7,
          enableAnalytics: false,
        },
        debugSettings: {
          debugMode: false,
          showPerformanceOverlay: false,
          enableVerboseLogging: false,
        },
        lastUpdated: new Date(),
      };

      return {
        success: false,
        config: lastResortConfig,
        message: 'Emergency recovery failed, using minimal in-memory configuration',
      };
    }
  }
}