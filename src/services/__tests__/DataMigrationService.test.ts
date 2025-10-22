import AsyncStorage from '@react-native-async-storage/async-storage';
import { DataMigrationService, CURRENT_MIGRATION_VERSION } from '../DataMigrationService';
import { defaultConfig } from '../StorageService';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  getAllKeys: jest.fn(),
}));

// Mock ValidationService
jest.mock('../ValidationService', () => ({
  ValidationService: {
    validateURL: jest.fn(),
    validateProxy: jest.fn().mockReturnValue({ isValid: true }),
  },
}));

// Mock StorageService
jest.mock('../StorageService', () => ({
  StorageService: {
    loadConfig: jest.fn(),
    saveConfig: jest.fn(),
    clearConfig: jest.fn(),
    validateConfig: jest.fn().mockReturnValue({ isValid: true, errors: [] }),
  },
  defaultConfig: {
    url: 'https://www.google.com',
    viewCount: 2,
    proxyConfigs: Array(20).fill({ type: 'custom', value: '' }),
    theme: 'dark',
    autoReload: { enabled: true, interval: 3, remainingTime: 180 },
    displayMode: 'mobile',
    performanceSettings: {
      maxActiveViews: 10,
      memoryThreshold: 512,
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
    lastUpdated: null,
  },
}));

const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;

// Import the mocked ValidationService
const { ValidationService } = require('../ValidationService');

describe('DataMigrationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('isMigrationNeeded', () => {
    it('should return true when no migration version is stored', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);
      
      const result = await DataMigrationService.isMigrationNeeded();
      
      expect(result).toBe(true);
      expect(mockAsyncStorage.getItem).toHaveBeenCalledWith('@multi_view_app_migration_version');
    });

    it('should return true when stored version is less than current', async () => {
      mockAsyncStorage.getItem.mockResolvedValue('1');
      
      const result = await DataMigrationService.isMigrationNeeded();
      
      expect(result).toBe(true);
    });

    it('should return false when stored version equals current', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(CURRENT_MIGRATION_VERSION.toString());
      
      const result = await DataMigrationService.isMigrationNeeded();
      
      expect(result).toBe(false);
    });
  });

  describe('getCurrentMigrationVersion', () => {
    it('should return 0 when no version is stored', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);
      
      const result = await DataMigrationService.getCurrentMigrationVersion();
      
      expect(result).toBe(0);
    });

    it('should return stored version when available', async () => {
      mockAsyncStorage.getItem.mockResolvedValue('2');
      
      const result = await DataMigrationService.getCurrentMigrationVersion();
      
      expect(result).toBe(2);
    });

    it('should return 0 when stored version is invalid', async () => {
      mockAsyncStorage.getItem.mockResolvedValue('invalid');
      
      const result = await DataMigrationService.getCurrentMigrationVersion();
      
      expect(result).toBe(0);
    });
  });

  describe('setMigrationVersion', () => {
    it('should store migration version', async () => {
      mockAsyncStorage.setItem.mockResolvedValue();
      
      await DataMigrationService.setMigrationVersion(3);
      
      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith('@multi_view_app_migration_version', '3');
    });
  });

  describe('preserveUserPreferences', () => {
    it('should preserve valid user preferences', () => {
      ValidationService.validateURL.mockReturnValue({ isValid: true });
      
      const oldConfig = {
        url: 'https://example.com',
        viewCount: 5,
        theme: 'light',
        displayMode: 'desktop',
        autoReload: {
          enabled: false,
          interval: 5,
        },
      };

      const result = DataMigrationService.preserveUserPreferences(oldConfig, defaultConfig);

      expect(result.url).toBe('https://example.com');
      expect(result.viewCount).toBe(5);
      expect(result.theme).toBe('light');
      expect(result.displayMode).toBe('desktop');
      expect(result.autoReload.enabled).toBe(false);
      expect(result.autoReload.interval).toBe(5);
    });

    it('should reject invalid user preferences', () => {
      ValidationService.validateURL.mockReturnValue({ isValid: false });
      
      const oldConfig = {
        url: 'invalid-url',
        viewCount: 25, // Too high
        theme: 'invalid-theme',
        displayMode: 'invalid-mode',
        autoReload: {
          enabled: 'not-boolean',
          interval: 15, // Too high
        },
      };

      const result = DataMigrationService.preserveUserPreferences(oldConfig, defaultConfig);

      // Should use defaults for invalid values
      expect(result.url).toBe(defaultConfig.url);
      expect(result.viewCount).toBe(20); // Clamped to max
      expect(result.theme).toBe(defaultConfig.theme);
      expect(result.displayMode).toBe(defaultConfig.displayMode);
      expect(result.autoReload.enabled).toBe(defaultConfig.autoReload.enabled);
      expect(result.autoReload.interval).toBe(defaultConfig.autoReload.interval);
    });
  });

  describe('createMigrationBackup', () => {
    it('should create backup successfully', async () => {
      mockAsyncStorage.setItem.mockResolvedValue();
      mockAsyncStorage.getItem.mockResolvedValue('2');
      
      const result = await DataMigrationService.createMigrationBackup();
      
      expect(result.success).toBe(true);
      expect(result.backupKey).toMatch(/^@multi_view_app_migration_backup_\d+$/);
      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
    });

    it('should handle backup creation failure', async () => {
      mockAsyncStorage.setItem.mockRejectedValue(new Error('Storage error'));
      
      const result = await DataMigrationService.createMigrationBackup();
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('Storage error');
    });
  });

  describe('performEmergencyRecovery', () => {
    it('should create emergency configuration', async () => {
      mockAsyncStorage.setItem.mockResolvedValue();
      
      const result = await DataMigrationService.performEmergencyRecovery();
      
      expect(result.success).toBe(true);
      expect(result.config).toBeDefined();
      expect(result.config.url).toBe('https://www.google.com');
      expect(result.config.viewCount).toBe(1);
      expect(result.message).toContain('Emergency recovery completed');
    });

    it('should handle emergency recovery failure', async () => {
      mockAsyncStorage.setItem.mockRejectedValue(new Error('Storage error'));
      
      const result = await DataMigrationService.performEmergencyRecovery();
      
      expect(result.success).toBe(false);
      expect(result.config).toBeDefined();
      expect(result.message).toContain('Emergency recovery failed');
    });
  });

  describe('listMigrationBackups', () => {
    it('should list available backups', async () => {
      const mockKeys = [
        '@multi_view_app_migration_backup_1234567890',
        '@multi_view_app_migration_backup_1234567891',
        '@other_key',
      ];
      
      mockAsyncStorage.getAllKeys.mockResolvedValue(mockKeys);
      mockAsyncStorage.getItem.mockImplementation((key) => {
        if (key === '@multi_view_app_migration_backup_1234567890') {
          return Promise.resolve(JSON.stringify({
            timestamp: 1234567890,
            version: 2,
          }));
        } else if (key === '@multi_view_app_migration_backup_1234567891') {
          return Promise.resolve(JSON.stringify({
            timestamp: 1234567891,
            version: 2,
          }));
        }
        return Promise.resolve(null);
      });
      
      const result = await DataMigrationService.listMigrationBackups();
      
      expect(result).toHaveLength(2);
      // Should be sorted by timestamp descending (newest first)
      expect(result[0].key).toBe('@multi_view_app_migration_backup_1234567891');
      expect(result[0].timestamp).toBe(1234567891);
      expect(result[0].version).toBe(2);
    });

    it('should handle empty backup list', async () => {
      mockAsyncStorage.getAllKeys.mockResolvedValue([]);
      
      const result = await DataMigrationService.listMigrationBackups();
      
      expect(result).toHaveLength(0);
    });
  });
});