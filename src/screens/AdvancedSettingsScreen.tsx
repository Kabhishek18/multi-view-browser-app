import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
} from 'react-native';
import { theme } from '../utils/constants';
import { SettingsSection } from '../components/SettingsSection';
import { ErrorBoundary } from '../components';
import DebugModeSetting from '../components/DebugModeSetting';

const AdvancedSettingsScreen: React.FC = () => {
  return (
    <ErrorBoundary>
      <SafeAreaView style={styles.container}>
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <SettingsSection 
            title="Debug & Development" 
            icon="bug-report"
            description="Advanced debugging and development features"
          >
            <DebugModeSetting />
          </SettingsSection>

          <SettingsSection 
            title="App Information" 
            icon="info"
            description="Version and build information"
          >
            <View style={styles.infoContainer}>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>App Version:</Text>
                <Text style={styles.infoValue}>1.0.0</Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Build Number:</Text>
                <Text style={styles.infoValue}>1</Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>React Native:</Text>
                <Text style={styles.infoValue}>0.72.0</Text>
              </View>
            </View>
          </SettingsSection>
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
  content: {
    flex: 1,
    paddingHorizontal: theme.spacing.md,
  },
  infoContainer: {
    marginVertical: theme.spacing.sm,
  },
  infoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  infoLabel: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
  infoValue: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '500',
  },
});

export default AdvancedSettingsScreen;