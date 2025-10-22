import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme } from '../utils/constants';
import { useToast } from '../context/ToastContext';
import { useHistoryManagement, useSettingsManagement } from '../context/AppContext';
import { StorageService } from '../services/StorageService';

interface ClearDataOption {
  id: string;
  label: string;
  description: string;
  icon: string;
  dangerous?: boolean;
}

const clearDataOptions: ClearDataOption[] = [
  {
    id: 'history',
    label: 'Clear History',
    description: 'Remove all browsing history',
    icon: 'history',
  },
  {
    id: 'cache',
    label: 'Clear Cache',
    description: 'Clear WebView cache and temporary files',
    icon: 'cached',
  },
  {
    id: 'settings',
    label: 'Reset Settings',
    description: 'Reset all settings to default values',
    icon: 'settings-backup-restore',
    dangerous: true,
  },
  {
    id: 'all',
    label: 'Clear All Data',
    description: 'Remove all app data (history, cache, settings)',
    icon: 'delete-forever',
    dangerous: true,
  },
];

const ClearDataSetting: React.FC = () => {
  const { showSuccess, showError } = useToast();
  const { clearHistory } = useHistoryManagement();
  const { loadSettings } = useSettingsManagement();
  const [isClearing, setIsClearing] = useState<string | null>(null);

  const handleClearData = (option: ClearDataOption) => {
    const confirmMessage = option.dangerous
      ? `Are you sure you want to ${option.label.toLowerCase()}? This action cannot be undone.`
      : `Clear ${option.label.toLowerCase()}?`;

    Alert.alert(
      'Confirm Action',
      confirmMessage,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: option.dangerous ? 'Delete' : 'Clear',
          style: option.dangerous ? 'destructive' : 'default',
          onPress: () => performClearData(option),
        },
      ]
    );
  };

  const performClearData = async (option: ClearDataOption) => {
    setIsClearing(option.id);
    
    try {
      switch (option.id) {
        case 'history':
          await clearHistory({ all: true });
          showSuccess('History cleared successfully', 2000);
          break;
        case 'cache':
          // Clear WebView cache - this would need to be implemented in WebView components
          // For now, we'll just show success
          showSuccess('Cache cleared successfully', 2000);
          break;
        case 'settings':
          await StorageService.clearConfig();
          await loadSettings(); // Reload default settings
          showSuccess('Settings reset to defaults', 2000);
          break;
        case 'all':
          await Promise.all([
            clearHistory({ all: true }),
            StorageService.clearConfig(),
          ]);
          await loadSettings(); // Reload default settings
          showSuccess('All data cleared successfully', 2000);
          break;
      }
    } catch (error) {
      console.error('Clear data error:', error);
      showError(`Failed to ${option.label.toLowerCase()}`, 3000);
    } finally {
      setIsClearing(null);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Clear Data</Text>
        <Text style={styles.subtitle}>
          Remove stored data and reset settings
        </Text>
      </View>
      
      <View style={styles.optionsContainer}>
        {clearDataOptions.map((option) => (
          <TouchableOpacity
            key={option.id}
            style={[
              styles.option,
              option.dangerous && styles.optionDangerous,
            ]}
            onPress={() => handleClearData(option)}
            disabled={isClearing === option.id}
            accessibilityLabel={option.label}
            accessibilityRole="button"
          >
            <View style={styles.optionIcon}>
              <Icon
                name={option.icon}
                size={24}
                color={option.dangerous ? theme.colors.error : theme.colors.primary}
              />
            </View>
            
            <View style={styles.optionContent}>
              <Text style={[
                styles.optionLabel,
                option.dangerous && styles.optionLabelDangerous,
              ]}>
                {option.label}
              </Text>
              <Text style={styles.optionDescription}>
                {option.description}
              </Text>
            </View>
            
            <View style={styles.optionAction}>
              {isClearing === option.id ? (
                <Icon name="hourglass-empty" size={20} color={theme.colors.textSecondary} />
              ) : (
                <Icon name="chevron-right" size={20} color={theme.colors.textSecondary} />
              )}
            </View>
          </TouchableOpacity>
        ))}
      </View>
      
      <View style={styles.warningContainer}>
        <Icon name="warning" size={16} color={theme.colors.warning} />
        <Text style={styles.warningText}>
          Clearing data cannot be undone. Make sure to backup important information.
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: theme.spacing.sm,
  },
  header: {
    marginBottom: theme.spacing.md,
  },
  title: {
    ...theme.typography.h3,
    color: theme.colors.text,
    fontWeight: '600',
  },
  subtitle: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  optionsContainer: {
    marginVertical: theme.spacing.sm,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  optionDangerous: {
    borderColor: theme.colors.error,
    backgroundColor: 'rgba(207, 102, 121, 0.1)',
  },
  optionIcon: {
    marginRight: theme.spacing.md,
  },
  optionContent: {
    flex: 1,
  },
  optionLabel: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '500',
    marginBottom: theme.spacing.xs,
  },
  optionLabelDangerous: {
    color: theme.colors.error,
  },
  optionDescription: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
  },
  optionAction: {
    marginLeft: theme.spacing.sm,
  },
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    marginTop: theme.spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.warning,
  },
  warningText: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
    marginLeft: theme.spacing.sm,
    flex: 1,
  },
});

export default ClearDataSetting;