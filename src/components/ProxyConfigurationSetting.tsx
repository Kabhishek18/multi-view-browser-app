import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme } from '../utils/constants';
import { useAppState } from '../context/AppContext';

interface ProxyConfigurationSettingProps {
  onNavigateToDetails?: () => void;
}

const ProxyConfigurationSetting: React.FC<ProxyConfigurationSettingProps> = ({
  onNavigateToDetails,
}) => {
  const appState = useAppState();
  
  const activeProxies = appState.proxyConfigs.filter(p => p.value.trim().length > 0);
  const hasProxies = activeProxies.length > 0;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>Proxy Configuration</Text>
          <Text style={styles.subtitle}>
            Configure proxy servers for network requests
          </Text>
        </View>
        {onNavigateToDetails && (
          <TouchableOpacity
            style={styles.detailsButton}
            onPress={onNavigateToDetails}
            accessibilityLabel="Open proxy settings"
            accessibilityRole="button"
          >
            <Icon name="chevron-right" size={24} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>
      
      <View style={styles.statusContainer}>
        <View style={styles.statusItem}>
          <Icon 
            name={hasProxies ? "check-circle" : "radio-button-unchecked"} 
            size={20} 
            color={hasProxies ? theme.colors.success : theme.colors.textSecondary} 
          />
          <Text style={[
            styles.statusText,
            hasProxies && styles.statusTextActive
          ]}>
            {hasProxies ? `${activeProxies.length} proxy(ies) configured` : 'No proxies configured'}
          </Text>
        </View>
        
        {hasProxies && (
          <View style={styles.proxyList}>
            {activeProxies.slice(0, 2).map((proxy, index) => (
              <View key={index} style={styles.proxyItem}>
                <Icon name="vpn-lock" size={16} color={theme.colors.primary} />
                <Text style={styles.proxyText} numberOfLines={1}>
                  {proxy.value}
                </Text>
              </View>
            ))}
            {activeProxies.length > 2 && (
              <Text style={styles.moreText}>
                +{activeProxies.length - 2} more
              </Text>
            )}
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: theme.spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },
  titleContainer: {
    flex: 1,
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
  detailsButton: {
    padding: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
  },
  statusContainer: {
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  statusText: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    marginLeft: theme.spacing.sm,
  },
  statusTextActive: {
    color: theme.colors.text,
    fontWeight: '500',
  },
  proxyList: {
    marginTop: theme.spacing.sm,
  },
  proxyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  proxyText: {
    ...theme.typography.bodySmall,
    color: theme.colors.text,
    marginLeft: theme.spacing.sm,
    flex: 1,
  },
  moreText: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
    fontStyle: 'italic',
    marginTop: theme.spacing.xs,
  },
});

export default ProxyConfigurationSetting;