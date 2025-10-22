import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  BackHandler,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { theme } from '../utils/constants';
import { useSettingsManagement, useAppState, usePerformanceManagement } from '../context/AppContext';
import {
  ViewCountSlider,
  AutoReloadSettings,
  DisplayModeToggle,
  ErrorBoundary,
  PerformanceWarning,
} from '../components';
import { SettingsSection } from '../components/SettingsSection';
import { useToast } from '../context/ToastContext';
import { SettingsTabStackParamList } from '../navigation/SettingsTabStack';

// Individual setting components
import ViewCountSetting from '../components/ViewCountSetting';
import ProxyConfigurationSetting from '../components/ProxyConfigurationSetting';
import MemoryThresholdSetting from '../components/MemoryThresholdSetting';
import HistoryRetentionSetting from '../components/HistoryRetentionSetting';
import ClearDataSetting from '../components/ClearDataSetting';
import DebugModeSetting from '../components/DebugModeSetting';

type SettingsMainScreenNavigationProp = StackNavigationProp<
  SettingsTabStackParamList,
  'SettingsMain'
>;

const SettingsMainScreen: React.FC = () => {
  const navigation = useNavigation<SettingsMainScreenNavigationProp>();
  const { saveSettings } = useSettingsManagement();
  const appState = useAppState();
  const { performanceState, getPerformanceManager, forcePerformanceOptimization } = usePerformanceManagement();
  const { showSuccess, showError, showWarning } = useToast();
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [performanceWarnings, setPerformanceWarnings] = useState<any[]>([]);

  // Track changes to detect unsaved modifications
  const [initialState, setInitialState] = useState({
    viewCount: appState.viewCount,
    proxyConfigs: [...appState.proxyConfigs],
    displayMode: appState.displayMode,
    autoReload: { ...appState.autoReload },
  });

  // Monitor performance warnings
  useEffect(() => {
    const performanceManager = getPerformanceManager();
    if (performanceManager) {
      const alerts = performanceManager.getAlerts();
      const recentWarnings = alerts.filter(alert => 
        Date.now() - alert.timestamp < 5 * 60 * 1000 && // Last 5 minutes
        (alert.severity === 'high' || alert.severity === 'critical')
      );
      setPerformanceWarnings(recentWarnings.slice(-2)); // Show last 2 warnings
    }
  }, [getPerformanceManager, performanceState]);

  // Check for unsaved changes
  useEffect(() => {
    const hasChanges = 
      appState.viewCount !== initialState.viewCount ||
      appState.displayMode !== initialState.displayMode ||
      JSON.stringify(appState.autoReload) !== JSON.stringify(initialState.autoReload) ||
      JSON.stringify(appState.proxyConfigs) !== JSON.stringify(initialState.proxyConfigs);
    
    setHasUnsavedChanges(hasChanges);
  }, [appState, initialState]);

  // Auto-save changes as per requirement 5.5
  useEffect(() => {
    if (hasUnsavedChanges) {
      const saveTimer = setTimeout(async () => {
        try {
          await saveSettings();
          setInitialState({
            viewCount: appState.viewCount,
            proxyConfigs: [...appState.proxyConfigs],
            displayMode: appState.displayMode,
            autoReload: { ...appState.autoReload },
          });
          showSuccess('Settings saved automatically', 1500);
        } catch (error) {
          console.error('Auto-save error:', error);
          showError('Failed to save settings automatically', 3000);
        }
      }, 2000); // Auto-save after 2 seconds of inactivity

      return () => clearTimeout(saveTimer);
    }
  }, [hasUnsavedChanges, saveSettings, appState, showSuccess, showError]);

  // Handle Android back button with unsaved changes warning
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (hasUnsavedChanges) {
          showWarning('Settings will be saved automatically', 2000);
        }
        return false; // Allow default back action
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [hasUnsavedChanges, showWarning])
  );

  const handleOptimizePerformance = () => {
    forcePerformanceOptimization('Manual optimization from settings screen');
    showSuccess('Performance optimization applied', 2000);
  };

  const handleDismissWarning = (index: number) => {
    setPerformanceWarnings(prev => prev.filter((_, i) => i !== index));
  };

  const navigateToProxySettings = () => {
    navigation.navigate('ProxySettings');
  };

  const navigateToAdvancedSettings = () => {
    navigation.navigate('AdvancedSettings');
  };

  return (
    <ErrorBoundary>
      <SafeAreaView style={styles.container}>
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <ErrorBoundary
            fallback={
              <View style={styles.sectionError}>
                <Text style={styles.sectionErrorText}>
                  Settings component failed to load
                </Text>
              </View>
            }
          >
            {/* Performance warnings */}
            {performanceWarnings.map((warning, index) => (
              <PerformanceWarning
                key={`warning-${index}`}
                type={warning.type}
                severity={warning.severity}
                message={warning.message}
                suggestions={warning.suggestions}
                onDismiss={() => handleDismissWarning(index)}
                onOptimize={handleOptimizePerformance}
                showOptimizeButton={true}
                style={styles.performanceWarning}
              />
            ))}

            {/* Display Settings */}
            <SettingsSection 
              title="Display" 
              icon="display-settings"
              description="Configure how content is displayed"
            >
              <ViewCountSetting />
              <DisplayModeToggle showDescription={true} showIcons={true} />
            </SettingsSection>

            {/* Network Settings */}
            <SettingsSection 
              title="Network" 
              icon="network-check"
              description="Manage network and connectivity settings"
            >
              <ProxyConfigurationSetting onNavigateToDetails={navigateToProxySettings} />
              <AutoReloadSettings />
            </SettingsSection>

            {/* Performance Settings */}
            <SettingsSection 
              title="Performance" 
              icon="speed"
              description="Optimize app performance and resource usage"
            >
              <MemoryThresholdSetting />
            </SettingsSection>

            {/* Privacy Settings */}
            <SettingsSection 
              title="Privacy" 
              icon="privacy-tip"
              description="Control data retention and privacy options"
            >
              <HistoryRetentionSetting />
              <ClearDataSetting />
            </SettingsSection>

            {/* Advanced Settings */}
            <SettingsSection 
              title="Advanced" 
              icon="settings"
              description="Advanced configuration and debugging options"
            >
              <DebugModeSetting />
            </SettingsSection>
          </ErrorBoundary>
        </ScrollView>
      </SafeAreaView>
    </ErrorBoundary>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: theme.spacing.md,
  },
  sectionError: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    marginVertical: theme.spacing.sm,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.error,
    alignItems: 'center',
  },
  sectionErrorText: {
    ...theme.typography.body,
    color: theme.colors.error,
    textAlign: 'center',
  },
  performanceWarning: {
    marginHorizontal: 0,
    marginVertical: theme.spacing.sm,
  },
});

export default SettingsMainScreen;