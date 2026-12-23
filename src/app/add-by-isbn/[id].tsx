// path: src/app/add-by-isbn/[id].tsx
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { BookOpenText as BookIcon } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { addBook, libraries } from '@/constants/library';
import { isValidIsbn, normalizeIsbn, useBookByIsbn } from '@/hooks/ISBN_hook';
import { Colors, Appstyles as styles, ThemedText } from '@/styles/theme';

export default function AddByIsbnScreen() {
  // Route: /add-by-isbn/<libraryId>?isbn=<scanned isbn, optional>
  const params = useLocalSearchParams<{ id: string; isbn?: string }>();
  const libraryId = Array.isArray(params.id) ? params.id[0] : params.id;
  const scannedIsbn = Array.isArray(params.isbn) ? params.isbn[0] : params.isbn;

  const library = libraries.find(l => l.id === libraryId);
  const isFocused = useIsFocused(); // wait with leaving while the feed is open

  // What the user is typing vs. the ISBN we actually looked up.
  // A scanned ISBN is pre-filled AND looked up immediately.
  const [input, setInput] = useState(scannedIsbn ?? '');
  const [submittedIsbn, setSubmittedIsbn] = useState<string | null>(
    scannedIsbn && isValidIsbn(scannedIsbn) ? normalizeIsbn(scannedIsbn) : null,
  );

  const [shelf, setShelf] = useState('');

  const { data, loading, error, retry } = useBookByIsbn(submittedIsbn);

  // Guards against adding the same book twice if the effect re-runs.
  const added = useRef(false);

  const canSubmit = isValidIsbn(input) && !loading && !!library;

  // Once the lookup for the submitted ISBN succeeds, add the book and leave.
  useEffect(() => {
    if (!submittedIsbn || !data || !library || !isFocused || added.current) return;

    added.current = true;
    addBook(library.id, {
      title: data.title,
      author: data.author,
      shelf: shelf.trim() || undefined,
    });
    router.back();
  }, [submittedIsbn, data, library, isFocused, shelf]);

  function handleChange(text: string) {
    setInput(text);
    // Editing the ISBN invalidates the previous result/error.
    setSubmittedIsbn(null);
    added.current = false;
  }

  function handleSubmit() {
    if (!canSubmit) return;

    Keyboard.dismiss();
    const clean = normalizeIsbn(input);

    // Same ISBN as last time (e.g. retry after a network error): refetch.
    if (clean === submittedIsbn) {
      retry();
    } else {
      setSubmittedIsbn(clean);
    }
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>

      {/* Header */}
      <View style={styles.headerContainer}>
        <View style={styles.iconContainer}>
          <BookIcon
            size={21}
            color={Colors.dark.text}
            strokeWidth={2}
          />
        </View>

        <ThemedText type="subtitle" style={styles.headerTitle}>
          {library ? `Add to ${library.name}` : 'Find book via ISBN'}
        </ThemedText>
      </View>

      {/* ISBN input */}
      <View style={styles.inputGroup}>
        <ThemedText style={styles.label}>
          ISBN
        </ThemedText>

        <TextInput
          style={styles.input}
          placeholder="978-0-7475-3269-9"
          placeholderTextColor="#756F65"
          value={input}
          onChangeText={handleChange}
          onSubmitEditing={handleSubmit}
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="done"
        />
      </View>

      {/* Shelf input */}
      <View style={styles.inputGroup}>
        <ThemedText style={styles.label}>
          SHELF (OPTIONAL)
        </ThemedText>

        <TextInput
          style={styles.input}
          placeholder="Fantasy"
          placeholderTextColor="#756F65"
          value={shelf}
          onChangeText={setShelf}
          onSubmitEditing={handleSubmit}
          autoCapitalize="words"
          returnKeyType="done"
        />
      </View>

      {/* Look up + add button */}
      <Pressable
        disabled={!canSubmit}
        onPress={handleSubmit}
        style={({ pressed }) => [
          styles.button,
          pressed && styles.buttonPressed,
          !canSubmit && styles.buttonDisabled,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={Colors.dark.text} />
        ) : (
          <ThemedText style={styles.buttonText}>
            {library ? `Add to ${library.name}` : 'Library not found'}
          </ThemedText>
        )}
      </Pressable>

      {/* Errors */}
      {!library && (
        <ThemedText style={local.error}>
          This library no longer exists.
        </ThemedText>
      )}
      {error && (
        <ThemedText style={local.error}>
          {error}
        </ThemedText>
      )}

    </SafeAreaView>
  );
}

// Screen-specific styles. Move into your theme if you prefer.
const local = StyleSheet.create({
  error: {
    marginTop: 16,
    color: '#E5484D',
  },
});
