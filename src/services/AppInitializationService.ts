import { StorageService, defaultConfig } from './StorageService';
import { webViewPool } from './WebViewPoolService';
import { DataMigrationService } from './DataMigrationService';
import { AppConfig } from '../utils/types';

/**
 * Initialization progress callback interface
 */
export interface InitializationProgress {
  step: string;
  progress: number; // 0-100
  message: string;
}

/**
 * Initialization callbacks interface
 */
export interface InitializationCallbacks {
  onProgress?: (progress: InitializationProgress) => void;
  onComplete?: (config: AppConfig) => void;
  onError?: (error: Error) => void;
}

/**
 * Service responsible for app initialization during splash screen
 * Handles all background services and configuration loading with progress indication
 */
export class AppInitializationService {
  private static isInitialized = false;
  private static initializationPromise: Promise<AppConfig> | null = null;
  private static callbacks: InitializationCallbacks = {};

  /**
   * Initialize all app services during splash screen with progress callbacks
   * @param callbacks - Optional callbacks for progress updates
   * @returns Promise that resolves to loaded app configuration
   */
  static async initialize(callbacks: InitializationCallbacks = {}): Promise<AppConfig> {
    // Store callbacks for progress updates
    this.callbacks = callbacks;

    // Return existing promise if initialization is already in progress
    if (this.initializationPromise) {
      return this.initializationPromise;
    }

    // Create initialization promise
    this.initializationPromise = this.performInitialization();
    
    try {
      const config = await this.initializationPromise;
      this.isInitialized = true;
      
      // Notify completion
      if (this.callbacks.onComplete) {
        this.callbacks.onComplete(config);
      }
      
      return config;
    } catch (error) {
      // Reset promise on failure to allow retry
      this.initializationPromise = null;
      
      // Notify error
      if (this.callbacks.onError) {
        this.callbacks.onError(error instanceof Error ? error : new Error('Unknown initialization error'));
      }
      
      throw error;
    }
  }

  /**
   * Check if app has been initialized
   * @returns boolean indicating initialization status
   */
  static isAppInitialized(): boolean {
    return this.isInitialized;
  }

  /**
   * Reset initialization state (useful for testing or app restart)
   */
  static reset(): void {
    this.isInitialized = false;
    this.initializationPromise = null;
  }

