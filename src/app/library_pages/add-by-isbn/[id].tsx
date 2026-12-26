// path: src/app/library_pages/add-by-isbn/[id].tsx
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import BookIcon from 'lucide-react-native/icons/book-open-text';
import { useEffect, useRef, useState } from 'react';
import { Keyboard } from 'react-native';

import { FormField, FormScreen } from '@/components/FormScreen';
import { addBook, libraries } from '@/constants/library';
import { isValidIsbn, normalizeIsbn, useBookByIsbn } from '@/hooks/ISBN_hook';

export default function AddByIsbnScreen() {
  // Route: /library_pages/add-by-isbn/<libraryId>?isbn=<scanned isbn, optional>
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
    addBook(
      library.id,
      { title: data.title, author: data.author, isbn: submittedIsbn },
      shelf.trim(),
    );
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
    <FormScreen
      icon={BookIcon}
      title={library ? `Add to ${library.name}` : 'Find book via ISBN'}
      submitLabel={library ? `Add to ${library.name}` : 'Library not found'}
      canSubmit={canSubmit}
      onSubmit={handleSubmit}
      loading={loading}
      error={library ? error : 'This library no longer exists.'}
    >
      <FormField
        label="ISBN"
        placeholder="978-0-7475-3269-9"
        value={input}
        onChangeText={handleChange}
        onSubmitEditing={handleSubmit}
        autoCapitalize="characters"
        autoCorrect={false}
      />
      <FormField
        label="SHELF (OPTIONAL)"
        placeholder="Fantasy"
        value={shelf}
        onChangeText={setShelf}
        onSubmitEditing={handleSubmit}
        autoCapitalize="words"
      />
    </FormScreen>
  );
}
