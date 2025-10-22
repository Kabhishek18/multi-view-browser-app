import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme } from '../utils/constants';

interface PerformanceRecommendation {
  id: string;
  type: 'memory' | 'performance' | 'network' | 'tab-usage';
  priority: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  action: string;
  impact: string;
  timestamp: number;
  tabSpecific?: string;
  autoApplicable?: boolean;
  applied?: boolean;
}

interface PerformanceRecommendationsProps {
  recommendations: PerformanceRecommendation[];
  onApplyRecommendation: (recommendationId: string) => void;
  onApplyAllRecommendations?: () => void;
  onDismissRecommendation?: (recommendationId: string) => void;
  autoApplyEnabled?: boolean;
  onToggleAutoApply?: (enabled: boolean) => void;
}

export const PerformanceRecommendations: React.FC<PerformanceRecommendationsProps> = ({
  recommendations,
  onApplyRecommendation,
  onApplyAllRecommendations,
  onDismissRecommendation,
  autoApplyEnabled = false,
  onToggleAutoApply,
}) => {
  // Sort recommendations by priority and timestamp
  const sortedRecommendations = [...recommendations].sort((a, b) => {
    const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
    const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
    if (priorityDiff !== 0) return priorityDiff;
    return b.timestamp - a.timestamp;
  });

  // Get priority color and icon
  const getPriorityInfo = (priority: string) => {
    switch (priority) {
      case 'critical':
        return { 
          color: theme.colors.error, 
          icon: 'error',
          backgroundColor: theme.colors.error + '20',
          borderColor: theme.colors.error + '40',
        };
      case 'high':
        return { 
          color: theme.colors.warning, 
          icon: 'warning',
          backgroundColor: theme.colors.warning + '20',
          borderColor: theme.colors.warning + '40',
        };
      case 'medium':
        return { 
          color: '#FFC107', 
          icon: 'info',
          backgroundColor: '#FFC107' + '20',
          borderColor: '#FFC107' + '40',
        };
      case 'low':
        return { 
          color: theme.colors.textSecondary, 
          icon: 'lightbulb-outline',
          backgroundColor: theme.colors.surfaceVariant,
          borderColor: theme.colors.border,
        };
      default:
        return { 
          color: theme.colors.textSecondary, 
          icon: 'help-outline',
          backgroundColor: theme.colors.surfaceVariant,
          borderColor: theme.colors.border,
        };
    }
  };

  // Get type icon
  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'memory':
        return 'memory';
      case 'performance':
        return 'speed';
      case 'network':
        return 'network-check';
      case 'tab-usage':
        return 'tab';
      default:
        return 'tune';
    }
  };

  // Handle apply recommendation
  const handleApplyRecommendation = (recommendation: PerformanceRecommendation) => {
    if (recommendation.applied) return;
    
    const priorityInfo = getPriorityInfo(recommendation.priority);
    
    Alert.alert(
      'Apply Recommendation',
      `${recommendation.message}\n\nImpact: ${recommendation.impact}\n\nDo you want to apply this recommendation?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Apply',
          style: recommendation.priority === 'critical' ? 'destructive' : 'default',
          onPress: () => onApplyRecommendation(recommendation.id),
        },
      ]
    );
  };

  // Handle dismiss recommendation
  const handleDismissRecommendation = (recommendation: PerformanceRecommendation) => {
    Alert.alert(
      'Dismiss Recommendation',
      `Are you sure you want to dismiss this recommendation?\n\n${recommendation.message}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Dismiss',
          style: 'destructive',
          onPress: () => onDismissRecommendation?.(recommendation.id),
        },
      ]
    );
  };

  // Handle apply all recommendations
  const handleApplyAllRecommendations = () => {
    const applicableCount = recommendations.filter(r => !r.applied && r.autoApplicable !== false).length;
    
    if (applicableCount === 0) return;
    
    Alert.alert(
      'Apply All Recommendations',
      `This will apply ${applicableCount} recommendations. Some may temporarily affect app performance. Continue?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Apply All',
          style: 'default',
          onPress: () => onApplyAllRecommendations?.(),
        },
      ]
    );
  };

  // Format timestamp
  const formatTimestamp = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return `${Math.floor(diff / 86400000)}d ago`;
  };

  // Render recommendation item
  const renderRecommendationItem = (recommendation: PerformanceRecommendation) => {
    const priorityInfo = getPriorityInfo(recommendation.priority);
    const typeIcon = getTypeIcon(recommendation.type);
    const isApplied = recommendation.applied;
    
    return (
      <View
        key={recommendation.id}
        style={[
          styles.recommendationItem,
          {
            backgroundColor: isApplied ? theme.colors.surfaceVariant : priorityInfo.backgroundColor,
            borderColor: isApplied ? theme.colors.success : priorityInfo.borderColor,
            opacity: isApplied ? 0.7 : 1,
          },
        ]}
      >
        <View style={styles.recommendationHeader}>
          <View style={styles.recommendationIcons}>
            <Icon name={typeIcon} size={16} color={theme.colors.textSecondary} />
            <Icon name={priorityInfo.icon} size={16} color={priorityInfo.color} />
          </View>
          
          <View style={styles.recommendationMeta}>
            <View style={[styles.priorityBadge, { backgroundColor: priorityInfo.color }]}>
              <Text style={styles.priorityBadgeText}>
                {recommendation.priority.toUpperCase()}
              </Text>
            </View>
            <Text style={styles.recommendationTime}>
              {formatTimestamp(recommendation.timestamp)}
            </Text>
          </View>
        </View>
        
        <View style={styles.recommendationContent}>
          <Text style={styles.recommendationMessage}>
            {recommendation.message}
          </Text>
          
          {recommendation.tabSpecific && (
            <View style={styles.tabSpecific}>
              <Icon name="tab" size={12} color={theme.colors.primary} />
              <Text style={styles.tabSpecificText}>
                {recommendation.tabSpecific} tab
              </Text>
            </View>
          )}
          
          <Text style={styles.recommendationImpact}>
            Impact: {recommendation.impact}
          </Text>
        </View>
        
        <View style={styles.recommendationFooter}>
          {isApplied ? (
            <View style={styles.appliedInfo}>
              <Icon name="check-circle" size={16} color={theme.colors.success} />
              <Text style={styles.appliedText}>Applied</Text>
            </View>
          ) : (
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => handleApplyRecommendation(recommendation)}
                activeOpacity={0.7}
              >
                <Icon name="play-arrow" size={16} color={theme.colors.primary} />
                <Text style={styles.actionText}>Apply</Text>
              </TouchableOpacity>
              
              {onDismissRecommendation && (
                <TouchableOpacity
                  style={styles.dismissButton}
                  onPress={() => handleDismissRecommendation(recommendation)}
                  activeOpacity={0.7}
                >
                  <Icon name="close" size={16} color={theme.colors.textSecondary} />
                  <Text style={styles.dismissText}>Dismiss</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </View>
    );
  };

  // Group recommendations by priority for better organization
  const groupedRecommendations = sortedRecommendations.reduce((groups, rec) => {
    if (!groups[rec.priority]) groups[rec.priority] = [];
    groups[rec.priority].push(rec);
    return groups;
  }, {} as Record<string, PerformanceRecommendation[]>);

  if (sortedRecommendations.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Performance Recommendations</Text>
        <View style={styles.noRecommendationsContainer}>
          <Icon name="check-circle" size={48} color={theme.colors.success} />
          <Text style={styles.noRecommendationsText}>
            No recommendations at this time
          </Text>
          <Text style={styles.noRecommendationsSubtext}>
            Your app is performing well! Recommendations will appear here when optimizations are available.
          </Text>
        </View>
      </View>
    );
  }

  const activeRecommendations = sortedRecommendations.filter(r => !r.applied);
  const applicableRecommendations = activeRecommendations.filter(r => r.autoApplicable !== false);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Performance Recommendations</Text>
        <View style={styles.headerActions}>
          <View style={styles.recommendationCount}>
            <Text style={styles.recommendationCountText}>
              {activeRecommendations.length} active
            </Text>
          </View>
          
          {applicableRecommendations.length > 1 && onApplyAllRecommendations && (
            <TouchableOpacity
              style={styles.applyAllButton}
              onPress={handleApplyAllRecommendations}
              activeOpacity={0.7}
            >
              <Icon name="done-all" size={16} color={theme.colors.primary} />
              <Text style={styles.applyAllText}>Apply All</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Auto-apply toggle */}
      {onToggleAutoApply && (
        <View style={styles.autoApplySection}>
          <TouchableOpacity
            style={styles.autoApplyToggle}
            onPress={() => onToggleAutoApply(!autoApplyEnabled)}
            activeOpacity={0.7}
          >
            <Icon 
              name={autoApplyEnabled ? 'toggle-on' : 'toggle-off'} 
              size={20} 
              color={autoApplyEnabled ? theme.colors.primary : theme.colors.textSecondary} 
            />
            <Text style={styles.autoApplyText}>
              Auto-apply safe recommendations
            </Text>
          </TouchableOpacity>
        </View>
      )}
      
      {/* Critical and High Priority First */}
      {['critical', 'high', 'medium', 'low'].map(priority => {
        const recs = groupedRecommendations[priority];
        if (!recs || recs.length === 0) return null;
        
        return (
          <View key={priority} style={styles.priorityGroup}>
            {priority === 'critical' || priority === 'high' ? (
              <View style={styles.priorityHeader}>
                <Icon 
                  name={priority === 'critical' ? 'error' : 'warning'} 
                  size={16} 
                  color={priority === 'critical' ? theme.colors.error : theme.colors.warning} 
                />
                <Text style={[
                  styles.priorityHeaderText,
                  { color: priority === 'critical' ? theme.colors.error : theme.colors.warning }
                ]}>
                  {priority.charAt(0).toUpperCase() + priority.slice(1)} Priority ({recs.length})
                </Text>
              </View>
            ) : null}
            
            <View style={styles.recommendationsList}>
              {recs.map(renderRecommendationItem)}
            </View>
          </View>
        );
      })}
      
      {/* Summary */}
      <View style={styles.summary}>
        <Text style={styles.summaryText}>
          Applying these recommendations can improve app performance and user experience.
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  title: {
    ...theme.typography.h3,
    color: theme.colors.text,
  },
  recommendationCount: {
    backgroundColor: theme.colors.primary + '20',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
  },
  recommendationCountText: {
    ...theme.typography.caption,
    color: theme.colors.primary,
    fontWeight: '600',
  },
  priorityGroup: {
    marginBottom: theme.spacing.md,
  },
  priorityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  priorityHeaderText: {
    ...theme.typography.body,
    fontWeight: '600',
  },
  recommendationsList: {
    gap: theme.spacing.sm,
  },
  recommendationItem: {
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.sm,
    borderWidth: 1,
  },
  recommendationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  recommendationIcons: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
  },
  recommendationMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  priorityBadge: {
    paddingHorizontal: theme.spacing.xs,
    paddingVertical: 2,
    borderRadius: theme.borderRadius.xs,
  },
  priorityBadgeText: {
    ...theme.typography.caption,
    color: theme.colors.text,
    fontSize: 10,
    fontWeight: '700',
  },
  recommendationTime: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontSize: 10,
  },
  recommendationContent: {
    marginBottom: theme.spacing.sm,
  },
  recommendationMessage: {
    ...theme.typography.body,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
    lineHeight: 20,
  },
  tabSpecific: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.xs,
  },
  tabSpecificText: {
    ...theme.typography.caption,
    color: theme.colors.primary,
    fontWeight: '600',
  },
  recommendationImpact: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontStyle: 'italic',
    lineHeight: 16,
  },
  recommendationFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  actionText: {
    ...theme.typography.caption,
    color: theme.colors.primary,
    fontWeight: '600',
  },
  summary: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  summaryText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  noRecommendationsContainer: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xl,
  },
  noRecommendationsText: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.md,
    textAlign: 'center',
  },
  noRecommendationsSubtext: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
    textAlign: 'center',
    lineHeight: 18,
  },
  applyAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    backgroundColor: theme.colors.primary + '20',
    borderRadius: theme.borderRadius.sm,
  },
  applyAllText: {
    ...theme.typography.caption,
    color: theme.colors.primary,
    fontWeight: '600',
  },
  autoApplySection: {
    marginBottom: theme.spacing.md,
    paddingBottom: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  autoApplyToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  autoApplyText: {
    ...theme.typography.body,
    color: theme.colors.text,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    backgroundColor: theme.colors.primary + '20',
    borderRadius: theme.borderRadius.sm,
  },
  dismissButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.sm,
  },
  dismissText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontWeight: '600',
  },
  appliedInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  appliedText: {
    ...theme.typography.caption,
    color: theme.colors.success,
    fontWeight: '600',
  },
});