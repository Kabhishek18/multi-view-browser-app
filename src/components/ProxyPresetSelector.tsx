import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  FlatList,
  Pressable,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme, PROXY_PRESETS } from '../utils/constants';
import { ProxyConfig } from '../utils/types';

interface ProxyPresetSelectorProps {
  value: ProxyConfig;
  onValueChange: (config: ProxyConfig) => void;
  index: number;
}

interface PresetOption {
  id: string;
  name: string;
  value: string;
  description: string;
}

const ProxyPresetSelector: React.FC<ProxyPresetSelectorProps> = ({
  value,
  onValueChange,
  index,
}) => {
  const [isModalVisible, setIsModalVisible] = useState(false);

  // Add custom option to the preset list
  const presetOptions: PresetOption[] = [
    {
      id: 'custom',
      name: 'Custom Proxy',
      value: '',
      description: 'Enter your own proxy server',
    },
    ...PROXY_PRESETS,
  ];

  const selectedPreset = value.type === 'preset' && value.presetId
    ? PROXY_PRESETS.find(preset => preset.id === value.presetId)
    : null;

  const displayText = value.type === 'preset' && selectedPreset
    ? selectedPreset.name
    : value.type === 'custom' && value.value
    ? 'Custom Proxy'
    : 'Select Proxy';

  const handlePresetSelect = (option: PresetOption) => {
    if (option.id === 'custom') {
      onValueChange({
        type: 'custom',
        value: value.type === 'custom' ? value.value : '',
      });
    } else {
      onValueChange({
        type: 'preset',
        value: option.value,
        presetId: option.id,
      });
    }
    setIsModalVisible(false);
  };

  const renderPresetOption = ({ item }: { item: PresetOption }) => {
    const isSelected = value.type === 'preset' && value.presetId === item.id ||
                      value.type === 'custom' && item.id === 'custom';

    return (
      <TouchableOpacity
        style={[
          styles.optionItem,
          isSelected && styles.optionItemSelected,
        ]}
        onPress={() => handlePresetSelect(item)}
        activeOpacity={0.7}
      >
        <View style={styles.optionContent}>
          <View style={styles.optionHeader}>
            <Text style={[
              styles.optionName,
              isSelected && styles.optionNameSelected,
            ]}>
              {item.name}
            </Text>
            {isSelected && (
              <Icon
                name="check-circle"
                size={20}
                color={theme.colors.primary}
              />
            )}
          </View>
          <Text style={[
            styles.optionDescription,
            isSelected && styles.optionDescriptionSelected,
          ]}>
            {item.description}
          </Text>
          {item.id !== 'custom' && (
            <Text style={styles.optionValue}>
              {item.value}
            </Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[
          styles.selector,
          value.type === 'preset' && styles.selectorSelected,
        ]}
        onPress={() => setIsModalVisible(true)}
        activeOpacity={0.7}
        accessibilityLabel={`Proxy preset selector for view ${index + 1}`}
        accessibilityHint="Tap to select a proxy preset or custom option"
        accessibilityRole="button"
      >
        <View style={styles.selectorContent}>
          <Icon
            name={value.type === 'preset' ? 'public' : 'settings'}
            size={20}
            color={value.type === 'preset' ? theme.colors.primary : theme.colors.textSecondary}
            style={styles.selectorIcon}
          />
          <View style={styles.selectorText}>
            <Text style={[
              styles.selectorTitle,
              value.type === 'preset' && styles.selectorTitleSelected,
            ]}>
              {displayText}
            </Text>
            {selectedPreset && (
              <Text style={styles.selectorSubtitle}>
                {selectedPreset.description}
              </Text>
            )}
          </View>
          <Icon
            name="expand-more"
            size={24}
            color={theme.colors.textSecondary}
          />
        </View>
      </TouchableOpacity>

      <Modal
        visible={isModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsModalVisible(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setIsModalVisible(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Select Proxy for View {index + 1}
              </Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setIsModalVisible(false)}
                accessibilityLabel="Close proxy selector"
                accessibilityRole="button"
              >
                <Icon name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <FlatList
              data={presetOptions}
              renderItem={renderPresetOption}
              keyExtractor={(item) => item.id}
              style={styles.optionsList}
              showsVerticalScrollIndicator={false}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
            />

            <View style={styles.modalFooter}>
              <Text style={styles.footerText}>
                Proxy functionality may be limited on mobile devices
              </Text>
            </View>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: theme.spacing.sm,
  },
  selector: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    minHeight: 48,
    ...theme.elevation.low,
  },
  selectorSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.surfaceVariant,
    ...theme.elevation.medium,
  },
  selectorContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectorIcon: {
    marginRight: theme.spacing.sm,
  },
  selectorText: {
    flex: 1,
  },
  selectorTitle: {
    ...theme.typography.body,
    color: theme.colors.text,
  },
  selectorTitleSelected: {
    color: theme.colors.primary,
    fontWeight: '600',
  },
  selectorSubtitle: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: theme.colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
  },
  modalContent: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
    ...theme.elevation.high,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  modalTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
  },
  closeButton: {
    padding: theme.spacing.xs,
  },
  optionsList: {
    flex: 1,
    paddingHorizontal: theme.spacing.lg,
  },
  optionItem: {
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
  },
  optionItemSelected: {
    backgroundColor: theme.colors.surfaceVariant,
  },
  optionContent: {
    flex: 1,
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.xs,
  },
  optionName: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '600',
  },
  optionNameSelected: {
    color: theme.colors.primary,
  },
  optionDescription: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  optionDescriptionSelected: {
    color: theme.colors.text,
  },
  optionValue: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontFamily: 'monospace',
    backgroundColor: theme.colors.background,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.xs,
  },
  separator: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginHorizontal: theme.spacing.sm,
  },
  modalFooter: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  footerText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
});

export default ProxyPresetSelector;