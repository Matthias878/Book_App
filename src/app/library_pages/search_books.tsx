// path: src/app/library_pages/search_books.tsx
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormField } from '@/components/FormScreen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { getTitle, type NewBook } from '@/constants/book';
import { addBook, findLibrary } from '@/constants/library';
import { useBookSearch } from '@/hooks/use-book-search';
import { homeStyles, Line, Appstyles as styles, ThemedText } from '@/styles/theme';

export default function SearchBooksScreen() {
  // Route: /library_pages/search_books?libraryId=<library the book is added to>
  const { libraryId } = useLocalSearchParams<{ libraryId: string }>();
  const library = findLibrary(libraryId);

  const [text, setText] = useState('');
  const { books, status } = useBookSearch(text);

  function handleSelect(book: NewBook) {
    addBook(libraryId, book);
    router.back();
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScreenHeader icon="search" title={library ? `Add to ${library.name}` : 'Library not found'} />

      <FormField
        label="SEARCH"
        placeholder="Title, author or ISBN"
        value={text}
        onChangeText={setText}
        autoCapitalize="none"
        autoCorrect={false}
      />

      <FlatList
        data={books}
        keyExtractor={({ work }) => work.id}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => handleSelect(item)}
            style={({ pressed }) => [homeStyles.bookRow, pressed && styles.buttonPressed]}
          >
            <View style={homeStyles.bookText}>
              <ThemedText numberOfLines={1}>
                {getTitle(item)}
              </ThemedText>

              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {item.work.author}
              </ThemedText>
            </View>
          </Pressable>
        )}
        ItemSeparatorComponent={() => <Line themeColor="textSecondary" bend="none" />}
        ListFooterComponent={status ? <ThemedText themeColor="textSecondary">{status}</ThemedText> : undefined}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}
