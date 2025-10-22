import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme } from '../utils/constants';
import { ValidationService } from '../services';
import { ProxyConfig } from '../utils/types';
import ProxyPresetSelector from './ProxyPresetSelector';

interface ProxyInputProps {
  index: number;
  value: ProxyConfig;
  onValueChange: (index: number, config: ProxyConfig) => void;
  placeholder?: string;
  editable?: boolean;
  showPerformanceIndicator?: boolean;
}

const ProxyInput: React.FC<ProxyInputProps> = ({
  index,
  value,
  onValueChange,
  placeholder = `Proxy ${index + 1} (optional)`,
  editable = true,
  showPerformanceIndicator = true,
}) => {
  const [localValue, setLocalValue] = useState(value.value);
  const [error, setError] = useState<string>('');
  const [isFocused, setIsFocused] = useState(false);
  const [performanceStatus, setPerformanceStatus] = useState<'good' | 'warning' | 'error'>('good');

  // Update local value when prop changes
  useEffect(() => {
    setLocalValue(value.value);
  }, [value.value]);

  const handleTextChange = (text: string) => {
    setLocalValue(text);

    // Validate proxy format
    const validation = ValidationService.validateProxy(text);
    if (!validation.isValid) {
      setError(validation.error || '');
      setPerformanceStatus('error');
    } else {
      setError('');
      // Simulate performance check (in real app, this would be actual network test)
      setPerformanceStatus(text.includes('https') ? 'good' : 'warning');
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    // Update parent component with validated value
    const updatedConfig: ProxyConfig = {
      ...value,
      type: 'custom',
      value: localValue,
    };
    onValueChange(index, updatedConfig);
  };

  const handlePresetChange = (config: ProxyConfig) => {
    onValueChange(index, config);
    setLocalValue(config.value);
    
    // Validate the new config
    if (config.value) {
      const validation = ValidationService.validateProxy(config.value);
      if (!validation.isValid) {
        setError(validation.error || '');
        setPerformanceStatus('error');
      } else {
        setError('');
        setPerformanceStatus(config.value.includes('https') ? 'good' : 'warning');
      }
    } else {
      setError('');
      setPerformanceStatus('good');
    }
  };

  const handleFocus = () => {
    setIsFocused(true);
  };

  const handleClear = () => {
    setLocalValue('');
    setError('');
    setPerformanceStatus('good');
    const clearedConfig: ProxyConfig = {
      type: 'custom',
      value: '',
    };
    onValueChange(index, clearedConfig);
  };

  const hasError = error.length > 0;
  const hasValue = localValue.length > 0;
  const isCustomType = value.type === 'custom';

  const getPerformanceColor = () => {
    switch (performanceStatus) {
      case 'good': return theme.colors.success;
      case 'warning': return theme.colors.warning;
      case 'error': return theme.colors.error;
      default: return theme.colors.textSecondary;
    }
  };

  const getPerformanceIcon = () => {
    switch (performanceStatus) {
      case 'good': return 'signal-wifi-4-bar';
      case 'warning': return 'signal-wifi-2-bar';
      case 'error': return 'signal-wifi-off';
      default: return 'signal-wifi-4-bar';
    }
  };

  return (
    <View style={styles.container}>
      {/* Proxy Preset Selector */}
      <ProxyPresetSelector
        value={value}
        onValueChange={handlePresetChange}
        index={index}
      />

      {/* Custom Proxy Input - only show when custom type is selected */}
      {isCustomType && (
        <View style={styles.inputContainer}>
          <View style={[
            styles.inputWrapper,
            isFocused && styles.inputWrapperFocused,
            hasError && styles.inputWrapperError,
          ]}>
            <Icon
              name="edit"
              size={20}
              color={hasError ? theme.colors.error : theme.colors.textSecondary}
              style={styles.inputIcon}
            />
            <TextInput
              style={[
                styles.textInput,
                hasError && styles.textInputError,
              ]}
              value={localValue}
              onChangeText={handleTextChange}
              onBlur={handleBlur}
              onFocus={handleFocus}
              placeholder="Enter custom proxy server (e.g., http://proxy.example.com:8080)"
              placeholderTextColor={theme.colors.textSecondary}
              editable={editable}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              returnKeyType="done"
              testID={`proxy-input-${index}`}
              accessibilityLabel={`Custom proxy configuration for view ${index + 1}`}
              accessibilityHint="Enter proxy server address in format http://proxy.example.com:8080"
            />

            {/* Performance Indicator */}
            {showPerformanceIndicator && hasValue && !hasError && (
              <View style={styles.performanceIndicator}>
                <Icon
                  name={getPerformanceIcon()}
                  size={16}
                  color={getPerformanceColor()}
                />
              </View>
            )}

            {hasValue && !hasError && !showPerformanceIndicator && (
              <Icon
                name="check-circle"
                size={20}
                color={theme.colors.success}
                style={styles.validationIcon}
              />
            )}

            {hasError && hasValue && (
              <Icon
                name="error"
                size={20}
                color={theme.colors.error}
                style={styles.validationIcon}
              />
            )}

            {hasValue && editable && (
              <TouchableOpacity
                style={styles.clearButton}
                onPress={handleClear}
                accessibilityLabel="Clear custom proxy configuration"
                accessibilityRole="button"
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Icon name="clear" size={18} color={theme.colors.background} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Performance Status for Preset Proxies */}
      {!isCustomType && value.value && showPerformanceIndicator && (
        <View style={styles.performanceStatus}>
          <Icon
            name={getPerformanceIcon()}
            size={16}
            color={getPerformanceColor()}
            style={styles.performanceIcon}
          />
          <Text style={[styles.performanceText, { color: getPerformanceColor() }]}>
            {performanceStatus === 'good' && 'Good connection'}
            {performanceStatus === 'warning' && 'Moderate performance'}
            {performanceStatus === 'error' && 'Connection issues'}
          </Text>
        </View>
      )}
      {/* Error Messages */}
      {hasError && isCustomType && (
        <View style={styles.errorContainer}>
          <Icon name="error-outline" size={16} color={theme.colors.error} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* Success Message for Custom Proxy */}
      {!hasError && hasValue && isCustomType && !showPerformanceIndicator && (
        <View style={styles.successContainer}>
          <Icon name="check-circle-outline" size={16} color={theme.colors.success} />
          <Text style={styles.successText}>Valid proxy configuration</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: theme.spacing.md,
  },
  inputContainer: {
    marginBottom: theme.spacing.xs,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: theme.spacing.md,
    minHeight: 48,
    ...theme.elevation.low,
  },
  inputIcon: {
    marginRight: theme.spacing.sm,
  },
  validationIcon: {
    marginLeft: theme.spacing.sm,
  },
  inputWrapperFocused: {
    borderColor: theme.colors.primary,
    borderWidth: 2,
    backgroundColor: theme.colors.surface,
    ...theme.elevation.medium,
  },
  inputWrapperError: {
    borderColor: theme.colors.error,
    borderWidth: 2,
    backgroundColor: theme.colors.surface,
  },
  textInput: {
    flex: 1,
    ...theme.typography.body,
    color: theme.colors.text,
    paddingVertical: theme.spacing.sm,
  },
  textInputError: {
    color: theme.colors.text,
  },
  clearButton: {
    width: 28,
    height: 28,
    borderRadius: theme.borderRadius.round,
    backgroundColor: theme.colors.textSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: theme.spacing.sm,
    ...theme.elevation.low,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xs,
    gap: theme.spacing.xs,
  },
  errorText: {
    ...theme.typography.caption,
    color: theme.colors.error,
  },
  successContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xs,
    gap: theme.spacing.xs,
  },
  successText: {
    ...theme.typography.caption,
    color: theme.colors.success,
  },
  performanceIndicator: {
    marginLeft: theme.spacing.sm,
    padding: theme.spacing.xs,
    borderRadius: theme.borderRadius.xs,
    backgroundColor: theme.colors.background,
  },
  performanceStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xs,
    paddingVertical: theme.spacing.xs,
    marginTop: theme.spacing.xs,
  },
  performanceIcon: {
    marginRight: theme.spacing.xs,
  },
  performanceText: {
    ...theme.typography.caption,
    fontWeight: '500',
  },
});

export default ProxyInput;