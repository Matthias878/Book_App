// path: src/components/MentionSuggestions.tsx
import { Pressable } from 'react-native';

import { useMentionSearch } from '@/hooks/use-mention-search';
import { feedStyles, Appstyles as styles, ThemedText } from '@/styles/theme';
import type { Suggestion } from '@/utils/search-mentions';

type MentionSuggestionsProps = {
  /** What was typed after the @ so far. */
  typed: string;
  /** Longer suggestions are left out. */
  maxLength: number;
  onSelect: (suggestion: Suggestion) => void;
};

/** The people and books that could be meant, one below the other. */
export function MentionSuggestions({ typed, maxLength, onSelect }: MentionSuggestionsProps) {
  const suggestions = useMentionSearch(typed).filter(({ text }) => text.length <= maxLength);

  return suggestions.map(suggestion => (
    <Pressable
      key={suggestion.id}
      accessibilityRole="button"
      onPress={() => onSelect(suggestion)}
      style={({ pressed }) => [feedStyles.suggestion, pressed && styles.buttonPressed]}
    >
      <ThemedText numberOfLines={1} style={feedStyles.suggestionText}>
        {`@${suggestion.text}`}
      </ThemedText>

      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.fill}>
        {suggestion.detail}
      </ThemedText>
    </Pressable>
  ));
}
