// path: src/components/BookSearch.tsx
import { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormField } from '@/components/FormScreen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { getTitle, toUniqueWorks, type NewBook } from '@/constants/book';
import { useBookSearch } from '@/hooks/use-book-search';
import { homeStyles, Line, Appstyles as styles, ThemedText } from '@/styles/theme';
import { createSearch } from '@/utils/search';

type BookSearchProps = {
  title: string;
  /** Those that fit come before all others, also without internet. */
  ownBooks?: NewBook[];
  onSelect: (book: NewBook) => void;
};

/** A screen that searches all books for one of them. */
export function BookSearch({ title, ownBooks = [], onSelect }: BookSearchProps) {
  const [text, setText] = useState('');
  const { books = [], status } = useBookSearch(text);

  const searchOwn = createSearch(ownBooks, ({ work }) => (
    [work.originalTitle, ...Object.values(work.translatedTitles), work.author]
  ));

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScreenHeader icon="search" title={title} />

      <FormField
        label="SEARCH"
        placeholder="Title, author or ISBN"
        value={text}
        onChangeText={setText}
        autoCapitalize="none"
        autoCorrect={false}
      />

      <FlatList
        data={toUniqueWorks([...searchOwn(text), ...books])}
        keyExtractor={({ work }) => work.id}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => onSelect(item)}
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
