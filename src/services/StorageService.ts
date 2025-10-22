import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppConfig, ProxyConfig, AutoReloadConfig, PerformanceSettings, PrivacySettings, DebugSettings } from '../utils/types';
import { ValidationService } from './ValidationService';
import { PROXY_PRESETS } from '../utils/constants';

// Storage keys
export const STORAGE_KEYS = {
  APP_CONFIG: '@multi_view_app_config',
  CONFIG_VERSION: '@multi_view_app_config_version',
  PROXY_PRESETS: '@multi_view_app_proxy_presets',
  PERFORMANCE_SETTINGS: '@multi_view_app_performance_settings',
  AUTO_RELOAD_SETTINGS: '@multi_view_app_auto_reload_settings',
  DISPLAY_MODE: '@multi_view_app_display_mode',
} as const;

// Current configuration schema version
const CURRENT_CONFIG_VERSION = 2;

// Default proxy configuration
const defaultProxyConfig: ProxyConfig = {
  type: 'custom',
  value: '',
};

// Default auto-reload configuration
const defaultAutoReloadConfig: AutoReloadConfig = {
  enabled: true,
  interval: 3, // 3 minutes
  remainingTime: 180, // 3 minutes in seconds
};

// Default performance settings
const defaultPerformanceSettings: PerformanceSettings = {
  maxActiveViews: 10,
  memoryThreshold: 512, // 512MB
  enableLazyLoading: true,
  enableWebViewPooling: true,
};

// Default privacy settings
const defaultPrivacySettings: PrivacySettings = {
  historyRetentionDays: 30, // 30 days
  enableAnalytics: false,
};

// Default debug settings
const defaultDebugSettings: DebugSettings = {
  debugMode: false,
  showPerformanceOverlay: false,
  enableVerboseLogging: false,
};

// Proxy preset storage interface
interface StoredProxyPresets {
  presets: typeof PROXY_PRESETS;
  customPresets: Array<{
    id: string;
    name: string;
    value: string;
    description: string;
    isCustom: true;
  }>;
  lastUpdated: Date;
}

// Default configuration
export const defaultConfig: AppConfig = {
  url: 'https://www.google.com',
  viewCount: 2,
  proxyConfigs: Array(20).fill(null).map(() => ({ ...defaultProxyConfig })),
  theme: 'dark',
  autoReload: { ...defaultAutoReloadConfig },
  displayMode: 'mobile',
  performanceSettings: { ...defaultPerformanceSettings },
  privacySettings: { ...defaultPrivacySettings },
  debugSettings: { ...defaultDebugSettings },
  lastUpdated: null,
};

// Configuration validation schema
interface ConfigValidationResult {
  isValid: boolean;
  errors: string[];
  migratedConfig?: AppConfig;
}

/**
 * StorageService class for managing persistent data storage
 * Handles configuration data with validation, migration, and error recovery
 */
