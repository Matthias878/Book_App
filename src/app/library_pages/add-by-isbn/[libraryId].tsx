// path: src/app/library_pages/add-by-isbn/[libraryId].tsx
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Keyboard } from 'react-native';

import { FormField, FormScreen } from '@/components/FormScreen';
import { addBook, findLibrary } from '@/constants/library';
import { useBookByIsbn } from '@/hooks/ISBN_hook';
import { isIsbnShaped, normalizeIsbn } from '@/utils/isbn-from-text';

export default function AddByIsbnScreen() {
  // Route: /library_pages/add-by-isbn/<library the book is added to>?isbn=<scanned isbn, optional>
  const { libraryId, isbn: scannedIsbn } = useLocalSearchParams<{ libraryId: string; isbn?: string }>();
  const library = findLibrary(libraryId);
  const isFocused = useIsFocused(); // wait with leaving while the feed is open

  const [input, setInput] = useState(scannedIsbn ?? '');
  /** The ISBN that is looked up. A scanned one is looked up right away. */
  const [submittedIsbn, setSubmittedIsbn] = useState<string | null>(
    scannedIsbn && isIsbnShaped(scannedIsbn) ? normalizeIsbn(scannedIsbn) : null,
  );
  const { data, loading, error, retry } = useBookByIsbn(submittedIsbn);

  // Guards against adding the same book twice if the effect re-runs.
  const added = useRef(false);

  const canSubmit = isIsbnShaped(input) && !loading && !!library;

  // Once the lookup succeeds, add the book and leave.
  useEffect(() => {
    if (!submittedIsbn || !data || !library || !isFocused || added.current) return;

    added.current = true;
    addBook(library.id, { ...data, isbn: submittedIsbn });
    router.back();
  }, [submittedIsbn, data, library, isFocused]);

  function handleChange(text: string) {
    setInput(text);
    // The last result no longer belongs to what is typed.
    setSubmittedIsbn(null);
    added.current = false;
  }

  function handleSubmit() {
    if (!canSubmit) return;

    Keyboard.dismiss();
    const isbn = normalizeIsbn(input);

    // The same ISBN again, e.g. after a network error.
    if (isbn === submittedIsbn) retry();
    else setSubmittedIsbn(isbn);
  }

  return (
    <FormScreen
      icon="book-open-text"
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
    </FormScreen>
  );
}
