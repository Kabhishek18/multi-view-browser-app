import React, { useState } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

import { theme } from '../utils/constants';
import { HistoryFilterOptions } from '../utils/historyTypes';

interface HistorySearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  filterOptions: Partial<HistoryFilterOptions>;
  onFilterChange: (filters: Partial<HistoryFilterOptions>) => void;
  onClearAll: () => void;
}

const HistorySearchBar: React.FC<HistorySearchBarProps> = ({
  value,
  onChangeText,
  filterOptions,
  onFilterChange,
  onClearAll,
}) => {
  const [showFilters, setShowFilters] = useState(false);

  // Check if any filters are active
  const hasActiveFilters = 
    filterOptions.dateRange !== 'all' ||
    filterOptions.successOnly ||
    filterOptions.sortBy !== 'timestamp' ||
    filterOptions.sortOrder !== 'desc';

  // Clear search and filters
  const clearSearch = () => {
    onChangeText('');
    onFilterChange({
      dateRange: 'all',
      successOnly: false,
      sortBy: 'timestamp',
      sortOrder: 'desc',
    });
  };

  // Filter options
  const dateRangeOptions = [
    { value: 'all', label: 'All Time' },
    { value: 'today', label: 'Today' },
    { value: 'week', label: 'This Week' },
    { value: 'month', label: 'This Month' },
  ];

  const sortOptions = [
    { value: 'timestamp', label: 'Date' },
    { value: 'url', label: 'URL' },
    { value: 'duration', label: 'Duration' },
    { value: 'loadTime', label: 'Load Time' },
  ];

  const sortOrderOptions = [
    { value: 'desc', label: 'Descending' },
    { value: 'asc', label: 'Ascending' },
  ];

  return (
    <View style={styles.container}>
      {/* Search Input */}
      <View style={styles.searchContainer}>
        <Icon name="search" size={20} color={theme.colors.textSecondary} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search history..."
          placeholderTextColor={theme.colors.textSecondary}
          value={value}
          onChangeText={onChangeText}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {(value || hasActiveFilters) && (
          <TouchableOpacity onPress={clearSearch} style={styles.clearButton}>
            <Icon name="clear" size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Action Buttons */}
      <View style={styles.actionContainer}>
        <TouchableOpacity
          style={[styles.actionButton, hasActiveFilters && styles.activeFilterButton]}
          onPress={() => setShowFilters(true)}
        >
          <Icon 
            name="filter-list" 
            size={20} 
            color={hasActiveFilters ? theme.colors.primary : theme.colors.textSecondary} 
          />
          <Text style={[
            styles.actionButtonText,
            hasActiveFilters && { color: theme.colors.primary }
          ]}>
            Filter
          </Text>
          {hasActiveFilters && <View style={styles.filterIndicator} />}
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} onPress={onClearAll}>
          <Icon name="delete-sweep" size={20} color={theme.colors.error} />
          <Text style={[styles.actionButtonText, { color: theme.colors.error }]}>
            Clear All
          </Text>
        </TouchableOpacity>
      </View>

      {/* Filter Modal */}
      <Modal
        visible={showFilters}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowFilters(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Filter History</Text>
            <TouchableOpacity onPress={() => setShowFilters(false)}>
              <Icon name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
            {/* Date Range Filter */}
            <View style={styles.filterSection}>
              <Text style={styles.filterSectionTitle}>Date Range</Text>
              {dateRangeOptions.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.filterOption,
                    filterOptions.dateRange === option.value && styles.selectedFilterOption
                  ]}
                  onPress={() => onFilterChange({ ...filterOptions, dateRange: option.value as any })}
                >
                  <Text style={[
                    styles.filterOptionText,
                    filterOptions.dateRange === option.value && styles.selectedFilterOptionText
                  ]}>
                    {option.label}
                  </Text>
                  {filterOptions.dateRange === option.value && (
                    <Icon name="check" size={20} color={theme.colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </View>

            {/* Success Filter */}
            <View style={styles.filterSection}>
              <Text style={styles.filterSectionTitle}>Status</Text>
              <TouchableOpacity
                style={[
                  styles.filterOption,
                  filterOptions.successOnly && styles.selectedFilterOption
                ]}
                onPress={() => onFilterChange({ ...filterOptions, successOnly: !filterOptions.successOnly })}
              >
                <Text style={[
                  styles.filterOptionText,
                  filterOptions.successOnly && styles.selectedFilterOptionText
                ]}>
                  Show only successful loads
                </Text>
                {filterOptions.successOnly && (
                  <Icon name="check" size={20} color={theme.colors.primary} />
                )}
              </TouchableOpacity>
            </View>

            {/* Sort By Filter */}
            <View style={styles.filterSection}>
              <Text style={styles.filterSectionTitle}>Sort By</Text>
              {sortOptions.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.filterOption,
                    filterOptions.sortBy === option.value && styles.selectedFilterOption
                  ]}
                  onPress={() => onFilterChange({ ...filterOptions, sortBy: option.value as any })}
                >
                  <Text style={[
                    styles.filterOptionText,
                    filterOptions.sortBy === option.value && styles.selectedFilterOptionText
                  ]}>
                    {option.label}
                  </Text>
                  {filterOptions.sortBy === option.value && (
                    <Icon name="check" size={20} color={theme.colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </View>

            {/* Sort Order Filter */}
            <View style={styles.filterSection}>
              <Text style={styles.filterSectionTitle}>Sort Order</Text>
              {sortOrderOptions.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.filterOption,
                    filterOptions.sortOrder === option.value && styles.selectedFilterOption
                  ]}
                  onPress={() => onFilterChange({ ...filterOptions, sortOrder: option.value as any })}
                >
                  <Text style={[
                    styles.filterOptionText,
                    filterOptions.sortOrder === option.value && styles.selectedFilterOptionText
                  ]}>
                    {option.label}
                  </Text>
                  {filterOptions.sortOrder === option.value && (
                    <Icon name="check" size={20} color={theme.colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          {/* Modal Actions */}
          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.resetButton}
              onPress={() => {
                onFilterChange({
                  dateRange: 'all',
                  successOnly: false,
                  sortBy: 'timestamp',
                  sortOrder: 'desc',
                });
              }}
            >
              <Text style={styles.resetButtonText}>Reset Filters</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.applyButton}
              onPress={() => setShowFilters(false)}
            >
              <Text style={styles.applyButtonText}>Apply</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: theme.spacing.md,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  searchIcon: {
    marginRight: theme.spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...theme.typography.body,
    color: theme.colors.text,
    paddingVertical: theme.spacing.md,
  },
  clearButton: {
    padding: theme.spacing.xs,
  },
  actionContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    position: 'relative',
  },
  activeFilterButton: {
    borderColor: theme.colors.primary,
    backgroundColor: `${theme.colors.primary}10`,
  },
  actionButtonText: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
    marginLeft: theme.spacing.xs,
  },
  filterIndicator: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.primary,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  modalTitle: {
    ...theme.typography.h2,
    color: theme.colors.text,
  },
  modalContent: {
    flex: 1,
    padding: theme.spacing.md,
  },
  filterSection: {
    marginBottom: theme.spacing.lg,
  },
  filterSectionTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  filterOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.sm,
    marginBottom: theme.spacing.xs,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  selectedFilterOption: {
    borderColor: theme.colors.primary,
    backgroundColor: `${theme.colors.primary}10`,
  },
  filterOptionText: {
    ...theme.typography.body,
    color: theme.colors.text,
  },
  selectedFilterOptionText: {
    color: theme.colors.primary,
    fontWeight: '600',
  },
  modalActions: {
    flexDirection: 'row',
    padding: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    gap: theme.spacing.md,
  },
  resetButton: {
    flex: 1,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
  },
  resetButtonText: {
    ...theme.typography.button,
    color: theme.colors.textSecondary,
  },
  applyButton: {
    flex: 1,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
  },
  applyButtonText: {
    ...theme.typography.button,
    color: theme.colors.background,
  },
});

export default HistorySearchBar;