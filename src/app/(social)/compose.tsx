import { router, useLocalSearchParams } from 'expo-router';
import { useState, useSyncExternalStore } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import type { Book } from '@/constants/book';
import { getLibraryState, subscribeLibraries } from '@/constants/library';
import { createPost, MAX_POST_LENGTH } from '@/constants/social';
import { usePosts } from '@/hooks/use-posts';
import {
  Appstyles,
  Colors,
  homeStyles,
  Radius,
  Spacing,
  ThemedText,
} from '@/styles/theme';

export default function ComposeScreen() {
  const { replyTo } = useLocalSearchParams<{ replyTo?: string }>();
  const { libraries } = useSyncExternalStore(
    subscribeLibraries,
    getLibraryState,
    getLibraryState,
  );
  const parent = usePosts().find(post => post.id === replyTo);

  const [text, setText] = useState('');
  const [book, setBook] = useState<Book>();

  const books = libraries.flatMap(library => library.books);
  const canPost = text.trim().length > 0;

  function handlePost() {
    if (!canPost) return;

    createPost({ text, book, replyTo: parent?.id });

    if (router.canGoBack()) router.back();
    else router.replace('/social');
  }

  return (
    <SafeAreaView style={homeStyles.screen} edges={['top']}>
      <View style={styles.header}>
        <BackButton />
        <Pressable
          accessibilityRole="button"
          disabled={!canPost}
          onPress={handlePost}
          style={[Appstyles.button, styles.post, !canPost && Appstyles.buttonDisabled]}
        >
          <ThemedText type="smallBold">{parent ? 'Reply' : 'Post'}</ThemedText>
        </Pressable>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        {parent && (
          <ThemedText type="small" themeColor="textSecondary">
            Replying to @{parent.author.handle}
          </ThemedText>
        )}

        <TextInput
          autoFocus
          multiline
          maxLength={MAX_POST_LENGTH}
          placeholder={parent ? 'Write your reply' : 'What are you reading?'}
          placeholderTextColor={Colors.dark.textSecondary}
          value={text}
          onChangeText={setText}
          style={styles.input}
        />

        <ThemedText type="small" themeColor="textSecondary" style={styles.counter}>
          {text.length}/{MAX_POST_LENGTH}
        </ThemedText>

        {books.length > 0 && (
          <>
            <ThemedText style={Appstyles.label}>ATTACH A BOOK</ThemedText>
            <View style={styles.books}>
              {books.map(item => {
                const selected = item.id === book?.id;

                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    aria-selected={selected}
                    onPress={() => setBook(selected ? undefined : item)}
                    style={[styles.book, selected && styles.bookSelected]}
                  >
                    <ThemedText type="small" themeColor={selected ? 'text' : 'textSecondary'}>
                      {item.title}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: Spacing.three,
  },
  post: {
    height: 36,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.round,
  },
  content: {
    padding: Spacing.three,
    paddingBottom: 100,
  },
  input: {
    minHeight: 120,
    paddingVertical: Spacing.two,
    color: '#F1E9DF',
    fontSize: 18,
    lineHeight: 26,
    textAlignVertical: 'top',
  },
  counter: {
    textAlign: 'right',
    marginBottom: Spacing.three,
  },
  books: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  book: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.round,
    borderWidth: 1,
    borderColor: Colors.dark.backgroundShifted,
  },
  bookSelected: {
    backgroundColor: Colors.dark.selected,
  },
});