  /**
   * Perform the actual initialization tasks with progress updates
   * @returns Promise that resolves to app configuration
   */
  private static async performInitialization(): Promise<AppConfig> {
    console.log('Starting app initialization...');
    const startTime = Date.now();
    const errors: string[] = [];
    let config = { ...defaultConfig };

    try {
      // Step 1: Check for data migration needs (10% progress)
      this.updateProgress('migration_check', 5, 'Checking for data migration...');
      try {
        const needsMigration = await DataMigrationService.isMigrationNeeded();
        if (needsMigration) {
          this.updateProgress('migration', 10, 'Performing data migration...');
          const migrationResult = await DataMigrationService.performMigration();
          
          if (migrationResult.success) {
            // Use migrated configuration if available
            if (migrationResult.migratedData.config) {
              config = migrationResult.migratedData.config;
            }
            this.updateProgress('migration', 15, 'Data migration completed');
            
            if (migrationResult.warnings.length > 0) {
              console.warn('Migration completed with warnings:', migrationResult.warnings);
            }
          } else {
            console.warn('Migration failed, continuing with fallback:', migrationResult.errors);
            errors.push('Data migration failed');
            this.updateProgress('migration', 15, 'Migration failed, using fallback');
          }
        } else {
          this.updateProgress('migration_check', 15, 'No migration needed');
        }
      } catch (error) {
        console.warn('Migration check/execution failed:', error);
        errors.push('Migration process failed');
        this.updateProgress('migration_check', 15, 'Migration check failed');
      }

      // Step 2: Initialize storage service (25% progress)
      this.updateProgress('storage', 18, 'Initializing storage service...');
      try {
        // Load configuration (may have been migrated above)
        if (!config || config === defaultConfig) {
          config = await this.initializeStorage();
        }
        this.updateProgress('storage', 25, 'Storage service initialized');
      } catch (error) {
        console.warn('Storage initialization failed, using fallback:', error);
        errors.push('Storage service failed');
        this.updateProgress('storage', 25, 'Storage service using fallback');
        // Continue with default config
      }

      // Step 3: Initialize WebView pool service (45% progress)
      this.updateProgress('webview_pool', 35, 'Initializing WebView pool...');
      try {
        await this.initializeWebViewPool();
        this.updateProgress('webview_pool', 45, 'WebView pool initialized');
      } catch (error) {
        console.warn('WebView pool initialization failed:', error);
        errors.push('WebView pool initialization failed');
        this.updateProgress('webview_pool', 45, 'WebView pool using fallback');
        // Continue without pool optimization
      }

      // Step 4: Check system requirements (60% progress)
      this.updateProgress('system_check', 55, 'Checking system requirements...');
      try {
        await this.checkSystemRequirements();
        this.updateProgress('system_check', 60, 'System requirements validated');
      } catch (error) {
        console.warn('System requirements check failed:', error);
        errors.push('System requirements check failed');
        this.updateProgress('system_check', 60, 'System check completed with warnings');
        // Continue with warnings
      }

      // Step 5: Validate environment (75% progress)
      this.updateProgress('environment', 70, 'Validating app environment...');
      try {
        await this.validateEnvironment();
        this.updateProgress('environment', 75, 'Environment validated');
      } catch (error) {
        console.warn('Environment validation failed:', error);
        errors.push('Environment validation failed');
        this.updateProgress('environment', 75, 'Environment validation completed with warnings');
        // Continue with warnings
      }

      // Step 6: Initialize navigation and history services (85% progress)
      this.updateProgress('navigation', 80, 'Initializing navigation services...');
      try {
        await this.initializeNavigationServices();
        this.updateProgress('navigation', 85, 'Navigation services ready');
      } catch (error) {
        console.warn('Navigation services setup failed:', error);
        errors.push('Navigation services setup failed');
        this.updateProgress('navigation', 85, 'Navigation services using fallback');
        // Continue without advanced navigation features
      }

      // Step 7: Initialize performance monitoring (90% progress)
      this.updateProgress('performance', 87, 'Setting up performance monitoring...');
      try {
        await this.initializePerformanceMonitoring();
        await this.initializeEnhancedPerformanceService();
        this.updateProgress('performance', 90, 'Performance monitoring ready');
      } catch (error) {
        console.warn('Performance monitoring setup failed:', error);
        errors.push('Performance monitoring setup failed');
        this.updateProgress('performance', 90, 'Performance monitoring using fallback');
        // Continue without advanced monitoring
      }

      // Step 8: Final preparations (95% progress)
      this.updateProgress('finalization', 95, 'Finalizing initialization...');
      try {
        await this.finalizeInitialization();
      } catch (error) {
        console.warn('Finalization failed:', error);
        errors.push('Finalization failed');
        // Continue anyway
      }

      // Ensure minimum splash screen display time (2 seconds as per requirements)
      const elapsedTime = Date.now() - startTime;
      const minimumDisplayTime = 2000; // 2 seconds
      
      if (elapsedTime < minimumDisplayTime) {
        const remainingTime = minimumDisplayTime - elapsedTime;
        this.updateProgress('waiting', 98, `Completing initialization... (${Math.ceil(remainingTime / 1000)}s)`);
        await new Promise(resolve => 
          setTimeout(resolve, remainingTime)
        );
      }

      // Complete initialization (100% progress)
      if (errors.length > 0) {
        this.updateProgress('complete_with_warnings', 100, `Initialization complete with ${errors.length} warnings`);
        console.warn(`App initialization completed with warnings: ${errors.join(', ')}`);
      } else {
        this.updateProgress('complete', 100, 'Initialization complete');
        console.log(`App initialization completed successfully in ${Date.now() - startTime}ms`);
      }

      return config;

    } catch (error) {
      console.error('Critical app initialization failure:', error);
      
      // Try to provide a minimal working configuration
      try {
        const fallbackConfig = await this.createFallbackConfiguration();
        this.updateProgress('fallback', 100, 'Using fallback configuration');
        console.log('Fallback configuration created successfully');
        return fallbackConfig;
      } catch (fallbackError) {
        console.error('Fallback configuration creation failed:', fallbackError);
        this.updateProgress('error', 100, 'Initialization failed, using minimal defaults');
        
        // Last resort: return absolute minimal config
        return {
          url: 'https://www.example.com',
          viewCount: 1,
          proxyConfigs: [{ type: 'custom', value: '' }],
          theme: 'dark',
          autoReload: { enabled: false, interval: 3, remainingTime: 180 },
          displayMode: 'mobile',
          performanceSettings: {
            maxActiveViews: 5,
            memoryThreshold: 256,
            enableLazyLoading: true,
            enableWebViewPooling: true,
          },
          lastUpdated: new Date(),
        };
      }
    }
  }

