// path: src/app/library_pages/search_books.tsx
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { searchWorks } from '@/backend/api';
import { FormField } from '@/components/FormScreen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { getTitle } from '@/constants/book';
import { addBook, findLibrary } from '@/constants/library';
import type { Work } from '@/constants/work';
import { homeStyles, Line, Appstyles as styles, ThemedText } from '@/styles/theme';

/** How long the typing has to pause before the search starts. */
const TYPING_PAUSE_MS = 300;

export default function SearchBooksScreen() {
  // Route: /library_pages/search_books?libraryId=<library the book is added to>
  const { libraryId } = useLocalSearchParams<{ libraryId: string }>();
  const library = findLibrary(libraryId);

  const [text, setText] = useState('');
  /** What came out of the last finished search. */
  const [result, setResult] = useState<{ text: string; works: Work[]; failed?: boolean } | null>(null);

  useEffect(() => {
    let outdated = false;

    const timer = setTimeout(async () => {
      const next = await searchWorks(text)
        .then(works => ({ text, works }))
        .catch(() => ({ text, works: [], failed: true }));
      if (!outdated) setResult(next);
    }, TYPING_PAUSE_MS);

    return () => {
      outdated = true;
      clearTimeout(timer);
    };
  }, [text]);

  function handleSelect(work: Work) {
    addBook(libraryId, { work });
    router.back();
  }

  function getEmptyText() {
    if (result?.text !== text) return 'Searching...';
    return result.failed ? 'Could not load books' : 'No book found';
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScreenHeader icon="search" title={library ? `Add to ${library.name}` : 'Library not found'} />

      <FormField
        label="SEARCH"
        placeholder="Title, author, tag or year"
        value={text}
        onChangeText={setText}
        autoCapitalize="none"
        autoCorrect={false}
      />

      <FlatList
        data={result?.works}
        keyExtractor={work => work.id}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => handleSelect(item)}
            style={({ pressed }) => [homeStyles.bookRow, pressed && styles.buttonPressed]}
          >
            <View style={homeStyles.bookText}>
              <ThemedText numberOfLines={1}>
                {getTitle({ work: item })}
              </ThemedText>

              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {item.author}
              </ThemedText>
            </View>
          </Pressable>
        )}
        ItemSeparatorComponent={() => <Line themeColor="textSecondary" bend="none" />}
        ListEmptyComponent={<ThemedText themeColor="textSecondary">{getEmptyText()}</ThemedText>}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}
