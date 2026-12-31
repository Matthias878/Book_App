// path: src/components/AuthorLinks.tsx
import { router } from 'expo-router';
import { Fragment } from 'react';
import { Text } from 'react-native';

import { toHandle } from '@/constants/account';
import { getAuthors, UNKNOWN_AUTHOR, type Work } from '@/constants/work';
import { homeStyles, ThemedText } from '@/styles/theme';

/** The authors of a book in the library. Each name opens the profile of the author. */
export function AuthorLinks({ work, disabled }: { work: Work; disabled: boolean }) {
  function openProfile(name: string) {
    // Unlike push, this opens only one profile after a double tap.
    router.navigate({
      pathname: '/profile_screen',
      // Only names in Latin letters can be turned into a handle.
      params: { author: name, handle: toHandle(name) || 'author' },
    });
  }

  return (
    <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={homeStyles.bookAuthors}>
      {getAuthors(work).map((name, index) => (
        <Fragment key={index}>
          {index > 0 && ', '}
          {disabled || name === UNKNOWN_AUTHOR
            ? name
            : <Text accessibilityRole="link" onPress={() => openProfile(name)}>{name}</Text>}
        </Fragment>
      ))}
    </ThemedText>
  );
}
