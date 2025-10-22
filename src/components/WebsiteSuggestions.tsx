import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { theme, POPULAR_WEBSITES } from '../utils/constants';

interface WebsiteSuggestionsProps {
  onSelectWebsite: (url: string) => void;
  visible?: boolean;
}

const WebsiteSuggestions: React.FC<WebsiteSuggestionsProps> = ({
  onSelectWebsite,
  visible = true,
}) => {
  if (!visible) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Popular Websites</Text>
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {POPULAR_WEBSITES.map((website, index) => (
          <TouchableOpacity
            key={index}
            style={styles.suggestionButton}
            onPress={() => onSelectWebsite(website.url)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={`Load ${website.name}`}
          >
            <Icon name="language" size={16} color={theme.colors.primary} />
            <Text style={styles.suggestionText}>{website.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  title: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
    fontWeight: '600',
  },
  scrollContent: {
    paddingRight: theme.spacing.md,
  },
  suggestionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    marginRight: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: theme.spacing.xs,
    ...theme.elevation.low,
  },
  suggestionText: {
    ...theme.typography.bodySmall,
    color: theme.colors.text,
    fontWeight: '500',
  },
});

export default WebsiteSuggestions;