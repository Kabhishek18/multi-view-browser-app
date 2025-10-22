import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme, APP_CONSTANTS } from '../utils/constants';
import { useAutoReloadManagement } from '../context/AppContext';
import { AutoReloadConfig } from '../utils/types';

interface AutoReloadSettingsProps {
  style?: any;
}

const AutoReloadSettings: React.FC<AutoReloadSettingsProps> = ({ style }) => {
  const { autoReload, updateAutoReload } = useAutoReloadManagement();
  const [isExpanded, setIsExpanded] = useState(false);

  // Available interval options (1-10 minutes)
  const intervalOptions = Array.from(
    { length: APP_CONSTANTS.AUTO_RELOAD.MAX_INTERVAL }, 
    (_, i) => i + 1
  );

  const handleToggleEnabled = (enabled: boolean) => {
    const updatedConfig: Partial<AutoReloadConfig> = {
      enabled,
      // Reset timer when enabling/disabling
      remainingTime: enabled ? autoReload.interval * 60 : 0,
    };
    updateAutoReload(updatedConfig);
  };

  const handleIntervalChange = (interval: number) => {
    const updatedConfig: Partial<AutoReloadConfig> = {
      interval,
      // Reset timer with new interval
      remainingTime: interval * 60,
    };
    updateAutoReload(updatedConfig);
  };

  const formatIntervalText = (minutes: number): string => {
    return `${minutes} minute${minutes !== 1 ? 's' : ''}`;
  };

  const getIntervalDescription = (minutes: number): string => {
    if (minutes <= 2) return 'Very frequent - High network usage';
    if (minutes <= 5) return 'Frequent - Moderate network usage';
    if (minutes <= 8) return 'Balanced - Good for monitoring';
    return 'Infrequent - Low network usage';
  };

  return (
    <View style={[styles.container, style]}>
      {/* Header with toggle */}
      <TouchableOpacity
        style={styles.header}
        onPress={() => setIsExpanded(!isExpanded)}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={`Auto-reload settings, ${isExpanded ? 'collapse' : 'expand'}`}
      >
        <View style={styles.headerLeft}>
          <Icon 
            name="autorenew" 
            size={20} 
            color={autoReload.enabled ? theme.colors.primary : theme.colors.textSecondary} 
          />
          <Text style={styles.headerTitle}>Auto-Reload</Text>
          {autoReload.enabled && (
            <View style={styles.enabledIndicator}>
              <Text style={styles.enabledText}>
                {formatIntervalText(autoReload.interval)}
              </Text>
            </View>
          )}
        </View>
        
        <View style={styles.headerRight}>
          <Switch
            value={autoReload.enabled}
            onValueChange={handleToggleEnabled}
            trackColor={{
              false: theme.colors.border,
              true: theme.colors.primaryVariant,
            }}
            thumbColor={autoReload.enabled ? theme.colors.primary : theme.colors.textDisabled}
            accessibilityLabel="Toggle auto-reload"
          />
          <Icon 
            name={isExpanded ? 'expand-less' : 'expand-more'} 
            size={20} 
            color={theme.colors.textSecondary}
            style={styles.expandIcon}
          />
        </View>
      </TouchableOpacity>

      {/* Expandable content */}
      {isExpanded && (
        <View style={styles.content}>
          {/* Description */}
          <Text style={styles.description}>
            Automatically refresh all WebViews at regular intervals. 
            Useful for monitoring dynamic content or dashboards.
          </Text>

          {/* Interval selector */}
          {autoReload.enabled && (
            <>
              <View style={styles.sectionHeader}>
                <Icon name="schedule" size={16} color={theme.colors.primary} />
                <Text style={styles.sectionTitle}>Reload Interval</Text>
              </View>

              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false}
                style={styles.intervalSelector}
                contentContainerStyle={styles.intervalSelectorContent}
              >
                {intervalOptions.map((interval) => (
                  <TouchableOpacity
                    key={interval}
                    style={[
                      styles.intervalOption,
                      interval === autoReload.interval && styles.intervalOptionSelected,
                    ]}
                    onPress={() => handleIntervalChange(interval)}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={`Set interval to ${formatIntervalText(interval)}`}
                  >
                    <Text style={[
                      styles.intervalOptionText,
                      interval === autoReload.interval && styles.intervalOptionTextSelected,
                    ]}>
                      {interval}
                    </Text>
                    <Text style={[
                      styles.intervalOptionLabel,
                      interval === autoReload.interval && styles.intervalOptionLabelSelected,
                    ]}>
                      min{interval !== 1 ? 's' : ''}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Current interval info */}
              <View style={styles.intervalInfo}>
                <View style={styles.intervalInfoRow}>
                  <Icon name="info-outline" size={14} color={theme.colors.textSecondary} />
                  <Text style={styles.intervalInfoText}>
                    {getIntervalDescription(autoReload.interval)}
                  </Text>
                </View>
                <Text style={styles.intervalInfoDetail}>
                  Next reload in {Math.floor(autoReload.remainingTime / 60)}:
                  {(autoReload.remainingTime % 60).toString().padStart(2, '0')}
                </Text>
              </View>
            </>
          )}

          {/* Performance warning */}
          {autoReload.enabled && autoReload.interval <= 2 && (
            <View style={styles.warningContainer}>
              <Icon name="warning" size={16} color={theme.colors.warning} />
              <Text style={styles.warningText}>
                Short intervals may impact performance and increase data usage
              </Text>
            </View>
          )}

          {/* Features list */}
          <View style={styles.featuresList}>
            <View style={styles.featureItem}>
              <Icon name="speed" size={14} color={theme.colors.success} />
              <Text style={styles.featureText}>Performance-aware scheduling</Text>
            </View>
            <View style={styles.featureItem}>
              <Icon name="timeline" size={14} color={theme.colors.success} />
              <Text style={styles.featureText}>Staggered reload to prevent overload</Text>
            </View>
            <View style={styles.featureItem}>
              <Icon name="pause" size={14} color={theme.colors.success} />
              <Text style={styles.featureText}>Auto-pause during high memory usage</Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
    marginLeft: theme.spacing.sm,
  },
  enabledIndicator: {
    backgroundColor: theme.colors.primaryVariant,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs / 2,
    borderRadius: theme.borderRadius.xs,
    marginLeft: theme.spacing.sm,
  },
  enabledText: {
    ...theme.typography.caption,
    color: theme.colors.text,
    fontWeight: '600',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  expandIcon: {
    marginLeft: theme.spacing.sm,
  },
  content: {
    padding: theme.spacing.md,
    paddingTop: 0,
    backgroundColor: theme.colors.surfaceVariant,
  },
  description: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
    lineHeight: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  sectionTitle: {
    ...theme.typography.bodySmall,
    color: theme.colors.text,
    fontWeight: '600',
    marginLeft: theme.spacing.xs,
  },
  intervalSelector: {
    marginBottom: theme.spacing.md,
  },
  intervalSelectorContent: {
    paddingHorizontal: theme.spacing.xs,
  },
  intervalOption: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    marginHorizontal: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    minWidth: 60,
  },
  intervalOptionSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  intervalOptionText: {
    ...theme.typography.bodySmall,
    color: theme.colors.text,
    fontWeight: '600',
  },
  intervalOptionTextSelected: {
    color: theme.colors.background,
  },
  intervalOptionLabel: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  intervalOptionLabelSelected: {
    color: theme.colors.background,
  },
  intervalInfo: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
    marginBottom: theme.spacing.sm,
  },
  intervalInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.xs / 2,
  },
  intervalInfoText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginLeft: theme.spacing.xs,
  },
  intervalInfoDetail: {
    ...theme.typography.caption,
    color: theme.colors.primary,
    fontWeight: '600',
  },
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.warningVariant + '20',
    padding: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
    marginBottom: theme.spacing.sm,
  },
  warningText: {
    ...theme.typography.caption,
    color: theme.colors.warning,
    marginLeft: theme.spacing.xs,
    flex: 1,
  },
  featuresList: {
    marginTop: theme.spacing.sm,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  featureText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginLeft: theme.spacing.xs,
  },
});

export default AutoReloadSettings;