import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Slider from '@react-native-community/slider';

import { theme } from '../utils/constants';
import { usePerformanceManagement } from '../context/AppContext';
import { useToast } from '../context/ToastContext';

export const PerformanceSettingsScreen: React.FC = () => {
  const { showSuccess, showError } = useToast();
  
  const {
    performanceSettings,
    updatePerformanceSettings,
    getPerformanceManager,
  } = usePerformanceManagement();

  const [localSettings, setLocalSettings] = useState(performanceSettings);

  // Handle setting changes
  const handleSettingChange = useCallback((key: string, value: any) => {
    const newSettings = { ...localSettings, [key]: value };
    setLocalSettings(newSettings);
    updatePerformanceSettings(newSettings);
  }, [localSettings, updatePerformanceSettings]);

  // Handle threshold updates
  const handleThresholdUpdate = useCallback((thresholds: any) => {
    try {
      const performanceManager = getPerformanceManager();
      if (performanceManager && 'updateThresholds' in performanceManager) {
        (performanceManager as any).updateThresholds(thresholds);
        showSuccess('Performance thresholds updated');
      }
    } catch (error) {
      console.error('Error updating thresholds:', error);
      showError('Failed to update thresholds');
    }
  }, [getPerformanceManager, showSuccess, showError]);

  // Clear performance data
  const handleClearData = useCallback(() => {
    Alert.alert(
      'Clear Performance Data',
      'This will clear all performance history and metrics. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            try {
              const performanceManager = getPerformanceManager();
              if (performanceManager && 'clearPerformanceData' in performanceManager) {
                (performanceManager as any).clearPerformanceData();
                showSuccess('Performance data cleared');
              }
            } catch (error) {
              console.error('Error clearing performance data:', error);
              showError('Failed to clear performance data');
            }
          },
        },
      ]
    );
  }, [getPerformanceManager, showSuccess, showError]);

  // Export performance data
  const handleExportData = useCallback(() => {
    try {
      const performanceManager = getPerformanceManager();
      if (performanceManager && 'exportPerformanceData' in performanceManager) {
        const data = (performanceManager as any).exportPerformanceData();
        // In a real app, you would save this to a file or share it
        console.log('Performance data exported:', data);
        showSuccess('Performance data exported to console');
      }
    } catch (error) {
      console.error('Error exporting performance data:', error);
      showError('Failed to export performance data');
    }
  }, [getPerformanceManager, showSuccess, showError]);

  // Render setting item
  const renderSettingItem = (
    title: string,
    description: string,
    children: React.ReactNode
  ) => (
    <View style={styles.settingItem}>
      <View style={styles.settingHeader}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingDescription}>{description}</Text>
      </View>
      <View style={styles.settingControl}>
        {children}
      </View>
    </View>
  );

  // Render switch setting
  const renderSwitchSetting = (
    title: string,
    description: string,
    key: string,
    value: boolean
  ) => renderSettingItem(
    title,
    description,
    <Switch
      value={value}
      onValueChange={(newValue) => handleSettingChange(key, newValue)}
      trackColor={{
        false: theme.colors.surfaceVariant,
        true: theme.colors.primary + '40',
      }}
      thumbColor={value ? theme.colors.primary : theme.colors.textSecondary}
    />
  );

  // Render slider setting
  const renderSliderSetting = (
    title: string,
    description: string,
    key: string,
    value: number,
    min: number,
    max: number,
    step: number,
    unit: string
  ) => renderSettingItem(
    title,
    description,
    <View style={styles.sliderContainer}>
      <Slider
        style={styles.slider}
        value={value}
        minimumValue={min}
        maximumValue={max}
        step={step}
        onValueChange={(newValue) => handleSettingChange(key, newValue)}
        minimumTrackTintColor={theme.colors.primary}
        maximumTrackTintColor={theme.colors.surfaceVariant}
        thumbTintColor={theme.colors.primary}
      />
      <Text style={styles.sliderValue}>{value}{unit}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Monitoring Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Monitoring</Text>
          
          {renderSwitchSetting(
            'Lazy Loading',
            'Enable lazy loading to reduce memory usage',
            'enableLazyLoading',
            localSettings.enableLazyLoading ?? true
          )}

          {renderSwitchSetting(
            'WebView Pooling',
            'Enable WebView pooling for better performance',
            'enableWebViewPooling',
            localSettings.enableWebViewPooling ?? true
          )}
        </View>

        {/* Memory Thresholds */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Memory Thresholds</Text>
          
          {renderSliderSetting(
            'Memory Threshold',
            'Memory usage threshold for performance warnings',
            'memoryThreshold',
            localSettings.memoryThreshold ?? 512,
            100,
            1000,
            50,
            'MB'
          )}
        </View>

        {/* Performance Thresholds */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Performance Thresholds</Text>
          
          {renderSliderSetting(
            'Max Active Views',
            'Maximum number of active WebViews before optimization',
            'maxActiveViews',
            localSettings.maxActiveViews ?? 10,
            5,
            20,
            1,
            ''
          )}
        </View>

        {/* Advanced Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Advanced</Text>
          
          <View style={styles.settingItem}>
            <View style={styles.settingHeader}>
              <Text style={styles.settingTitle}>Advanced Settings</Text>
              <Text style={styles.settingDescription}>
                Additional performance settings will be available in future updates
              </Text>
            </View>
          </View>
        </View>

        {/* Data Management */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data Management</Text>
          
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleExportData}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Export performance data"
          >
            <Icon name="file-download" size={20} color={theme.colors.primary} />
            <Text style={styles.actionButtonText}>Export Performance Data</Text>
            <Icon name="chevron-right" size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.destructiveButton]}
            onPress={handleClearData}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Clear all performance data"
          >
            <Icon name="delete" size={20} color={theme.colors.error} />
            <Text style={[styles.actionButtonText, styles.destructiveButtonText]}>
              Clear All Data
            </Text>
            <Icon name="chevron-right" size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Bottom spacing */}
        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollView: {
    flex: 1,
  },
  section: {
    marginHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  sectionTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  settingItem: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  settingHeader: {
    flex: 1,
    marginBottom: theme.spacing.sm,
  },
  settingTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  settingDescription: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    lineHeight: 18,
  },
  settingControl: {
    alignItems: 'flex-end',
  },
  sliderContainer: {
    width: '100%',
    alignItems: 'center',
  },
  slider: {
    width: '100%',
    height: 40,
  },
  sliderValue: {
    ...theme.typography.caption,
    color: theme.colors.primary,
    fontWeight: '600',
    marginTop: theme.spacing.xs,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  actionButtonText: {
    ...theme.typography.body,
    color: theme.colors.text,
    flex: 1,
    marginLeft: theme.spacing.sm,
  },
  destructiveButton: {
    borderColor: theme.colors.error + '40',
  },
  destructiveButtonText: {
    color: theme.colors.error,
  },
  bottomSpacing: {
    height: theme.spacing.xl,
  },
});