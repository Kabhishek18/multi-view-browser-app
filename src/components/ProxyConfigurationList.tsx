import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme } from '../utils/constants';
import { useProxyManagement, useViewCountManagement } from '../context/AppContext';
import ProxyInput from './ProxyInput';
import { ProxyConfig } from '../utils/types';

interface ProxyConfigurationListProps {
  showDisclaimer?: boolean;
}

const ProxyConfigurationList: React.FC<ProxyConfigurationListProps> = ({
  showDisclaimer = true,
}) => {
  const { viewCount } = useViewCountManagement();
  const { proxyConfigs, updateProxyConfig } = useProxyManagement();

  const handleProxyChange = (index: number, config: ProxyConfig) => {
    updateProxyConfig(index, config);
  };

  // Generate array of proxy input fields based on view count
  const proxyInputs = Array.from({ length: viewCount }, (_, index) => (
    <ProxyInput
      key={index}
      index={index}
      value={proxyConfigs[index] || { type: 'custom', value: '' }}
      onValueChange={handleProxyChange}
      showPerformanceIndicator={true}
    />
  ));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Icon name="vpn-lock" size={24} color={theme.colors.primary} />
          <Text style={styles.title}>Proxy Configuration</Text>
        </View>
        <Text style={styles.subtitle}>
          Configure proxy servers for each view ({viewCount} view{viewCount !== 1 ? 's' : ''})
        </Text>
      </View>

      <ScrollView 
        style={styles.inputList}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled={true}
      >
        {proxyInputs}
      </ScrollView>

      {showDisclaimer && (
        <View style={styles.disclaimerContainer}>
          <View style={styles.disclaimerHeader}>
            <Icon name="warning" size={20} color={theme.colors.warning} />
            <Text style={styles.disclaimerTitle}>Important Notice</Text>
          </View>
          <Text style={styles.disclaimerText}>
            Proxy functionality may be limited on mobile devices due to iOS and Android security restrictions. 
            Some proxy configurations may not work as expected in WebView components.
          </Text>
          <View style={styles.disclaimerList}>
            <View style={styles.disclaimerItem}>
              <Icon name="public" size={14} color={theme.colors.textSecondary} />
              <Text style={styles.disclaimerItemText}>Choose from 5 pre-configured proxy locations</Text>
            </View>
            <View style={styles.disclaimerItem}>
              <Icon name="edit" size={14} color={theme.colors.textSecondary} />
              <Text style={styles.disclaimerItemText}>Or enter custom proxy: http://proxy.example.com:8080</Text>
            </View>
            <View style={styles.disclaimerItem}>
              <Icon name="security" size={14} color={theme.colors.textSecondary} />
              <Text style={styles.disclaimerItemText}>HTTPS proxies provide better security</Text>
            </View>
            <View style={styles.disclaimerItem}>
              <Icon name="signal-wifi-4-bar" size={14} color={theme.colors.textSecondary} />
              <Text style={styles.disclaimerItemText}>Performance indicators show connection quality</Text>
            </View>
            <View style={styles.disclaimerItem}>
              <Icon name="clear" size={14} color={theme.colors.textSecondary} />
              <Text style={styles.disclaimerItemText}>Select "Custom Proxy" and leave empty for direct connection</Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    marginBottom: theme.spacing.md,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
    gap: theme.spacing.sm,
  },
  title: {
    ...theme.typography.h2,
    color: theme.colors.text,
  },
  subtitle: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
  inputList: {
    flex: 1,
    maxHeight: 300, // Limit height to prevent excessive scrolling
  },
  disclaimerContainer: {
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginTop: theme.spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.warning,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    ...theme.elevation.low,
  },
  disclaimerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
    gap: theme.spacing.xs,
  },
  disclaimerTitle: {
    ...theme.typography.body,
    color: theme.colors.warning,
    fontWeight: '600',
  },
  disclaimerText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    lineHeight: 18,
    marginBottom: theme.spacing.sm,
  },
  disclaimerList: {
    gap: theme.spacing.xs,
  },
  disclaimerItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.xs,
  },
  disclaimerItemText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    lineHeight: 16,
    flex: 1,
  },
});

export default ProxyConfigurationList;