// path: src/components/FeedFilters.tsx
import { useState } from 'react';
import { Pressable } from 'react-native';

import { ScreenHeader } from '@/components/ScreenHeader';
import { FontIcon } from '@/components/UI/font_icon';
import { Colors, sidebarStyles, ThemedText } from '@/styles/theme';

/** Only examples: they can be checked, but the feed doesn't use them yet. */
const FILTERS = ['Friends only', 'Posts', 'Activities', 'Reviews'];

export function FeedFilters() {
  const [checked, setChecked] = useState<string[]>([]);

  function toggle(filter: string) {
    setChecked(checked.includes(filter) ? checked.filter(other => other !== filter) : [...checked, filter]);
  }

  return (
    <>
      <ScreenHeader icon="list-filter" title="Filter" />

      {FILTERS.map(filter => {
        const isChecked = checked.includes(filter);
        const themeColor = isChecked ? 'text' : 'textSecondary';

        return (
          <Pressable
            key={filter}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isChecked }}
            onPress={() => toggle(filter)}
            style={sidebarStyles.check}
          >
            <FontIcon name={isChecked ? 'square-check' : 'square'} color={Colors[themeColor]} />
            <ThemedText themeColor={themeColor}>{filter}</ThemedText>
          </Pressable>
        );
      })}
    </>
  );
}
