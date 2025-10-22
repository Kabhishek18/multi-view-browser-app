import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  BackHandler,
} from 'react-native';
import {useNavigation, useFocusEffect} from '@react-navigation/native';
import {StackNavigationProp} from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {theme} from '../utils/constants';
import {useViewCountManagement, useSettingsManagement, useAppState, usePerformanceManagement} from '../context/AppContext';
import {ViewCountSlider, ProxyConfigurationList, ErrorBoundary, AutoReloadSettings, DisplayModeToggle, PerformanceDashboard, PerformanceWarning} from '../components';
import {useToast} from '../context/ToastContext';

type RootStackParamList = {
  Browser: undefined;
  Settings: undefined;
};

type SettingsScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  'Settings'
>;

const SettingsScreen: React.FC = () => {
  const navigation = useNavigation<SettingsScreenNavigationProp>();
  const {viewCount, updateViewCount} = useViewCountManagement();
  const {saveSettings} = useSettingsManagement();
  const appState = useAppState();
  const {performanceState, getPerformanceManager, forcePerformanceOptimization} = usePerformanceManagement();
  const {showSuccess, showError, showWarning} = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [currentMemoryUsage, setCurrentMemoryUsage] = useState(0);
  const [showPerformanceDashboard, setShowPerformanceDashboard] = useState(false);
  const [performanceWarnings, setPerformanceWarnings] = useState<any[]>([]);

  // Track changes to detect unsaved modifications
  const [initialState, setInitialState] = useState({
    viewCount: appState.viewCount,
    proxyConfigs: [...appState.proxyConfigs],
  });

  // Update memory usage from performance state
  useEffect(() => {
    setCurrentMemoryUsage(performanceState.memoryUsage);
  }, [performanceState.memoryUsage]);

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
      JSON.stringify(appState.proxyConfigs) !== JSON.stringify(initialState.proxyConfigs);
    
    setHasUnsavedChanges(hasChanges);
  }, [appState.viewCount, appState.proxyConfigs, initialState]);

  // Handle Android back button with unsaved changes warning
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (hasUnsavedChanges && !isSaving) {
          showWarning('You have unsaved changes. Please save or they will be lost.', 3000);
          return true; // Prevent default back action
        }
        return false; // Allow default back action
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [hasUnsavedChanges, isSaving, showWarning])
  );

  const handleSave = async () => {
    if (isSaving) return; // Prevent multiple saves
    
    setIsSaving(true);
    try {
      await saveSettings();
      
      // Update initial state to reflect saved changes
      setInitialState({
        viewCount: appState.viewCount,
        proxyConfigs: [...appState.proxyConfigs],
      });
      
      // Show success toast as per requirement 4.4
      showSuccess('Settings saved successfully!', 2000);
      
      // Navigate back after a short delay to show the toast
      setTimeout(() => {
        navigation.goBack();
      }, 500);
    } catch (error) {
      console.error('Settings save error:', error);
      showError('Failed to save settings. Please try again.', 4000);
    } finally {
      setIsSaving(false);
    }
  };

  const handleViewCountChange = (newViewCount: number) => {
    updateViewCount(newViewCount);
  };

  const handleBack = () => {
    if (hasUnsavedChanges && !isSaving) {
      showWarning('You have unsaved changes. Please save or they will be lost.', 3000);
      return;
    }
    navigation.goBack();
  };

  const handleTogglePerformanceDashboard = () => {
    setShowPerformanceDashboard(!showPerformanceDashboard);
  };

  const handleOptimizePerformance = () => {
    forcePerformanceOptimization('Manual optimization from settings screen');
    showSuccess('Performance optimization applied', 2000);
  };

  const handleDismissWarning = (index: number) => {
    setPerformanceWarnings(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <ErrorBoundary>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={handleBack}
            accessibilityLabel="Go Back"
            accessibilityRole="button"
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Icon name="arrow-back" size={24} color={theme.colors.primary} />
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
          
          <View style={styles.titleContainer}>
            <Text style={styles.title}>Settings</Text>
            {hasUnsavedChanges && (
              <View style={styles.unsavedIndicator} testID="unsaved-indicator">
                <Icon name="fiber-manual-record" size={12} color={theme.colors.warning} />
              </View>
            )}
          </View>
          
          <TouchableOpacity
            style={[
              styles.saveButton,
              isSaving && styles.saveButtonDisabled,
              hasUnsavedChanges && styles.saveButtonHighlight,
            ]}
            onPress={handleSave}
            disabled={isSaving}
            accessibilityLabel={isSaving ? "Saving Settings" : "Save Settings"}
            accessibilityRole="button"
            activeOpacity={0.8}
            hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}>
            {isSaving ? (
              <ActivityIndicator size="small" color={theme.colors.text} />
            ) : (
              <>
                <Icon name="save" size={20} color={theme.colors.text} />
                <Text style={styles.saveButtonText}>Save</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
        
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

            {/* Performance Dashboard */}
            <View style={styles.section}>
              <PerformanceDashboard
                isExpanded={showPerformanceDashboard}
                onToggle={handleTogglePerformanceDashboard}
                showOptimizationButton={true}
              />
            </View>

            <View style={styles.section}>
              <ViewCountSlider
                value={viewCount}
                onValueChange={handleViewCountChange}
                showPreview={true}
                showPerformanceWarnings={true}
                currentMemoryUsage={currentMemoryUsage}
              />
            </View>
            
            <View style={styles.section}>
              <AutoReloadSettings />
            </View>
            
            <View style={styles.section}>
              <DisplayModeToggle showDescription={true} showIcons={true} />
            </View>
            
            <View style={styles.section}>
              <ProxyConfigurationList showDisclaimer={true} />
            </View>
          </ErrorBoundary>
          
          {/* Settings info section */}
          <View style={styles.infoSection}>
            <View style={styles.infoHeader}>
              <Icon name="info-outline" size={20} color={theme.colors.primary} />
              <Text style={styles.infoTitle}>Current Configuration</Text>
            </View>
            <View style={styles.infoItem}>
              <Icon name="view-module" size={16} color={theme.colors.textSecondary} />
              <Text style={styles.infoText}>Views: {appState.viewCount}</Text>
            </View>
            <View style={styles.infoItem}>
              <Icon name="vpn-lock" size={16} color={theme.colors.textSecondary} />
              <Text style={styles.infoText}>
                Proxies configured: {appState.proxyConfigs.filter(p => p.value.trim().length > 0).length}
              </Text>
            </View>
            <View style={styles.infoItem}>
              <Icon name="language" size={16} color={theme.colors.textSecondary} />
              <Text style={styles.infoText}>URL: {appState.url || 'None'}</Text>
            </View>
            <View style={styles.infoItem}>
              <Icon 
                name={appState.displayMode === 'desktop' ? "desktop-windows" : "smartphone"} 
                size={16} 
                color={theme.colors.textSecondary} 
              />
              <Text style={styles.infoText}>
                Display Mode: {appState.displayMode === 'desktop' ? 'Desktop' : 'Mobile'}
              </Text>
            </View>
          </View>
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
  header: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    ...theme.typography.h2,
    color: theme.colors.text,
  },
  unsavedIndicator: {
    marginLeft: theme.spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
    minWidth: 44,
    minHeight: 44,
    gap: theme.spacing.xs,
  },
  backButtonText: {
    ...theme.typography.button,
    color: theme.colors.primary,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
    minHeight: 44,
    gap: theme.spacing.xs,
    ...theme.elevation.low,
  },
  saveButtonText: {
    ...theme.typography.button,
    color: theme.colors.text,
  },
  saveButtonDisabled: {
    opacity: 0.6,
    backgroundColor: theme.colors.border,
  },
  saveButtonHighlight: {
    backgroundColor: theme.colors.primaryVariant,
    ...theme.elevation.medium,
  },
  content: {
    flex: 1,
    paddingHorizontal: theme.spacing.md,
  },
  section: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    marginVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.elevation.low,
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
  infoSection: {
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.md,
    marginVertical: theme.spacing.sm,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
    gap: theme.spacing.xs,
  },
  infoTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
    gap: theme.spacing.sm,
  },
  infoText: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
    flex: 1,
  },
  performanceWarning: {
    marginHorizontal: 0,
    marginVertical: theme.spacing.sm,
  },
});

export default SettingsScreen;