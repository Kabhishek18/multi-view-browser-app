import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Switch, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme } from '../utils/constants';
import { useToast } from '../context/ToastContext';
import { useDebugManagement } from '../context/AppContext';

const DebugModeSetting: React.FC = () => {
  const { debugSettings, updateDebugSettings } = useDebugManagement();
  const { showSuccess, showWarning } = useToast();
  
  // Local state for immediate UI updates
  const [debugMode, setDebugMode] = useState(debugSettings.debugMode);
  const [showPerformanceOverlay, setShowPerformanceOverlay] = useState(debugSettings.showPerformanceOverlay);
  const [enableVerboseLogging, setEnableVerboseLogging] = useState(debugSettings.enableVerboseLogging);

  // Update local state when debug settings change
  useEffect(() => {
    setDebugMode(debugSettings.debugMode);
    setShowPerformanceOverlay(debugSettings.showPerformanceOverlay);
    setEnableVerboseLogging(debugSettings.enableVerboseLogging);
  }, [debugSettings]);

  const handleDebugModeToggle = (value: boolean) => {
    setDebugMode(value);
    
    if (value) {
      updateDebugSettings({ debugMode: true });
      showWarning('Debug mode enabled - May impact performance', 3000);
    } else {
      // Reset other debug options when debug mode is disabled
      setShowPerformanceOverlay(false);
      setEnableVerboseLogging(false);
      updateDebugSettings({ 
        debugMode: false, 
        showPerformanceOverlay: false, 
        enableVerboseLogging: false 
      });
      showSuccess('Debug mode disabled', 2000);
    }
  };

  const handlePerformanceOverlayToggle = (value: boolean) => {
    setShowPerformanceOverlay(value);
    updateDebugSettings({ showPerformanceOverlay: value });
  };

  const handleVerboseLoggingToggle = (value: boolean) => {
    setEnableVerboseLogging(value);
    updateDebugSettings({ enableVerboseLogging: value });
  };

  const exportLogs = () => {
    // Export logs logic would go here
    showSuccess('Debug logs exported', 2000);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Debug Mode</Text>
        <Text style={styles.subtitle}>
          Enable debugging features and detailed logging
        </Text>
      </View>
      
      {/* Main Debug Mode Toggle */}
      <View style={styles.settingItem}>
        <View style={styles.settingContent}>
          <View style={styles.settingHeader}>
            <Icon name="bug-report" size={20} color={theme.colors.primary} />
            <Text style={styles.settingLabel}>Enable Debug Mode</Text>
          </View>
          <Text style={styles.settingDescription}>
            Show debug information and enable advanced features
          </Text>
        </View>
        <Switch
          value={debugMode}
          onValueChange={handleDebugModeToggle}
          trackColor={{
            false: theme.colors.border,
            true: theme.colors.primaryVariant,
          }}
          thumbColor={debugMode ? theme.colors.primary : theme.colors.textSecondary}
        />
      </View>

      {/* Debug Options - Only show when debug mode is enabled */}
      {debugMode && (
        <View style={styles.debugOptions}>
          <Text style={styles.optionsTitle}>Debug Options</Text>
          
          {/* Performance Overlay */}
          <View style={styles.settingItem}>
            <View style={styles.settingContent}>
              <View style={styles.settingHeader}>
                <Icon name="speed" size={18} color={theme.colors.textSecondary} />
                <Text style={styles.settingLabel}>Performance Overlay</Text>
              </View>
              <Text style={styles.settingDescription}>
                Show real-time performance metrics on screen
              </Text>
            </View>
            <Switch
              value={showPerformanceOverlay}
              onValueChange={handlePerformanceOverlayToggle}
              trackColor={{
                false: theme.colors.border,
                true: theme.colors.primaryVariant,
              }}
              thumbColor={showPerformanceOverlay ? theme.colors.primary : theme.colors.textSecondary}
            />
          </View>

          {/* Verbose Logging */}
          <View style={styles.settingItem}>
            <View style={styles.settingContent}>
              <View style={styles.settingHeader}>
                <Icon name="article" size={18} color={theme.colors.textSecondary} />
                <Text style={styles.settingLabel}>Verbose Logging</Text>
              </View>
              <Text style={styles.settingDescription}>
                Enable detailed console logging for troubleshooting
              </Text>
            </View>
            <Switch
              value={enableVerboseLogging}
              onValueChange={handleVerboseLoggingToggle}
              trackColor={{
                false: theme.colors.border,
                true: theme.colors.primaryVariant,
              }}
              thumbColor={enableVerboseLogging ? theme.colors.primary : theme.colors.textSecondary}
            />
          </View>

          {/* Export Logs Button */}
          <TouchableOpacity
            style={styles.exportButton}
            onPress={exportLogs}
            accessibilityLabel="Export debug logs"
            accessibilityRole="button"
          >
            <Icon name="file-download" size={20} color={theme.colors.primary} />
            <Text style={styles.exportButtonText}>Export Debug Logs</Text>
            <Icon name="chevron-right" size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>
      )}
      
      {/* Warning */}
      <View style={styles.warningContainer}>
        <Icon name="info-outline" size={16} color={theme.colors.warning} />
        <Text style={styles.warningText}>
          Debug mode may impact app performance and should only be enabled for troubleshooting.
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
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  settingContent: {
    flex: 1,
    marginRight: theme.spacing.md,
  },
  settingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  settingLabel: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '500',
    marginLeft: theme.spacing.sm,
  },
  settingDescription: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
  },
  debugOptions: {
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  optionsTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
    fontWeight: '600',
    marginBottom: theme.spacing.md,
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    marginTop: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  exportButtonText: {
    ...theme.typography.body,
    color: theme.colors.primary,
    fontWeight: '500',
    marginLeft: theme.spacing.sm,
    flex: 1,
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

export default DebugModeSetting;