export class StorageService {
  /**
   * Save configuration data to AsyncStorage
   * @param config - Configuration object to save
   * @returns Promise that resolves when save is complete
   */
  static async saveConfig(config: AppConfig): Promise<void> {
    try {
      // Validate configuration before saving
      const validationResult = this.validateConfig(config);
      if (!validationResult.isValid) {
        const errorMessage = `Invalid configuration: ${validationResult.errors.join(', ')}`;
        console.error('Configuration validation failed:', {
          config,
          errors: validationResult.errors
        });
        throw new Error(errorMessage);
      }

      // Create a clean config object with timestamp
      const configToSave: AppConfig = {
        ...config,
        lastUpdated: new Date(),
      };

      // Save configuration and version
      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEYS.APP_CONFIG, JSON.stringify(configToSave)),
        AsyncStorage.setItem(STORAGE_KEYS.CONFIG_VERSION, CURRENT_CONFIG_VERSION.toString()),
      ]);

      console.log('Configuration saved successfully');
    } catch (error) {
      console.error('Failed to save configuration:', error);
      throw new Error(`Storage save failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Load configuration data from AsyncStorage
   * @returns Promise that resolves to configuration object or default config
   */
  static async loadConfig(): Promise<AppConfig> {
    try {
      // Load configuration and version
      const [configString, versionString] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.APP_CONFIG),
        AsyncStorage.getItem(STORAGE_KEYS.CONFIG_VERSION),
      ]);

      // Return default config if no stored config exists
      if (!configString) {
        console.log('No stored configuration found, using defaults');
        return { ...defaultConfig };
      }

      // Parse stored configuration
      const storedConfig = JSON.parse(configString) as AppConfig;
      const storedVersion = versionString ? parseInt(versionString, 10) : 0;

      // Handle version migration if needed
      const migratedConfig = await this.migrateConfig(storedConfig, storedVersion);

      // Validate the loaded/migrated configuration
      const validationResult = this.validateConfig(migratedConfig);
      
      if (validationResult.isValid) {
        console.log('Configuration loaded successfully');
        return migratedConfig;
      } else {
        console.warn('Loaded configuration is invalid, using defaults:', validationResult.errors);
        return { ...defaultConfig };
      }
    } catch (error) {
      console.error('Failed to load configuration:', error);
      // Return default configuration on any error
      return { ...defaultConfig };
    }
  }

  /**
   * Clear all stored configuration data
   * @returns Promise that resolves when clear is complete
   */
  static async clearConfig(): Promise<void> {
    try {
      await Promise.all([
        AsyncStorage.removeItem(STORAGE_KEYS.APP_CONFIG),
        AsyncStorage.removeItem(STORAGE_KEYS.CONFIG_VERSION),
      ]);
      console.log('Configuration cleared successfully');
    } catch (error) {
      console.error('Failed to clear configuration:', error);
      throw new Error(`Storage clear failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Check if configuration data exists in storage
   * @returns Promise that resolves to boolean indicating if config exists
   */
  static async hasConfig(): Promise<boolean> {
    try {
      const configString = await AsyncStorage.getItem(STORAGE_KEYS.APP_CONFIG);
      return configString !== null;
    } catch (error) {
      console.error('Failed to check configuration existence:', error);
      return false;
    }
  }

  /**
   * Get storage usage information
   * @returns Promise that resolves to storage info object
   */
  static async getStorageInfo(): Promise<{ hasConfig: boolean; configSize: number; lastUpdated: Date | null }> {
    try {
      const configString = await AsyncStorage.getItem(STORAGE_KEYS.APP_CONFIG);
      
      if (!configString) {
        return {
          hasConfig: false,
          configSize: 0,
          lastUpdated: null,
        };
      }

      const config = JSON.parse(configString) as AppConfig;
      
      return {
        hasConfig: true,
        configSize: configString.length,
        lastUpdated: config.lastUpdated ? new Date(config.lastUpdated) : null,
      };
    } catch (error) {
      console.error('Failed to get storage info:', error);
      return {
        hasConfig: false,
        configSize: 0,
        lastUpdated: null,
      };
    }
  }

  /**
   * Validate configuration object against schema
   * @param config - Configuration to validate
   * @returns Validation result with errors if any
   */
  private static validateConfig(config: any): ConfigValidationResult {
    const errors: string[] = [];

    // Check if config is an object
    if (!config || typeof config !== 'object') {
      return { isValid: false, errors: ['Configuration must be an object'] };
    }

    // Validate URL
    if (typeof config.url !== 'string') {
      errors.push('URL must be a string');
    } else if (config.url.trim().length === 0) {
      errors.push('URL cannot be empty');
    } else {
      const urlValidation = ValidationService.validateURL(config.url.trim());
      if (!urlValidation.isValid) {
        errors.push(urlValidation.error || 'URL must be a valid HTTP/HTTPS URL');
      }
    }

    // Validate view count (extended to support 1-20)
    if (typeof config.viewCount !== 'number') {
      errors.push('View count must be a number');
    } else if (!Number.isInteger(config.viewCount)) {
      errors.push('View count must be an integer');
    } else if (config.viewCount < 1 || config.viewCount > 20) {
      errors.push('View count must be between 1 and 20');
    }

    // Validate proxy configurations
    if (!Array.isArray(config.proxyConfigs)) {
      errors.push('Proxy configurations must be an array');
    } else if (config.proxyConfigs.length !== 20) {
      errors.push('Proxy configurations array must have exactly 20 elements');
    } else {
      config.proxyConfigs.forEach((proxy: any, index: number) => {
        if (!proxy || typeof proxy !== 'object') {
          errors.push(`Proxy configuration at index ${index} must be an object`);
        } else {
          if (!['preset', 'custom'].includes(proxy.type)) {
            errors.push(`Proxy configuration at index ${index} must have type 'preset' or 'custom'`);
          }
          if (typeof proxy.value !== 'string') {
            errors.push(`Proxy configuration at index ${index} must have a string value`);
          }
          if (proxy.type === 'preset') {
            if (typeof proxy.presetId !== 'string') {
              errors.push(`Proxy configuration at index ${index} with preset type must have a presetId`);
            }
            // Note: We can't validate preset existence here as it would require async operation
            // This validation is done separately in validateProxyConfig method
          } else if (proxy.type === 'custom' && proxy.value.trim()) {
            // Basic validation for custom proxy format
            const proxyValidation = ValidationService.validateProxy(proxy.value);
            if (!proxyValidation.isValid) {
              errors.push(`Proxy configuration at index ${index}: ${proxyValidation.error}`);
            }
          }
        }
      });
    }

    // Validate theme
    if (typeof config.theme !== 'string') {
      errors.push('Theme must be a string');
    } else if (!['dark', 'light'].includes(config.theme)) {
      errors.push('Theme must be either "dark" or "light"');
    }

    // Validate auto-reload configuration
    if (!config.autoReload || typeof config.autoReload !== 'object') {
      errors.push('Auto-reload configuration must be an object');
    } else {
      if (typeof config.autoReload.enabled !== 'boolean') {
        errors.push('Auto-reload enabled must be a boolean');
      }
      if (typeof config.autoReload.interval !== 'number' || config.autoReload.interval < 1 || config.autoReload.interval > 10) {
        errors.push('Auto-reload interval must be a number between 1 and 10');
      }
      if (typeof config.autoReload.remainingTime !== 'number' || config.autoReload.remainingTime < 0) {
        errors.push('Auto-reload remaining time must be a non-negative number');
      }
    }

    // Validate display mode
    if (typeof config.displayMode !== 'string') {
      errors.push('Display mode must be a string');
    } else if (!['mobile', 'desktop'].includes(config.displayMode)) {
      errors.push('Display mode must be either "mobile" or "desktop"');
    }

    // Validate performance settings
    if (!config.performanceSettings || typeof config.performanceSettings !== 'object') {
      errors.push('Performance settings must be an object');
    } else {
      if (typeof config.performanceSettings.maxActiveViews !== 'number' || config.performanceSettings.maxActiveViews < 1 || config.performanceSettings.maxActiveViews > 20) {
        errors.push('Max active views must be a number between 1 and 20');
      }
      if (typeof config.performanceSettings.memoryThreshold !== 'number' || config.performanceSettings.memoryThreshold < 100) {
        errors.push('Memory threshold must be a number greater than 100 MB');
      }
      if (typeof config.performanceSettings.enableLazyLoading !== 'boolean') {
        errors.push('Enable lazy loading must be a boolean');
      }
      if (typeof config.performanceSettings.enableWebViewPooling !== 'boolean') {
        errors.push('Enable WebView pooling must be a boolean');
      }
    }

    // Validate privacy settings
    if (!config.privacySettings || typeof config.privacySettings !== 'object') {
      errors.push('Privacy settings must be an object');
    } else {
      if (typeof config.privacySettings.historyRetentionDays !== 'number' || (config.privacySettings.historyRetentionDays !== -1 && config.privacySettings.historyRetentionDays < 1)) {
        errors.push('History retention days must be a positive number or -1 for unlimited');
      }
      if (typeof config.privacySettings.enableAnalytics !== 'boolean') {
        errors.push('Enable analytics must be a boolean');
      }
    }

    // Validate debug settings
    if (!config.debugSettings || typeof config.debugSettings !== 'object') {
      errors.push('Debug settings must be an object');
    } else {
      if (typeof config.debugSettings.debugMode !== 'boolean') {
        errors.push('Debug mode must be a boolean');
      }
      if (typeof config.debugSettings.showPerformanceOverlay !== 'boolean') {
        errors.push('Show performance overlay must be a boolean');
      }
      if (typeof config.debugSettings.enableVerboseLogging !== 'boolean') {
        errors.push('Enable verbose logging must be a boolean');
      }
    }

    // Validate lastUpdated (optional)
    if (config.lastUpdated !== null && config.lastUpdated !== undefined) {
      const date = new Date(config.lastUpdated);
      if (isNaN(date.getTime())) {
        errors.push('Last updated must be a valid date');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Migrate configuration from older versions
   * @param config - Configuration to migrate
   * @param version - Current version of the configuration
   * @returns Promise that resolves to migrated configuration
   */
  private static async migrateConfig(config: AppConfig, version: number): Promise<AppConfig> {
    let migratedConfig = { ...config };

    // Migration logic for different versions
    if (version < 1) {
      console.log('Migrating configuration from version', version, 'to version 1');
      
      // Migrate old string-based proxy configs to new ProxyConfig objects
      let migratedProxyConfigs = defaultConfig.proxyConfigs;
      if (Array.isArray(config.proxyConfigs)) {
        migratedProxyConfigs = config.proxyConfigs.map((proxy: any) => {
          if (typeof proxy === 'string') {
            // Convert old string format to new ProxyConfig format
            return {
              type: 'custom' as const,
              value: proxy,
            };
          } else if (proxy && typeof proxy === 'object' && proxy.type && proxy.value) {
            // Already in new format
            return proxy;
          } else {
            // Invalid format, use default
            return { ...defaultProxyConfig };
          }
        });
        
        // Ensure we have exactly 20 proxy configs
        while (migratedProxyConfigs.length < 20) {
          migratedProxyConfigs.push({ ...defaultProxyConfig });
        }
        migratedProxyConfigs = migratedProxyConfigs.slice(0, 20);
      }

      // Ensure all required fields exist with defaults
      migratedConfig = {
        url: config.url || defaultConfig.url,
        viewCount: typeof config.viewCount === 'number' ? Math.max(1, Math.min(20, config.viewCount)) : defaultConfig.viewCount,
        proxyConfigs: migratedProxyConfigs,
        theme: config.theme || defaultConfig.theme,
        autoReload: config.autoReload || { ...defaultAutoReloadConfig },
        displayMode: config.displayMode || defaultConfig.displayMode,
        performanceSettings: config.performanceSettings || { ...defaultPerformanceSettings },
        privacySettings: config.privacySettings || { ...defaultPrivacySettings },
        debugSettings: config.debugSettings || { ...defaultDebugSettings },
        lastUpdated: config.lastUpdated || null,
      };
    }

    if (version < 2) {
      console.log('Migrating configuration from version', version, 'to version 2');
      
      // Migrate proxy configurations to support presets
      if (Array.isArray(migratedConfig.proxyConfigs)) {
        migratedConfig.proxyConfigs = migratedConfig.proxyConfigs.map((proxy: any) => {
          if (typeof proxy === 'string') {
            // Convert old string format to new ProxyConfig format
            return {
              type: 'custom' as const,
              value: proxy,
            };
          } else if (proxy && typeof proxy === 'object') {
            // Ensure proxy has all required fields
            return {
              type: proxy.type || 'custom',
              value: proxy.value || '',
              ...(proxy.presetId && { presetId: proxy.presetId }),
            };
          } else {
            return { ...defaultProxyConfig };
          }
        });
      }

      // Ensure auto-reload configuration has all required fields
      if (!migratedConfig.autoReload || typeof migratedConfig.autoReload !== 'object') {
        migratedConfig.autoReload = { ...defaultAutoReloadConfig };
      } else {
        migratedConfig.autoReload = {
          enabled: typeof migratedConfig.autoReload.enabled === 'boolean' ? migratedConfig.autoReload.enabled : defaultAutoReloadConfig.enabled,
          interval: typeof migratedConfig.autoReload.interval === 'number' && migratedConfig.autoReload.interval >= 1 && migratedConfig.autoReload.interval <= 10 
            ? migratedConfig.autoReload.interval 
            : defaultAutoReloadConfig.interval,
          remainingTime: typeof migratedConfig.autoReload.remainingTime === 'number' && migratedConfig.autoReload.remainingTime >= 0
            ? migratedConfig.autoReload.remainingTime
            : migratedConfig.autoReload.interval ? migratedConfig.autoReload.interval * 60 : defaultAutoReloadConfig.remainingTime,
        };
      }

      // Ensure performance settings have all required fields
      if (!migratedConfig.performanceSettings || typeof migratedConfig.performanceSettings !== 'object') {
        migratedConfig.performanceSettings = { ...defaultPerformanceSettings };
      } else {
        migratedConfig.performanceSettings = {
          maxActiveViews: typeof migratedConfig.performanceSettings.maxActiveViews === 'number' && migratedConfig.performanceSettings.maxActiveViews >= 1 && migratedConfig.performanceSettings.maxActiveViews <= 20
            ? migratedConfig.performanceSettings.maxActiveViews
            : defaultPerformanceSettings.maxActiveViews,
          memoryThreshold: typeof migratedConfig.performanceSettings.memoryThreshold === 'number' && migratedConfig.performanceSettings.memoryThreshold >= 100
            ? migratedConfig.performanceSettings.memoryThreshold
            : defaultPerformanceSettings.memoryThreshold,
          enableLazyLoading: typeof migratedConfig.performanceSettings.enableLazyLoading === 'boolean'
            ? migratedConfig.performanceSettings.enableLazyLoading
            : defaultPerformanceSettings.enableLazyLoading,
          enableWebViewPooling: typeof migratedConfig.performanceSettings.enableWebViewPooling === 'boolean'
            ? migratedConfig.performanceSettings.enableWebViewPooling
            : defaultPerformanceSettings.enableWebViewPooling,
        };
      }

      // Ensure display mode is valid
      if (!migratedConfig.displayMode || !['mobile', 'desktop'].includes(migratedConfig.displayMode)) {
        migratedConfig.displayMode = 'mobile';
      }

      // Ensure privacy settings have all required fields
      if (!migratedConfig.privacySettings || typeof migratedConfig.privacySettings !== 'object') {
        migratedConfig.privacySettings = { ...defaultPrivacySettings };
      } else {
        migratedConfig.privacySettings = {
          historyRetentionDays: typeof migratedConfig.privacySettings.historyRetentionDays === 'number' && 
            (migratedConfig.privacySettings.historyRetentionDays === -1 || migratedConfig.privacySettings.historyRetentionDays >= 1)
            ? migratedConfig.privacySettings.historyRetentionDays
            : defaultPrivacySettings.historyRetentionDays,
          enableAnalytics: typeof migratedConfig.privacySettings.enableAnalytics === 'boolean'
            ? migratedConfig.privacySettings.enableAnalytics
            : defaultPrivacySettings.enableAnalytics,
        };
      }

      // Ensure debug settings have all required fields
      if (!migratedConfig.debugSettings || typeof migratedConfig.debugSettings !== 'object') {
        migratedConfig.debugSettings = { ...defaultDebugSettings };
      } else {
        migratedConfig.debugSettings = {
          debugMode: typeof migratedConfig.debugSettings.debugMode === 'boolean'
            ? migratedConfig.debugSettings.debugMode
            : defaultDebugSettings.debugMode,
          showPerformanceOverlay: typeof migratedConfig.debugSettings.showPerformanceOverlay === 'boolean'
            ? migratedConfig.debugSettings.showPerformanceOverlay
            : defaultDebugSettings.showPerformanceOverlay,
          enableVerboseLogging: typeof migratedConfig.debugSettings.enableVerboseLogging === 'boolean'
            ? migratedConfig.debugSettings.enableVerboseLogging
            : defaultDebugSettings.enableVerboseLogging,
        };
      }

      // Initialize proxy presets if this is the first time
      try {
        const hasPresets = await AsyncStorage.getItem(STORAGE_KEYS.PROXY_PRESETS);
        if (!hasPresets) {
          await this.saveProxyPresets([]);
          console.log('Initialized proxy presets storage');
        }
      } catch (error) {
        console.warn('Failed to initialize proxy presets:', error);
      }
    }

    // Save migrated configuration
    try {
      await this.saveConfig(migratedConfig);
      console.log('Configuration migration completed successfully');
    } catch (error) {
      console.warn('Failed to save migrated configuration:', error);
    }

    return migratedConfig;
  }



  /**
   * Save proxy presets configuration
   * @param customPresets - Array of custom proxy presets to save
   * @returns Promise that resolves when save is complete
   */
  static async saveProxyPresets(customPresets: StoredProxyPresets['customPresets'] = []): Promise<void> {
    try {
      const proxyPresetsData: StoredProxyPresets = {
        presets: PROXY_PRESETS,
        customPresets,
        lastUpdated: new Date(),
      };

      await AsyncStorage.setItem(STORAGE_KEYS.PROXY_PRESETS, JSON.stringify(proxyPresetsData));
      console.log('Proxy presets saved successfully');
    } catch (error) {
      console.error('Failed to save proxy presets:', error);
      throw new Error(`Proxy presets save failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Load proxy presets configuration
   * @returns Promise that resolves to proxy presets data
   */
  static async loadProxyPresets(): Promise<StoredProxyPresets> {
    try {
      const presetsString = await AsyncStorage.getItem(STORAGE_KEYS.PROXY_PRESETS);
      
      if (!presetsString) {
        // Return default presets if none stored
        const defaultPresets: StoredProxyPresets = {
          presets: PROXY_PRESETS,
          customPresets: [],
          lastUpdated: new Date(),
        };
        
        // Save default presets for future use
        await this.saveProxyPresets([]);
        return defaultPresets;
      }

      const storedPresets = JSON.parse(presetsString) as StoredProxyPresets;
      
      // Merge with current presets in case new ones were added
      const mergedPresets: StoredProxyPresets = {
        presets: PROXY_PRESETS,
        customPresets: storedPresets.customPresets || [],
        lastUpdated: storedPresets.lastUpdated ? new Date(storedPresets.lastUpdated) : new Date(),
      };

      return mergedPresets;
    } catch (error) {
      console.error('Failed to load proxy presets:', error);
      // Return default presets on error
      return {
        presets: PROXY_PRESETS,
        customPresets: [],
        lastUpdated: new Date(),
      };
    }
  }

  /**
   * Add a custom proxy preset
   * @param preset - Custom proxy preset to add
   * @returns Promise that resolves when preset is added
   */
  static async addCustomProxyPreset(preset: Omit<StoredProxyPresets['customPresets'][0], 'isCustom'>): Promise<void> {
    try {
      const currentPresets = await this.loadProxyPresets();
      
      // Check if preset with same ID already exists
      const existingIndex = currentPresets.customPresets.findIndex(p => p.id === preset.id);
      
      if (existingIndex >= 0) {
        // Update existing preset
        currentPresets.customPresets[existingIndex] = { ...preset, isCustom: true };
      } else {
        // Add new preset
        currentPresets.customPresets.push({ ...preset, isCustom: true });
      }

      await this.saveProxyPresets(currentPresets.customPresets);
      console.log('Custom proxy preset added successfully');
    } catch (error) {
      console.error('Failed to add custom proxy preset:', error);
      throw new Error(`Add custom proxy preset failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Remove a custom proxy preset
   * @param presetId - ID of the preset to remove
   * @returns Promise that resolves when preset is removed
   */
  static async removeCustomProxyPreset(presetId: string): Promise<void> {
    try {
      const currentPresets = await this.loadProxyPresets();
      currentPresets.customPresets = currentPresets.customPresets.filter(p => p.id !== presetId);
      
      await this.saveProxyPresets(currentPresets.customPresets);
      console.log('Custom proxy preset removed successfully');
    } catch (error) {
      console.error('Failed to remove custom proxy preset:', error);
      throw new Error(`Remove custom proxy preset failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get all available proxy presets (built-in + custom)
   * @returns Promise that resolves to all available presets
   */
  static async getAllProxyPresets(): Promise<Array<typeof PROXY_PRESETS[0] | StoredProxyPresets['customPresets'][0]>> {
    try {
      const presetsData = await this.loadProxyPresets();
      return [...presetsData.presets, ...presetsData.customPresets];
    } catch (error) {
      console.error('Failed to get all proxy presets:', error);
      return PROXY_PRESETS;
    }
  }

  /**
   * Save individual setting categories for better performance
   * @param key - Storage key for the setting
   * @param data - Data to save
   * @returns Promise that resolves when save is complete
   */
  static async saveSetting<T>(key: keyof typeof STORAGE_KEYS, data: T): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS[key], JSON.stringify({
        data,
        lastUpdated: new Date(),
      }));
      console.log(`Setting ${key} saved successfully`);
    } catch (error) {
      console.error(`Failed to save setting ${key}:`, error);
      throw new Error(`Setting save failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Load individual setting categories
   * @param key - Storage key for the setting
   * @param defaultValue - Default value if setting doesn't exist
   * @returns Promise that resolves to the setting value
   */
  static async loadSetting<T>(key: keyof typeof STORAGE_KEYS, defaultValue: T): Promise<T> {
    try {
      const settingString = await AsyncStorage.getItem(STORAGE_KEYS[key]);
      
      if (!settingString) {
        return defaultValue;
      }

      const settingData = JSON.parse(settingString);
      return settingData.data || defaultValue;
    } catch (error) {
      console.error(`Failed to load setting ${key}:`, error);
      return defaultValue;
    }
  }

  /**
   * Save auto-reload settings separately for better performance
   * @param autoReloadConfig - Auto-reload configuration to save
   * @returns Promise that resolves when save is complete
   */
  static async saveAutoReloadSettings(autoReloadConfig: AutoReloadConfig): Promise<void> {
    return this.saveSetting('AUTO_RELOAD_SETTINGS', autoReloadConfig);
  }

  /**
   * Load auto-reload settings
   * @returns Promise that resolves to auto-reload configuration
   */
  static async loadAutoReloadSettings(): Promise<AutoReloadConfig> {
    return this.loadSetting('AUTO_RELOAD_SETTINGS', defaultAutoReloadConfig);
  }

  /**
   * Save display mode setting
   * @param displayMode - Display mode to save
   * @returns Promise that resolves when save is complete
   */
  static async saveDisplayMode(displayMode: 'mobile' | 'desktop'): Promise<void> {
    return this.saveSetting('DISPLAY_MODE', displayMode);
  }

  /**
   * Load display mode setting
   * @returns Promise that resolves to display mode
   */
  static async loadDisplayMode(): Promise<'mobile' | 'desktop'> {
    return this.loadSetting('DISPLAY_MODE', 'mobile');
  }

  /**
   * Save performance settings separately
   * @param performanceSettings - Performance settings to save
   * @returns Promise that resolves when save is complete
   */
  static async savePerformanceSettings(performanceSettings: PerformanceSettings): Promise<void> {
    return this.saveSetting('PERFORMANCE_SETTINGS', performanceSettings);
  }

  /**
   * Load performance settings
   * @returns Promise that resolves to performance settings
   */
  static async loadPerformanceSettings(): Promise<PerformanceSettings> {
    return this.loadSetting('PERFORMANCE_SETTINGS', defaultPerformanceSettings);
  }

  /**
   * Validate proxy configuration with preset support
   * @param proxyConfig - Proxy configuration to validate
   * @returns Validation result
   */
  static async validateProxyConfig(proxyConfig: ProxyConfig): Promise<{ isValid: boolean; error?: string }> {
    if (!proxyConfig || typeof proxyConfig !== 'object') {
      return { isValid: false, error: 'Proxy configuration must be an object' };
    }

    if (!['preset', 'custom'].includes(proxyConfig.type)) {
      return { isValid: false, error: 'Proxy type must be either "preset" or "custom"' };
    }

    if (typeof proxyConfig.value !== 'string') {
      return { isValid: false, error: 'Proxy value must be a string' };
    }

    if (proxyConfig.type === 'preset') {
      if (!proxyConfig.presetId) {
        return { isValid: false, error: 'Preset proxy must have a presetId' };
      }

      // Validate that the preset exists
      const allPresets = await this.getAllProxyPresets();
      const presetExists = allPresets.some(preset => preset.id === proxyConfig.presetId);
      
      if (!presetExists) {
        return { isValid: false, error: `Preset with ID "${proxyConfig.presetId}" does not exist` };
      }
    } else if (proxyConfig.type === 'custom' && proxyConfig.value.trim()) {
      // Validate custom proxy format
      const proxyValidation = ValidationService.validateProxy(proxyConfig.value);
      if (!proxyValidation.isValid) {
        return { isValid: false, error: proxyValidation.error };
      }
    }

    return { isValid: true };
  }

  /**
   * Handle storage errors with graceful fallbacks
   * @param error - Error that occurred
   * @param operation - Operation that failed
   * @returns Default configuration or throws if critical
   */
  static handleStorageError(error: any, operation: string): AppConfig {
    console.error(`Storage operation '${operation}' failed:`, error);
    
    // For read operations, return default config
    if (operation === 'load') {
      console.log('Falling back to default configuration');
      return { ...defaultConfig };
    }
    
    // For write operations, throw the error
    throw new Error(`Storage ${operation} failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}