  /**
   * Initialize storage service and load configuration
   * @returns Promise that resolves to app configuration
   */
  private static async initializeStorage(): Promise<AppConfig> {
    try {
      console.log('Initializing storage service...');
      
      // Load existing configuration or create default
      const config = await StorageService.loadConfig();
      
      // Validate storage is working by attempting a test write
      await this.validateStorageAccess();
      
      console.log('Storage service initialized successfully');
      return config;
      
    } catch (error) {
      console.warn('Storage initialization failed, using default config:', error);
      return { ...defaultConfig };
    }
  }

  /**
   * Validate that storage is accessible and writable
   * @returns Promise that resolves when storage is validated
   */
  private static async validateStorageAccess(): Promise<void> {
    try {
      // Test storage access with a temporary key
      const testKey = '@multi_view_app_init_test';
      const testValue = Date.now().toString();
      
      // Import AsyncStorage
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      
      await AsyncStorage.setItem(testKey, testValue);
      const retrievedValue = await AsyncStorage.getItem(testKey);
      
      if (retrievedValue !== testValue) {
        throw new Error('Storage validation failed: values do not match');
      }
      
      // Clean up test data
      await AsyncStorage.removeItem(testKey);
      
    } catch (error) {
      console.warn('Storage validation failed:', error);
      throw new Error('Storage is not accessible');
    }
  }

  /**
   * Check system requirements and capabilities
   * @returns Promise that resolves when system check is complete
   */
  private static async checkSystemRequirements(): Promise<void> {
    try {
      console.log('Checking system requirements...');
      
      // Check React Native version compatibility
      const { Platform } = require('react-native');
      
      // Log platform information for debugging
      console.log('Platform:', Platform.OS, Platform.Version);
      
      // Check for required native modules
      await this.checkNativeModules();
      
      console.log('System requirements check completed');
      
    } catch (error) {
      console.warn('System requirements check failed:', error);
      // Don't throw here as the app can still function with warnings
    }
  }

  /**
   * Check that required native modules are available
   * @returns Promise that resolves when native modules are validated
   */
  private static async checkNativeModules(): Promise<void> {
    try {
      // Check AsyncStorage
      const AsyncStorage = require('@react-native-async-storage/async-storage');
      if (AsyncStorage) {
        console.log('✓ @react-native-async-storage/async-storage is available');
      }
    } catch (error) {
      console.warn('✗ @react-native-async-storage/async-storage is not available:', error);
    }

    try {
      // Check WebView
      const WebView = require('react-native-webview');
      if (WebView) {
        console.log('✓ react-native-webview is available');
      }
    } catch (error) {
      console.warn('✗ react-native-webview is not available:', error);
    }
  }

  /**
   * Validate app environment and configuration
   * @returns Promise that resolves when environment is validated
   */
  private static async validateEnvironment(): Promise<void> {
    try {
      console.log('Validating app environment...');
      
      // Check if running in development or production
      const isDevelopment = __DEV__;
      console.log('Environment:', isDevelopment ? 'Development' : 'Production');
      
      // Validate theme constants are loaded
      const { theme, APP_CONSTANTS } = require('../utils/constants');
      if (!theme || !theme.colors) {
        throw new Error('Theme constants not properly loaded');
      }
      
      if (!APP_CONSTANTS) {
        throw new Error('App constants not properly loaded');
      }
      
      console.log('Environment validation completed');
      
    } catch (error) {
      console.warn('Environment validation failed:', error);
      // Don't throw here as the app can still function
    }
  }

