import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme } from '../utils/constants';
import { useDisplayModeManagement } from '../context/AppContext';

interface DisplayModeToggleProps {
  showDescription?: boolean;
  showIcons?: boolean;
}

const DisplayModeToggle: React.FC<DisplayModeToggleProps> = ({
  showDescription = true,
  showIcons = true,
}) => {
  const { displayMode, updateDisplayMode } = useDisplayModeManagement();

  const handleToggle = (value: boolean) => {
    const newMode = value ? 'desktop' : 'mobile';
    updateDisplayMode(newMode);
  };

  const isDesktopMode = displayMode === 'desktop';

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          {showIcons && (
            <Icon 
              name={isDesktopMode ? "desktop-windows" : "smartphone"} 
              size={20} 
              color={theme.colors.primary} 
            />
          )}
          <Text style={styles.title}>Display Mode</Text>
        </View>
        <View style={styles.toggleContainer}>
          <Text style={[styles.modeLabel, !isDesktopMode && styles.activeModeLabel]}>
            Mobile
          </Text>
          <Switch
            value={isDesktopMode}
            onValueChange={handleToggle}
            trackColor={{
              false: theme.colors.border,
              true: theme.colors.primary,
            }}
            thumbColor={isDesktopMode ? theme.colors.text : theme.colors.textSecondary}
            ios_backgroundColor={theme.colors.border}
            style={styles.switch}
            accessibilityLabel={`Switch to ${isDesktopMode ? 'mobile' : 'desktop'} mode`}
            accessibilityRole="switch"
          />
          <Text style={[styles.modeLabel, isDesktopMode && styles.activeModeLabel]}>
            Desktop
          </Text>
        </View>
      </View>

      {showDescription && (
        <View style={styles.descriptionContainer}>
          <View style={styles.currentModeIndicator}>
            <Icon 
              name="info-outline" 
              size={16} 
              color={theme.colors.textSecondary} 
            />
            <Text style={styles.currentModeText}>
              Current mode: <Text style={styles.currentModeValue}>{displayMode}</Text>
            </Text>
          </View>
          
          <Text style={styles.description}>
            {isDesktopMode 
              ? "Websites will display their desktop version with full features and layout."
              : "Websites will display their mobile-optimized version for better touch interaction."
            }
          </Text>
          
          <View style={styles.impactContainer}>
            <Icon 
              name="refresh" 
              size={14} 
              color={theme.colors.warning} 
            />
            <Text style={styles.impactText}>
              Changing display mode will automatically reload all WebViews
            </Text>
          </View>
        </View>
      )}

      {/* Visual mode indicators */}
      <View style={styles.modeIndicators}>
        <View style={[styles.modeIndicator, !isDesktopMode && styles.activeModeIndicator]}>
          <Icon name="smartphone" size={24} color={!isDesktopMode ? theme.colors.primary : theme.colors.textSecondary} />
          <Text style={[styles.indicatorLabel, !isDesktopMode && styles.activeIndicatorLabel]}>
            Mobile View
          </Text>
          <Text style={styles.indicatorDescription}>
            Touch-optimized layout
          </Text>
        </View>
        
        <View style={[styles.modeIndicator, isDesktopMode && styles.activeModeIndicator]}>
          <Icon name="desktop-windows" size={24} color={isDesktopMode ? theme.colors.primary : theme.colors.textSecondary} />
          <Text style={[styles.indicatorLabel, isDesktopMode && styles.activeIndicatorLabel]}>
            Desktop View
          </Text>
          <Text style={styles.indicatorDescription}>
            Full-featured layout
          </Text>
        </View>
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
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  title: {
    ...theme.typography.h3,
    color: theme.colors.text,
  },
  toggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  modeLabel: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
    fontWeight: '500',
  },
  activeModeLabel: {
    color: theme.colors.primary,
    fontWeight: '600',
  },
  switch: {
    transform: [{ scaleX: 1.1 }, { scaleY: 1.1 }],
  },
  descriptionContainer: {
    marginBottom: theme.spacing.md,
    padding: theme.spacing.sm,
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.sm,
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.primary,
  },
  currentModeIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.xs,
  },
  currentModeText: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
  },
  currentModeValue: {
    color: theme.colors.primary,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  description: {
    ...theme.typography.bodySmall,
    color: theme.colors.text,
    lineHeight: 20,
    marginBottom: theme.spacing.sm,
  },
  impactContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  impactText: {
    ...theme.typography.caption,
    color: theme.colors.warning,
    fontStyle: 'italic',
    flex: 1,
  },
  modeIndicators: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  modeIndicator: {
    flex: 1,
    alignItems: 'center',
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  activeModeIndicator: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.surface,
    ...theme.elevation.low,
  },
  indicatorLabel: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
    fontWeight: '600',
    marginTop: theme.spacing.xs,
    textAlign: 'center',
  },
  activeIndicatorLabel: {
    color: theme.colors.primary,
  },
  indicatorDescription: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: theme.spacing.xs,
  },
});

export default DisplayModeToggle;