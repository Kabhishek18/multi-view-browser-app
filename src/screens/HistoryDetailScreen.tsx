import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  Text,
  StyleSheet,
  Alert,
  TouchableOpacity,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/MaterialIcons';

import { theme } from '../utils/constants';
import { useAppContext } from '../context/AppContext';
import { HistoryEntry } from '../utils/historyTypes';
import { HistoryStackParamList } from '../navigation/HistoryTabStack';

// Import components
import LoadingIndicator from '../components/LoadingIndicator';

type HistoryDetailScreenRouteProp = RouteProp<HistoryStackParamList, 'HistoryDetail'>;
type HistoryDetailScreenNavigationProp = StackNavigationProp<
  HistoryStackParamList,
  'HistoryDetail'
>;

const HistoryDetailScreen: React.FC = () => {
  const navigation = useNavigation<HistoryDetailScreenNavigationProp>();
  const route = useRoute<HistoryDetailScreenRouteProp>();
  const { entryId } = route.params;
  
  const { 
    getHistoryService, 
    updateURL, 
    updateViewCount, 
    updateProxyConfig, 
    updateDisplayMode, 
    updateAutoReload 
  } = useAppContext();
  
  const [entry, setEntry] = useState<HistoryEntry | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const historyService = getHistoryService();

  // Load history entry details
  useEffect(() => {
    const loadEntry = async () => {
      try {
        setIsLoading(true);
        const historyEntry = historyService.getHistoryEntry(entryId);
        if (historyEntry) {
          setEntry(historyEntry);
        } else {
          Alert.alert('Error', 'History entry not found');
          navigation.goBack();
        }
      } catch (error) {
        console.error('Failed to load history entry:', error);
        Alert.alert('Error', 'Failed to load history entry details');
        navigation.goBack();
      } finally {
        setIsLoading(false);
      }
    };

    loadEntry();
  }, [entryId, historyService, navigation]);

  // Load this entry in Home tab
  const loadEntry = () => {
    if (!entry) return;

    // Update app state with history entry configuration
    updateURL(entry.url);
    updateViewCount(entry.viewCount);
    updateDisplayMode(entry.displayMode);
    updateAutoReload({
      enabled: entry.autoReloadConfig.enabled,
      interval: entry.autoReloadConfig.interval,
    });

    // Update proxy configurations
    entry.proxyConfigs.forEach((config, index) => {
      updateProxyConfig(index, config);
    });

    // Navigate to Home tab (using root navigation)
    const rootNavigation = navigation.getParent();
    if (rootNavigation) {
      rootNavigation.navigate('Home' as any);
    }
  };

  // Delete this entry
  const deleteEntry = () => {
    if (!entry) return;

    Alert.alert(
      'Delete Entry',
      'Are you sure you want to delete this history entry?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await historyService.deleteHistoryEntry(entry.id);
              navigation.goBack();
            } catch (error) {
              console.error('Failed to delete history entry:', error);
              Alert.alert('Error', 'Failed to delete history entry');
            }
          },
        },
      ]
    );
  };

  // Share entry details
  const shareEntry = async () => {
    if (!entry) return;

    try {
      const shareContent = `
URL: ${entry.url}
Timestamp: ${new Date(entry.timestamp).toLocaleString()}
View Count: ${entry.viewCount}
Display Mode: ${entry.displayMode}
Success: ${entry.sessionData.success ? 'Yes' : 'No'}
Load Time: ${entry.sessionData.loadTime}ms
Duration: ${Math.round(entry.sessionData.duration / 1000)}s
      `.trim();

      await Share.share({
        message: shareContent,
        title: 'History Entry Details',
      });
    } catch (error) {
      console.error('Failed to share entry:', error);
    }
  };

  // Format timestamp
  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    return {
      date: date.toLocaleDateString(),
      time: date.toLocaleTimeString(),
      relative: getRelativeTime(timestamp),
    };
  };

  // Get relative time
  const getRelativeTime = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    return `${days} day${days > 1 ? 's' : ''} ago`;
  };

  // Format duration
  const formatDuration = (duration: number) => {
    const seconds = Math.floor(duration / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    if (minutes > 0) {
      return `${minutes}m ${remainingSeconds}s`;
    }
    return `${seconds}s`;
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <LoadingIndicator />
      </SafeAreaView>
    );
  }

  if (!entry) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>History entry not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const timestamp = formatTimestamp(entry.timestamp);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* URL Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>URL</Text>
          <View style={styles.urlContainer}>
            <Text style={styles.urlText} numberOfLines={0}>
              {entry.url}
            </Text>
          </View>
        </View>

        {/* Timestamp Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Visited</Text>
          <Text style={styles.timestampText}>{timestamp.relative}</Text>
          <Text style={styles.timestampDetail}>
            {timestamp.date} at {timestamp.time}
          </Text>
        </View>

        {/* Configuration Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Configuration</Text>
          <View style={styles.configGrid}>
            <View style={styles.configItem}>
              <Text style={styles.configLabel}>View Count</Text>
              <Text style={styles.configValue}>{entry.viewCount}</Text>
            </View>
            <View style={styles.configItem}>
              <Text style={styles.configLabel}>Display Mode</Text>
              <Text style={styles.configValue}>
                {entry.displayMode === 'mobile' ? 'Mobile' : 'Desktop'}
              </Text>
            </View>
            <View style={styles.configItem}>
              <Text style={styles.configLabel}>Auto Reload</Text>
              <Text style={styles.configValue}>
                {entry.autoReloadConfig.enabled 
                  ? `${entry.autoReloadConfig.interval}m` 
                  : 'Disabled'}
              </Text>
            </View>
          </View>
        </View>

        {/* Session Data Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Session Data</Text>
          <View style={styles.sessionGrid}>
            <View style={[styles.sessionItem, entry.sessionData.success ? styles.successItem : styles.errorItem]}>
              <Icon 
                name={entry.sessionData.success ? 'check-circle' : 'error'} 
                size={20} 
                color={entry.sessionData.success ? theme.colors.success : theme.colors.error} 
              />
              <Text style={styles.sessionLabel}>Status</Text>
              <Text style={[
                styles.sessionValue,
                { color: entry.sessionData.success ? theme.colors.success : theme.colors.error }
              ]}>
                {entry.sessionData.success ? 'Success' : 'Failed'}
              </Text>
            </View>
            <View style={styles.sessionItem}>
              <Icon name="schedule" size={20} color={theme.colors.textSecondary} />
              <Text style={styles.sessionLabel}>Load Time</Text>
              <Text style={styles.sessionValue}>{entry.sessionData.loadTime}ms</Text>
            </View>
            <View style={styles.sessionItem}>
              <Icon name="timer" size={20} color={theme.colors.textSecondary} />
              <Text style={styles.sessionLabel}>Duration</Text>
              <Text style={styles.sessionValue}>{formatDuration(entry.sessionData.duration)}</Text>
            </View>
            {entry.sessionData.errorCount > 0 && (
              <View style={styles.sessionItem}>
                <Icon name="warning" size={20} color={theme.colors.warning} />
                <Text style={styles.sessionLabel}>Errors</Text>
                <Text style={[styles.sessionValue, { color: theme.colors.warning }]}>
                  {entry.sessionData.errorCount}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Proxy Configuration Section */}
        {entry.proxyConfigs.some(config => config.value) && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Proxy Configuration</Text>
            {entry.proxyConfigs.map((config, index) => {
              if (!config.value) return null;
              return (
                <View key={index} style={styles.proxyItem}>
                  <Text style={styles.proxyIndex}>View {index + 1}</Text>
                  <Text style={styles.proxyValue}>{config.value}</Text>
                  <Text style={styles.proxyType}>
                    {config.type === 'preset' ? 'Preset' : 'Custom'}
                  </Text>
                </View>
              );
            })}
          </View>
        )}

        {/* Metadata Section */}
        {(entry.metadata.title || entry.metadata.description) && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Page Information</Text>
            {entry.metadata.title && (
              <View style={styles.metadataItem}>
                <Text style={styles.metadataLabel}>Title</Text>
                <Text style={styles.metadataValue}>{entry.metadata.title}</Text>
              </View>
            )}
            {entry.metadata.description && (
              <View style={styles.metadataItem}>
                <Text style={styles.metadataLabel}>Description</Text>
                <Text style={styles.metadataValue}>{entry.metadata.description}</Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.actionContainer}>
        <TouchableOpacity style={styles.actionButton} onPress={loadEntry}>
          <Icon name="launch" size={20} color={theme.colors.primary} />
          <Text style={styles.actionButtonText}>Load URL</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={shareEntry}>
          <Icon name="share" size={20} color={theme.colors.textSecondary} />
          <Text style={[styles.actionButtonText, { color: theme.colors.textSecondary }]}>
            Share
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={deleteEntry}>
          <Icon name="delete" size={20} color={theme.colors.error} />
          <Text style={[styles.actionButtonText, { color: theme.colors.error }]}>
            Delete
          </Text>
        </TouchableOpacity>
      </View>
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
    padding: theme.spacing.md,
  },
  section: {
    marginBottom: theme.spacing.lg,
  },
  sectionTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  urlContainer: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  urlText: {
    ...theme.typography.body,
    color: theme.colors.primary,
    lineHeight: 22,
  },
  timestampText: {
    ...theme.typography.body,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  timestampDetail: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
  },
  configGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -theme.spacing.xs,
  },
  configItem: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    marginHorizontal: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
    minWidth: '30%',
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  configLabel: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  configValue: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '600',
  },
  sessionGrid: {
    gap: theme.spacing.sm,
  },
  sessionItem: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  successItem: {
    borderColor: theme.colors.success,
    backgroundColor: `${theme.colors.success}10`,
  },
  errorItem: {
    borderColor: theme.colors.error,
    backgroundColor: `${theme.colors.error}10`,
  },
  sessionLabel: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    marginLeft: theme.spacing.sm,
    flex: 1,
  },
  sessionValue: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '600',
  },
  proxyItem: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  proxyIndex: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  proxyValue: {
    ...theme.typography.body,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  proxyType: {
    ...theme.typography.caption,
    color: theme.colors.primary,
  },
  metadataItem: {
    marginBottom: theme.spacing.md,
  },
  metadataLabel: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  metadataValue: {
    ...theme.typography.body,
    color: theme.colors.text,
    lineHeight: 22,
  },
  actionContainer: {
    flexDirection: 'row',
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.sm,
  },
  actionButtonText: {
    ...theme.typography.button,
    color: theme.colors.primary,
    marginLeft: theme.spacing.xs,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xl,
  },
  errorText: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
});

export default HistoryDetailScreen;