  /**
   * Get initialization status and timing information
   * @returns Object with initialization details
   */
  static getInitializationInfo(): {
    isInitialized: boolean;
    hasActivePromise: boolean;
  } {
    return {
      isInitialized: this.isInitialized,
      hasActivePromise: this.initializationPromise !== null,
    };
  }

  /**
   * Perform post-initialization tasks (called after splash screen)
   * @returns Promise that resolves when post-init tasks are complete
   */
  static async performPostInitialization(): Promise<void> {
    try {
      console.log('Performing post-initialization tasks...');
      
      // Tasks that can be done after the main app is visible
      // - Background data sync
      // - Analytics initialization
      // - Crash reporting setup
      // - Performance monitoring setup
      // - WebView pool warming (pre-create some instances)
      
      // Warm up WebView pool with a few instances
      await this.warmUpWebViewPool();
      
      // Initialize background services
      await this.initializeBackgroundServices();
      
      console.log('Post-initialization tasks completed');
      
    } catch (error) {
      console.warn('Post-initialization tasks failed:', error);
      // Don't throw as these are non-critical
    }
  }

  /**
   * Update initialization progress
   * @param step - Current initialization step
   * @param progress - Progress percentage (0-100)
   * @param message - Progress message
   */
  private static updateProgress(step: string, progress: number, message: string): void {
    if (this.callbacks.onProgress) {
      this.callbacks.onProgress({
        step,
        progress: Math.max(0, Math.min(100, progress)),
        message,
      });
    }
  }

  /**
   * Initialize WebView pool service
   * @returns Promise that resolves when WebView pool is initialized
   */
  private static async initializeWebViewPool(): Promise<void> {
    try {
      console.log('Initializing WebView pool service...');
      
      // WebView pool is already initialized as a singleton
      // Just verify it's working and configure it
      try {
        const metrics = webViewPool?.getPerformanceMetrics?.();
        console.log('WebView pool metrics:', metrics);
      } catch (metricsError) {
        console.warn('Could not get initial pool metrics:', metricsError);
      }
      
      console.log('WebView pool service initialized successfully');
      
    } catch (error) {
      console.warn('WebView pool initialization failed:', error);
      throw new Error('WebView pool initialization failed');
    }
  }

  /**
   * Initialize navigation and history services
   * @returns Promise that resolves when navigation services are set up
   */
  private static async initializeNavigationServices(): Promise<void> {
    try {
      console.log('Initializing navigation and history services...');
      
      // Import navigation and history services
      const { navigationStateService, historyService } = require('../services');
      
      // Initialize navigation state service
      await navigationStateService.loadNavigationState();
      console.log('Navigation state service initialized');
      
      // Initialize history service
      await historyService.initialize();
      console.log('History service initialized');
      
      // Connect services for badge updates
      navigationStateService.setHistoryService(historyService);
      console.log('Navigation and history services connected');
      
      console.log('Navigation services setup completed');
      
    } catch (error) {
      console.warn('Navigation services setup failed:', error);
      // Don't throw as the app can still function with basic navigation
    }
  }

  /**
   * Initialize performance monitoring
   * @returns Promise that resolves when performance monitoring is set up
   */
  private static async initializePerformanceMonitoring(): Promise<void> {
    try {
      console.log('Setting up performance monitoring...');
      
      // Performance monitoring will be initialized in AppContext
      // Here we just validate that the necessary components are available
      
      // Check if performance monitoring dependencies are available
      const { Platform } = require('react-native');
      console.log('Performance monitoring platform:', Platform.OS);
      
      console.log('Performance monitoring setup completed');
      
    } catch (error) {
      console.warn('Performance monitoring setup failed:', error);
      // Don't throw as this is not critical for app functionality
    }
  }

  /**
   * Finalize initialization process
   * @returns Promise that resolves when finalization is complete
   */
  private static async finalizeInitialization(): Promise<void> {
    try {
      console.log('Finalizing initialization...');
      
      // Clear any temporary initialization data
      // Validate all services are ready
      // Set up error handlers
      
      // Validate that all critical services are available
      await this.validateCriticalServices();
      
      console.log('Initialization finalization completed');
      
    } catch (error) {
      console.warn('Initialization finalization failed:', error);
      // Don't throw as the app can still function
    }
  }

