import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  RefreshControl,
  Text,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';

import { theme } from '../utils/constants';
import { useAppContext } from '../context/AppContext';
import { HistoryEntry, HistoryFilterOptions } from '../utils/historyTypes';
import { HistoryStackParamList } from '../navigation/HistoryTabStack';

// Import components
import HistorySearchBar from '../components/HistorySearchBar';
import HistoryItem from '../components/HistoryItem';
import HistoryStats from '../components/HistoryStats';
import LoadingIndicator from '../components/LoadingIndicator';

type HistoryListScreenNavigationProp = StackNavigationProp<
  HistoryStackParamList,
  'HistoryList'
>;

const HistoryListScreen: React.FC = () => {
  const navigation = useNavigation<HistoryListScreenNavigationProp>();
  const { getHistoryService, updateURL, updateViewCount, updateProxyConfig, updateDisplayMode, updateAutoReload } = useAppContext();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [filterOptions, setFilterOptions] = useState<Partial<HistoryFilterOptions>>({
    dateRange: 'all',
    successOnly: false,
    sortBy: 'timestamp',
    sortOrder: 'desc',
  });
  const [refreshing, setRefreshing] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const historyService = getHistoryService();

  // Load history data
  const loadHistory = useCallback(async () => {
    try {
      setIsLoading(true);
      const historyData = historyService.getHistory();
      setHistory(historyData);
    } catch (error) {
      console.error('Failed to load history:', error);
      Alert.alert('Error', 'Failed to load browsing history');
    } finally {
      setIsLoading(false);
    }
  }, [historyService]);

  // Refresh history data
  const refreshHistory = useCallback(async () => {
    setRefreshing(true);
    await loadHistory();
    setRefreshing(false);
  }, [loadHistory]);

  // Filter and search history
  const filteredHistory = useMemo(() => {
    return historyService.searchHistory(searchQuery, filterOptions);
  }, [historyService, searchQuery, filterOptions]);

  // Load history entry in Home tab
  const loadHistoryEntry = useCallback((entry: HistoryEntry) => {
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
  }, [updateURL, updateViewCount, updateDisplayMode, updateAutoReload, updateProxyConfig, navigation]);

  // Delete history entry
  const deleteHistoryEntry = useCallback(async (entryId: string) => {
    try {
      await historyService.deleteHistoryEntry(entryId);
      await loadHistory(); // Refresh the list
    } catch (error) {
      console.error('Failed to delete history entry:', error);
      Alert.alert('Error', 'Failed to delete history entry');
    }
  }, [historyService, loadHistory]);

  // Navigate to history detail
  const navigateToDetail = useCallback((entryId: string) => {
    navigation.navigate('HistoryDetail', { entryId });
  }, [navigation]);

  // Clear all history
  const clearAllHistory = useCallback(() => {
    Alert.alert(
      'Clear History',
      'Are you sure you want to clear all browsing history? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            try {
              await historyService.clearHistory({ all: true });
              await loadHistory();
            } catch (error) {
              console.error('Failed to clear history:', error);
              Alert.alert('Error', 'Failed to clear history');
            }
          },
        },
      ]
    );
  }, [historyService, loadHistory]);

  // Set up history listener
  useEffect(() => {
    const unsubscribe = historyService.addListener((updatedHistory: HistoryEntry[]) => {
      setHistory(updatedHistory);
    });

    // Initial load
    loadHistory();

    return unsubscribe;
  }, [historyService, loadHistory]);

  // Force refresh filtered history when history changes
  useEffect(() => {
    // This will trigger filteredHistory recalculation
  }, [history, searchQuery, filterOptions]);

  // Refresh history when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  // Render history item
  const renderHistoryItem = useCallback(({ item }: { item: HistoryEntry }) => (
    <HistoryItem
      entry={item}
      onPress={() => loadHistoryEntry(item)}
      onDelete={() => deleteHistoryEntry(item.id)}
      onViewDetails={() => navigateToDetail(item.id)}
    />
  ), [loadHistoryEntry, deleteHistoryEntry, navigateToDetail]);

  // Render empty state
  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyStateTitle}>No History Found</Text>
      <Text style={styles.emptyStateText}>
        {searchQuery || filterOptions.successOnly || filterOptions.dateRange !== 'all'
          ? 'No history entries match your search criteria.'
          : 'Start browsing to see your history here.'}
      </Text>
    </View>
  );

  // Render list header
  const renderListHeader = () => (
    <View style={styles.headerContainer}>
      <HistorySearchBar
        value={searchQuery}
        onChangeText={setSearchQuery}
        filterOptions={filterOptions}
        onFilterChange={setFilterOptions}
        onClearAll={clearAllHistory}
      />
      {history.length > 0 && (
        <HistoryStats history={history} />
      )}
    </View>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <LoadingIndicator />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={filteredHistory}
        renderItem={renderHistoryItem}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderListHeader}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refreshHistory}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  headerContainer: {
    paddingBottom: theme.spacing.md,
  },
  listContent: {
    flexGrow: 1,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.xxl,
  },
  emptyStateTitle: {
    ...theme.typography.h2,
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: theme.spacing.md,
  },
  emptyStateText: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: 300,
  },
});

export default HistoryListScreen;