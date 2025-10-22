import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

import { theme } from '../utils/constants';
import { HistoryEntry } from '../utils/historyTypes';

interface HistoryItemProps {
  entry: HistoryEntry;
  onPress: () => void;
  onDelete: () => void;
  onViewDetails: () => void;
}

const HistoryItem: React.FC<HistoryItemProps> = ({
  entry,
  onPress,
  onDelete,
  onViewDetails,
}) => {
  // Format timestamp
  const formatTimestamp = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    
    const date = new Date(timestamp);
    return date.toLocaleDateString();
  };

  // Format URL for display
  const formatUrl = (url: string) => {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname + urlObj.pathname;
    } catch {
      return url;
    }
  };

  // Get status color
  const getStatusColor = () => {
    if (entry.sessionData.success) {
      return theme.colors.success;
    }
    return theme.colors.error;
  };

  // Get status icon
  const getStatusIcon = () => {
    if (entry.sessionData.success) {
      return 'check-circle';
    }
    return 'error';
  };

  // Handle delete with confirmation
  const handleDelete = () => {
    Alert.alert(
      'Delete Entry',
      'Are you sure you want to delete this history entry?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: onDelete },
      ]
    );
  };

  // Format duration
  const formatDuration = (duration: number) => {
    const seconds = Math.floor(duration / 1000);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    return `${minutes}m ${seconds % 60}s`;
  };

  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.content}>
        {/* Main Content */}
        <View style={styles.mainContent}>
          {/* URL and Title */}
          <View style={styles.urlContainer}>
            <Text style={styles.urlText} numberOfLines={1}>
              {formatUrl(entry.url)}
            </Text>
            {entry.metadata.title && (
              <Text style={styles.titleText} numberOfLines={1}>
                {entry.metadata.title}
              </Text>
            )}
          </View>

          {/* Status and Timestamp */}
          <View style={styles.statusContainer}>
            <View style={styles.statusIndicator}>
              <Icon 
                name={getStatusIcon()} 
                size={16} 
                color={getStatusColor()} 
              />
              <Text style={[styles.statusText, { color: getStatusColor() }]}>
                {entry.sessionData.success ? 'Success' : 'Failed'}
              </Text>
            </View>
            <Text style={styles.timestampText}>
              {formatTimestamp(entry.timestamp)}
            </Text>
          </View>

          {/* Configuration Summary */}
          <View style={styles.configContainer}>
            <View style={styles.configItem}>
              <Icon name="grid-view" size={14} color={theme.colors.textSecondary} />
              <Text style={styles.configText}>{entry.viewCount} views</Text>
            </View>
            <View style={styles.configItem}>
              <Icon 
                name={entry.displayMode === 'mobile' ? 'smartphone' : 'computer'} 
                size={14} 
                color={theme.colors.textSecondary} 
              />
              <Text style={styles.configText}>
                {entry.displayMode === 'mobile' ? 'Mobile' : 'Desktop'}
              </Text>
            </View>
            {entry.autoReloadConfig.enabled && (
              <View style={styles.configItem}>
                <Icon name="refresh" size={14} color={theme.colors.textSecondary} />
                <Text style={styles.configText}>
                  {entry.autoReloadConfig.interval}m
                </Text>
              </View>
            )}
            {entry.proxyConfigs.some(config => config.value) && (
              <View style={styles.configItem}>
                <Icon name="vpn-lock" size={14} color={theme.colors.textSecondary} />
                <Text style={styles.configText}>Proxy</Text>
              </View>
            )}
          </View>

          {/* Performance Metrics */}
          <View style={styles.metricsContainer}>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Load Time</Text>
              <Text style={styles.metricValue}>{entry.sessionData.loadTime}ms</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Duration</Text>
              <Text style={styles.metricValue}>{formatDuration(entry.sessionData.duration)}</Text>
            </View>
            {entry.sessionData.errorCount > 0 && (
              <View style={styles.metricItem}>
                <Text style={styles.metricLabel}>Errors</Text>
                <Text style={[styles.metricValue, { color: theme.colors.warning }]}>
                  {entry.sessionData.errorCount}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionContainer}>
          <TouchableOpacity 
            style={styles.actionButton} 
            onPress={onViewDetails}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Icon name="info-outline" size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.actionButton} 
            onPress={handleDelete}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Icon name="delete-outline" size={20} color={theme.colors.error} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Left Border Indicator */}
      <View style={[styles.statusBorder, { backgroundColor: getStatusColor() }]} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.surface,
    marginHorizontal: theme.spacing.md,
    marginVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    position: 'relative',
    overflow: 'hidden',
    ...theme.elevation.low,
  },
  content: {
    flexDirection: 'row',
    padding: theme.spacing.md,
  },
  mainContent: {
    flex: 1,
    marginRight: theme.spacing.sm,
  },
  urlContainer: {
    marginBottom: theme.spacing.sm,
  },
  urlText: {
    ...theme.typography.body,
    color: theme.colors.primary,
    fontWeight: '600',
    marginBottom: theme.spacing.xs,
  },
  titleText: {
    ...theme.typography.bodySmall,
    color: theme.colors.text,
    lineHeight: 18,
  },
  statusContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    ...theme.typography.caption,
    marginLeft: theme.spacing.xs,
    fontWeight: '600',
  },
  timestampText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  configContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  configItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  configText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginLeft: theme.spacing.xs,
  },
  metricsContainer: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  metricItem: {
    alignItems: 'center',
  },
  metricLabel: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  metricValue: {
    ...theme.typography.caption,
    color: theme.colors.text,
    fontWeight: '600',
  },
  actionContainer: {
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingLeft: theme.spacing.sm,
  },
  actionButton: {
    padding: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  statusBorder: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
});

export default HistoryItem;