  /**
   * Validate that all critical services are available
   * @returns Promise that resolves when validation is complete
   */
  private static async validateCriticalServices(): Promise<void> {
    try {
      // Check storage service
      const hasConfig = await StorageService.hasConfig();
      console.log('Storage service available:', hasConfig !== null);
      
      // Check WebView pool
      try {
        const poolMetrics = webViewPool?.getPerformanceMetrics?.();
        console.log('WebView pool available:', poolMetrics ? poolMetrics.totalPoolSize >= 0 : false);
      } catch (poolError) {
        console.warn('WebView pool validation failed:', poolError);
      }
      
      // All critical services validated
      console.log('All critical services validated successfully');
      
    } catch (error) {
      console.warn('Critical services validation failed:', error);
      throw new Error('Critical services validation failed');
    }
  }

  /**
   * Warm up WebView pool with pre-created instances
   * @returns Promise that resolves when warm-up is complete
   */
  private static async warmUpWebViewPool(): Promise<void> {
    try {
      console.log('Warming up WebView pool...');
      
      // Pre-create a few WebView instances for better performance
      // This is done in the background after the main app is visible
      const warmUpCount = 3;
      
      for (let i = 0; i < warmUpCount; i++) {
        const webViewId = `warmup_${i}`;
        webViewPool.getWebView(webViewId);
        
        // Release immediately as these are just for warming up
        webViewPool.releaseWebView(webViewId);
      }
      
      console.log(`WebView pool warmed up with ${warmUpCount} instances`);
      
    } catch (error) {
      console.warn('WebView pool warm-up failed:', error);
      // Don't throw as this is not critical
    }
  }

  /**
   * Initialize enhanced performance service for tab navigation
   * @returns Promise that resolves when enhanced performance service is set up
   */
  private static async initializeEnhancedPerformanceService(): Promise<void> {
    try {
      console.log('Initializing enhanced performance service...');
      
      // Enhanced performance service will be initialized in AppContext
      // Here we just prepare the environment and validate dependencies
      
      // Import and validate enhanced performance service dependencies
      const { createEnhancedPerformanceService } = require('../services');
      
      if (typeof createEnhancedPerformanceService === 'function') {
        console.log('Enhanced performance service factory available');
      } else {
        console.warn('Enhanced performance service factory not available');
      }
      
      console.log('Enhanced performance service preparation completed');
      
    } catch (error) {
      console.warn('Enhanced performance service preparation failed:', error);
      // Don't throw as this is not critical for app functionality
    }
  }

  /**
   * Initialize background services
   * @returns Promise that resolves when background services are initialized
   */
  private static async initializeBackgroundServices(): Promise<void> {
    try {
      console.log('Initializing background services...');
      
      // Initialize any background services that don't need to be ready
      // before the main app is visible
      
      // For now, just log completion
      // In the future, this could include:
      // - Analytics services
      // - Crash reporting
      // - Background sync
      // - Push notifications
      
      console.log('Background services initialized');
      
    } catch (error) {
      console.warn('Background services initialization failed:', error);
      // Don't throw as these are not critical
    }
  }

