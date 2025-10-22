import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme } from '../utils/constants';
import { usePrivacyManagement } from '../context/AppContext';
import { useToast } from '../context/ToastContext';

interface RetentionOption {
  value: number; // days, -1 for unlimited
  label: string;
  description: string;
}

const retentionOptions: RetentionOption[] = [
  { value: 7, label: '1 Week', description: 'Keep history for 7 days' },
  { value: 30, label: '1 Month', description: 'Keep history for 30 days' },
  { value: 90, label: '3 Months', description: 'Keep history for 90 days' },
  { value: 365, label: '1 Year', description: 'Keep history for 1 year' },
  { value: -1, label: 'Unlimited', description: 'Keep all history (may impact performance)' },
];

const HistoryRetentionSetting: React.FC = () => {
  const { privacySettings, updatePrivacySettings } = usePrivacyManagement();
  const { showSuccess } = useToast();
  const [selectedRetention, setSelectedRetention] = useState(privacySettings.historyRetentionDays);

  // Update local state when privacy settings change
  useEffect(() => {
    setSelectedRetention(privacySettings.historyRetentionDays);
  }, [privacySettings.historyRetentionDays]);

  const handleRetentionChange = (value: number) => {
    setSelectedRetention(value);
    updatePrivacySettings({ historyRetentionDays: value });
    
    const option = retentionOptions.find(opt => opt.value === value);
    if (option) {
      showSuccess(`History retention set to ${option.label}`, 2000);
    }
  };

  const getStorageImpact = (days: number) => {
    if (days === -1) return 'High storage usage';
    if (days >= 365) return 'Medium storage usage';
    if (days >= 90) return 'Low storage usage';
    return 'Minimal storage usage';
  };

  const getStorageColor = (days: number) => {
    if (days === -1) return theme.colors.warning;
    if (days >= 365) return theme.colors.warning;
    if (days >= 90) return theme.colors.primary;
    return theme.colors.success;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>History Retention</Text>
        <Text style={styles.subtitle}>
          How long to keep browsing history
        </Text>
      </View>
      
      <View style={styles.optionsContainer}>
        {retentionOptions.map((option) => (
          <TouchableOpacity
            key={option.value}
            style={[
              styles.option,
              selectedRetention === option.value && styles.optionSelected,
            ]}
            onPress={() => handleRetentionChange(option.value)}
            accessibilityLabel={`Set retention to ${option.label}`}
            accessibilityRole="radio"
            accessibilityState={{ selected: selectedRetention === option.value }}
          >
            <View style={styles.optionContent}>
              <View style={styles.optionHeader}>
                <Text style={[
                  styles.optionLabel,
                  selectedRetention === option.value && styles.optionLabelSelected,
                ]}>
                  {option.label}
                </Text>
                <Icon
                  name={selectedRetention === option.value ? "radio-button-checked" : "radio-button-unchecked"}
                  size={20}
                  color={selectedRetention === option.value ? theme.colors.primary : theme.colors.textSecondary}
                />
              </View>
              <Text style={styles.optionDescription}>
                {option.description}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
      
      <View style={styles.infoContainer}>
        <View style={styles.infoItem}>
          <Icon name="storage" size={16} color={getStorageColor(selectedRetention)} />
          <Text style={[styles.infoText, { color: getStorageColor(selectedRetention) }]}>
            {getStorageImpact(selectedRetention)}
          </Text>
        </View>
        
        <View style={styles.infoItem}>
          <Icon name="info-outline" size={16} color={theme.colors.textSecondary} />
          <Text style={styles.infoText}>
            Older entries will be automatically deleted
          </Text>
        </View>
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
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  optionSelected: {
    backgroundColor: theme.colors.primaryVariant,
    borderColor: theme.colors.primary,
  },
  optionContent: {
    flex: 1,
  },
  optionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  optionLabel: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '500',
  },
  optionLabelSelected: {
    color: theme.colors.primary,
    fontWeight: '600',
  },
  optionDescription: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
  },
  infoContainer: {
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    marginTop: theme.spacing.md,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  infoText: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
    marginLeft: theme.spacing.sm,
    flex: 1,
  },
});

export default HistoryRetentionSetting;