// path: src/app/library_pages/search_books.tsx
import { router, useLocalSearchParams } from 'expo-router';
import SearchIcon from 'lucide-react-native/icons/search';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { searchWorks } from '@/backend/api';
import { FormField } from '@/components/FormScreen';
import { addBook, libraries } from '@/constants/library';
import type { Work } from '@/constants/work';
import { Colors, homeStyles, Line, Sizes, Appstyles as styles, ThemedText } from '@/styles/theme';

/** How long the typing has to pause before the search starts. */
const TYPING_PAUSE_MS = 300;

export default function SearchBooksScreen() {
  // Route: /library_pages/search_books?libraryId=<library the book is added to>
  const { libraryId } = useLocalSearchParams<{ libraryId: string }>();
  const library = libraries.find(library => library.id === libraryId);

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

  function handleSelect({ id, title, author }: Work) {
    addBook(libraryId, { workId: id, title, author });
    router.back();
  }

  function getEmptyText() {
    if (result?.text !== text) return 'Searching...';
    return result.failed ? 'Could not load books' : 'No book found';
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>

      {/* Header */}
      <View style={styles.headerContainer}>
        <View style={styles.iconContainer}>
          <SearchIcon size={Sizes.headerIcon} color={Colors.text} strokeWidth={2} />
        </View>

        <ThemedText type="subtitle" style={styles.headerTitle}>
          {library ? `Add to ${library.name}` : 'Library not found'}
        </ThemedText>
      </View>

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
                {item.title}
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