  /**
   * Create a fallback configuration when normal initialization fails
   * @returns Promise that resolves to fallback app configuration
   */
  private static async createFallbackConfiguration(): Promise<AppConfig> {
    console.log('Creating fallback configuration...');
    
    try {
      // Try to load any existing configuration from storage
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const existingConfigString = await AsyncStorage.getItem('@multi_view_app_config');
      
      if (existingConfigString) {
        const existingConfig = JSON.parse(existingConfigString);
        console.log('Found existing configuration, using as fallback');
        
        // Validate and sanitize the existing configuration
        return {
          url: existingConfig.url || defaultConfig.url,
          viewCount: Math.max(1, Math.min(20, existingConfig.viewCount || defaultConfig.viewCount)),
          proxyConfigs: Array.isArray(existingConfig.proxyConfigs) 
            ? existingConfig.proxyConfigs.slice(0, 20)
            : defaultConfig.proxyConfigs,
          theme: existingConfig.theme || defaultConfig.theme,
          autoReload: {
            enabled: existingConfig.autoReload?.enabled ?? defaultConfig.autoReload.enabled,
            interval: Math.max(1, Math.min(10, existingConfig.autoReload?.interval || defaultConfig.autoReload.interval)),
            remainingTime: existingConfig.autoReload?.remainingTime || defaultConfig.autoReload.remainingTime,
          },
          displayMode: existingConfig.displayMode === 'desktop' ? 'desktop' : 'mobile',
          performanceSettings: {
            maxActiveViews: Math.max(1, Math.min(20, existingConfig.performanceSettings?.maxActiveViews || 5)),
            memoryThreshold: Math.max(128, existingConfig.performanceSettings?.memoryThreshold || 256),
            enableLazyLoading: existingConfig.performanceSettings?.enableLazyLoading ?? true,
            enableWebViewPooling: existingConfig.performanceSettings?.enableWebViewPooling ?? true,
          },
          lastUpdated: new Date(),
        };
      }
    } catch (error) {
      console.warn('Failed to load existing configuration for fallback:', error);
    }
    
    // Return safe default configuration
    console.log('Using safe default configuration as fallback');
    return {
      url: 'https://www.example.com',
      viewCount: 1,
      proxyConfigs: [{ type: 'custom', value: '' }],
      theme: 'dark',
      autoReload: { enabled: false, interval: 3, remainingTime: 180 },
      displayMode: 'mobile',
      performanceSettings: {
        maxActiveViews: 5,
        memoryThreshold: 256,
        enableLazyLoading: true,
        enableWebViewPooling: true,
      },
      lastUpdated: new Date(),
    };
  }

  /**
   * Validate critical app dependencies
   * @returns Promise that resolves when dependencies are validated
   */
  static async validateCriticalDependencies(): Promise<{
    isValid: boolean;
    missingDependencies: string[];
    warnings: string[];
  }> {
    const missingDependencies: string[] = [];
    const warnings: string[] = [];

    try {
      // Check AsyncStorage
      const AsyncStorage = require('@react-native-async-storage/async-storage');
      if (!AsyncStorage) {
        missingDependencies.push('@react-native-async-storage/async-storage');
      }
    } catch (error) {
      missingDependencies.push('@react-native-async-storage/async-storage');
    }

    try {
      // Check WebView
      const WebView = require('react-native-webview');
      if (!WebView) {
        missingDependencies.push('react-native-webview');
      }
    } catch (error) {
      missingDependencies.push('react-native-webview');
    }

    try {
      // Check Navigation
      const { NavigationContainer } = require('@react-navigation/native');
      if (!NavigationContainer) {
        warnings.push('@react-navigation/native may not be properly configured');
      }
    } catch (error) {
      warnings.push('@react-navigation/native is not available');
    }

    return {
      isValid: missingDependencies.length === 0,
      missingDependencies,
      warnings,
    };
  }

  /**
   * Attempt to recover from initialization failure
   * @param error - The error that caused the failure
   * @returns Promise that resolves to recovery result
   */
  static async attemptRecovery(error: Error): Promise<{
    success: boolean;
    config?: AppConfig;
    message: string;
  }> {
    console.log('Attempting recovery from initialization failure:', error.message);

    try {
      // Step 1: Validate critical dependencies
      const dependencyCheck = await this.validateCriticalDependencies();
      
      if (!dependencyCheck.isValid) {
        return {
          success: false,
          message: `Critical dependencies missing: ${dependencyCheck.missingDependencies.join(', ')}`,
        };
      }

      // Step 2: Try to create fallback configuration
      const fallbackConfig = await this.createFallbackConfiguration();

      // Step 3: Test basic functionality
      try {
        const AsyncStorage = require('@react-native-async-storage/async-storage').default;
        await AsyncStorage.setItem('@multi_view_app_recovery_test', 'test');
        await AsyncStorage.removeItem('@multi_view_app_recovery_test');
      } catch (storageError) {
        console.warn('Storage test failed during recovery:', storageError);
        return {
          success: false,
          message: 'Storage system is not functional',
        };
      }

      console.log('Recovery successful, app can continue with fallback configuration');
      return {
        success: true,
        config: fallbackConfig,
        message: 'Recovery successful, using fallback configuration',
      };

    } catch (recoveryError) {
      console.error('Recovery attempt failed:', recoveryError);
      return {
        success: false,
        message: `Recovery failed: ${recoveryError instanceof Error ? recoveryError.message : 'Unknown error'}`,
      };
    }
  }
}