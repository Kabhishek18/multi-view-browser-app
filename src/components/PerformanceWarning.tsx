import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme } from '../utils/constants';

interface PerformanceWarningProps {
  type: 'memory' | 'cpu' | 'network' | 'views' | 'general';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  suggestions?: string[];
  onDismiss?: () => void;
  onOptimize?: () => void;
  showOptimizeButton?: boolean;
  style?: any;
}

const PerformanceWarning: React.FC<PerformanceWarningProps> = ({
  type,
  severity,
  message,
  suggestions = [],
  onDismiss,
  onOptimize,
  showOptimizeButton = true,
  style,
}) => {
  // Get colors based on severity
  const getColors = (sev: string) => {
    switch (sev) {
      case 'critical':
        return {
          background: 'rgba(207, 102, 121, 0.1)',
          border: theme.colors.error,
          icon: theme.colors.error,
          text: theme.colors.error,
        };
      case 'high':
        return {
          background: 'rgba(255, 152, 0, 0.1)',
          border: theme.colors.warning,
          icon: theme.colors.warning,
          text: theme.colors.warning,
        };
      case 'medium':
        return {
          background: 'rgba(255, 193, 7, 0.1)',
          border: '#FFC107',
          icon: '#FFC107',
          text: '#FFC107',
        };
      default:
        return {
          background: 'rgba(3, 218, 198, 0.1)',
          border: theme.colors.secondary,
          icon: theme.colors.secondary,
          text: theme.colors.secondary,
        };
    }
  };

  const colors = getColors(severity);

  // Get icon based on type and severity
  const getIcon = (t: string, sev: string) => {
    if (sev === 'critical') return 'error';
    if (sev === 'high') return 'warning';
    
    switch (t) {
      case 'memory':
        return 'memory';
      case 'cpu':
        return 'speed';
      case 'network':
        return 'network-check';
      case 'views':
        return 'view-module';
      default:
        return 'info';
    }
  };

  // Get title based on type and severity
  const getTitle = (t: string, sev: string) => {
    const severityText = sev === 'critical' ? 'Critical' : 
                        sev === 'high' ? 'High' : 
                        sev === 'medium' ? 'Medium' : 'Low';
    
    const typeText = t === 'memory' ? 'Memory Usage' :
                    t === 'cpu' ? 'CPU Usage' :
                    t === 'network' ? 'Network Activity' :
                    t === 'views' ? 'Active Views' : 'Performance';
    
    return `${severityText} ${typeText}`;
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          borderColor: colors.border,
        },
        style,
      ]}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Icon name={getIcon(type, severity)} size={20} color={colors.icon} />
          <Text style={[styles.title, { color: colors.text }]}>
            {getTitle(type, severity)}
          </Text>
        </View>
        {onDismiss && (
          <TouchableOpacity
            style={styles.dismissButton}
            onPress={onDismiss}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Dismiss warning"
            hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
          >
            <Icon name="close" size={18} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Message */}
      <Text style={styles.message}>{message}</Text>

      {/* Suggestions */}
      {suggestions.length > 0 && (
        <View style={styles.suggestionsContainer}>
          <Text style={styles.suggestionsTitle}>Suggestions:</Text>
          {suggestions.map((suggestion, index) => (
            <View key={index} style={styles.suggestionItem}>
              <Icon name="chevron-right" size={14} color={theme.colors.textSecondary} />
              <Text style={styles.suggestionText}>{suggestion}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Actions */}
      {(showOptimizeButton && onOptimize) && (
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.optimizeButton, { borderColor: colors.border }]}
            onPress={onOptimize}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Apply optimization"
          >
            <Icon name="tune" size={16} color={colors.icon} />
            <Text style={[styles.optimizeButtonText, { color: colors.text }]}>
              Optimize
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginVertical: theme.spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    flex: 1,
  },
  title: {
    ...theme.typography.h4,
    fontWeight: '600',
  },
  dismissButton: {
    padding: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
  },
  message: {
    ...theme.typography.bodySmall,
    color: theme.colors.text,
    lineHeight: 20,
    marginBottom: theme.spacing.sm,
  },
  suggestionsContainer: {
    marginBottom: theme.spacing.sm,
  },
  suggestionsTitle: {
    ...theme.typography.bodySmall,
    color: theme.colors.text,
    fontWeight: '600',
    marginBottom: theme.spacing.xs,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.xs,
    paddingLeft: theme.spacing.sm,
  },
  suggestionText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    flex: 1,
    lineHeight: 16,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: theme.spacing.sm,
  },
  optimizeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderWidth: 1,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: 'transparent',
  },
  optimizeButtonText: {
    ...theme.typography.button,
    fontSize: 14,
  },
});

export default PerformanceWarning;