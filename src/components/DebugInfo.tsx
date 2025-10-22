import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../utils/constants';
import { useAppState } from '../context/AppContext';

interface DebugInfoProps {
  visible?: boolean;
}

const DebugInfo: React.FC<DebugInfoProps> = ({ visible = __DEV__ }) => {
  const state = useAppState();

  if (!visible) return null;

  const activeErrors = state.errors.filter((error, index) => 
    error && error.trim().length > 0 && index < state.viewCount
  );

  const loadingViews = state.isLoading.filter((loading, index) => 
    loading && index < state.viewCount
  ).length;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🐛 Debug Info</Text>
      <Text style={styles.info}>URL: {state.url || 'None'}</Text>
      <Text style={styles.info}>Views: {state.viewCount}</Text>
      <Text style={styles.info}>Loading: {loadingViews}/{state.viewCount}</Text>
      <Text style={styles.info}>Errors: {activeErrors.length}/{state.viewCount}</Text>
      {activeErrors.length > 0 && (
        <Text style={styles.error}>
          Latest Error: {activeErrors[0].substring(0, 50)}...
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.warning,
    padding: theme.spacing.sm,
    margin: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
  },
  title: {
    ...theme.typography.caption,
    color: theme.colors.background,
    fontWeight: 'bold',
    marginBottom: theme.spacing.xs,
  },
  info: {
    ...theme.typography.caption,
    color: theme.colors.background,
    marginBottom: 2,
  },
  error: {
    ...theme.typography.caption,
    color: theme.colors.error,
    backgroundColor: theme.colors.background,
    padding: theme.spacing.xs,
    borderRadius: theme.borderRadius.xs,
    marginTop: theme.spacing.xs,
  },
});

export default DebugInfo;