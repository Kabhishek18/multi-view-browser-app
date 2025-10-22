import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { ValidationService } from '../services/ValidationService';
import { theme } from '../utils/constants';

interface URLInputProps {
  value: string;
  onChangeText: (text: string) => void;
  onSubmit: () => void;
  isLoading?: boolean;
  disabled?: boolean;
}

const URLInput: React.FC<URLInputProps> = ({
  value,
  onChangeText,
  onSubmit,
  isLoading = false,
  disabled = false,
}) => {
  const [validationError, setValidationError] = useState<string>('');
  const [isValid, setIsValid] = useState<boolean>(true);
  const [isFocused, setIsFocused] = useState<boolean>(false);

  // Debounced validation - only validate after user stops typing for 500ms
  const debouncedValidation = useCallback(
    (() => {
      let timeoutId: NodeJS.Timeout;
      return (url: string) => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
          if (url.trim().length === 0) {
            setValidationError('');
            setIsValid(true);
            return;
          }

          const validation = ValidationService.validateURL(url);
          setIsValid(validation.isValid);
          setValidationError(validation.error || '');
        }, 500);
      };
    })(),
    []
  );

  // Only run debounced validation, not on every keystroke
  useEffect(() => {
    debouncedValidation(value);
  }, [value, debouncedValidation]);

  const handleSubmit = () => {
    if (isValid && value.trim().length > 0 && !isLoading && !disabled) {
      onSubmit();
    }
  };

  const handleTextChange = (text: string) => {
    onChangeText(text);
  };

  const handleQuickFill = (suggestion: string) => {
    onChangeText(suggestion);
    // Auto-submit after a short delay
    setTimeout(() => {
      if (ValidationService.validateURL(suggestion).isValid) {
        onSubmit();
      }
    }, 100);
  };

  const getInputBorderColor = () => {
    if (isFocused) {
      return isValid ? theme.colors.primary : theme.colors.error;
    }
    if (validationError) {
      return theme.colors.error;
    }
    return theme.colors.border;
  };

  const getLoadButtonStyle = () => {
    const isButtonDisabled = !isValid || value.trim().length === 0 || isLoading || disabled;
    return [
      styles.loadButton,
      {
        backgroundColor: isButtonDisabled 
          ? theme.colors.border 
          : theme.colors.primary,
        opacity: isButtonDisabled ? 0.6 : 1,
      }
    ];
  };

  return (
    <View style={styles.container}>
      <View style={styles.inputContainer}>
        <View style={[styles.inputWrapper, { borderColor: getInputBorderColor() }]}>
          <Icon 
            name="language" 
            size={20} 
            color={theme.colors.textSecondary} 
            style={styles.inputIcon}
          />
          <TextInput
            style={styles.textInput}
            value={value}
            onChangeText={handleTextChange}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder="Enter URL (e.g., google.com or https://google.com)"
            placeholderTextColor={theme.colors.textSecondary}
            keyboardType="url"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="go"
            onSubmitEditing={handleSubmit}
            editable={!disabled}
            selectTextOnFocus
            accessibilityLabel="URL input field"
            accessibilityHint="Enter a website URL to load in multiple views"
          />
          {isValid && value.trim().length > 0 && (
            <Icon 
              name="check-circle" 
              size={20} 
              color={theme.colors.success} 
              style={styles.validationIcon}
            />
          )}
          {!isValid && value.trim().length > 0 && (
            <Icon 
              name="error" 
              size={20} 
              color={theme.colors.error} 
              style={styles.validationIcon}
            />
          )}
        </View>
        
        <TouchableOpacity
          style={getLoadButtonStyle()}
          onPress={handleSubmit}
          disabled={!isValid || value.trim().length === 0 || isLoading || disabled}
          accessibilityLabel="Load URL"
          accessibilityHint="Load the entered URL in all WebView frames"
          accessibilityRole="button"
          activeOpacity={0.8}
          hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
        >
          {isLoading ? (
            <ActivityIndicator 
              size="small" 
              color={theme.colors.text} 
              testID="activity-indicator"
            />
          ) : (
            <>
              <Icon name="play-arrow" size={20} color={theme.colors.text} />
              <Text style={styles.loadButtonText}>Load</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Error message display */}
      {validationError && (
        <View style={styles.errorContainer}>
          <Icon name="error-outline" size={16} color={theme.colors.error} />
          <Text style={styles.errorText}>{validationError}</Text>
        </View>
      )}

      {/* Quick URL suggestions when input is focused and empty */}
      {isFocused && value.trim().length === 0 && (
        <View style={styles.suggestionsContainer}>
          <Text style={styles.suggestionsTitle}>Quick suggestions:</Text>
          <View style={styles.suggestionsRow}>
            {['google.com', 'youtube.com', 'github.com'].map((suggestion, index) => (
              <TouchableOpacity
                key={index}
                style={styles.suggestionChip}
                onPress={() => handleQuickFill(suggestion)}
                activeOpacity={0.7}
              >
                <Text style={styles.suggestionText}>{suggestion}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 2,
    paddingHorizontal: theme.spacing.md,
    minHeight: 48,
    ...theme.elevation.low,
  },
  inputIcon: {
    marginRight: theme.spacing.sm,
  },
  textInput: {
    flex: 1,
    ...theme.typography.body,
    color: theme.colors.text,
    paddingVertical: theme.spacing.sm,
  },
  validationIcon: {
    marginLeft: theme.spacing.sm,
  },
  loadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
    minHeight: 48,
    minWidth: 80,
    gap: theme.spacing.xs,
    ...theme.elevation.medium,
  },
  loadButtonText: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '600',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
    gap: theme.spacing.xs,
  },
  errorText: {
    ...theme.typography.caption,
    color: theme.colors.error,
    flex: 1,
  },
  suggestionsContainer: {
    marginTop: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
  },
  suggestionsTitle: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  suggestionsRow: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
  },
  suggestionChip: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  suggestionText: {
    ...theme.typography.caption,
    color: theme.colors.text,
    fontWeight: '500',
  },
});

export default URLInput;