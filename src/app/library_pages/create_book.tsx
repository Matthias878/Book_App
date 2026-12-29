// path: src/app/library_pages/create_book.tsx
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { findBookByIsbn } from '@/backend/api';
import { FormField, FormScreen } from '@/components/FormScreen';
import { addBook } from '@/constants/library';
import { createEdition } from '@/constants/work';
import { useSubmit } from '@/hooks/use-submit';
import { findOrCreateWork } from '@/utils/find-work';
import { isIsbnShaped, normalizeIsbn } from '@/utils/isbn-from-text';

export default function NewBookScreen() {
  // Route: /library_pages/create_book?libraryId=<library the book is added to>
  const { libraryId } = useLocalSearchParams<{ libraryId: string }>();
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [isbn, setIsbn] = useState('');
  const { loading, error, submit } = useSubmit();

  const canCreate = !loading && !!title.trim() && !!author.trim() && (!isbn.trim() || isIsbnShaped(isbn));

  function handleCreate() {
    if (!canCreate) return;

    submit(async () => {
      const typedIsbn = normalizeIsbn(isbn);
      const known = typedIsbn && await findBookByIsbn(typedIsbn).catch(() => null);

      addBook(libraryId, known || {
        work: await findOrCreateWork(title.trim(), author.trim()),
        edition: typedIsbn ? createEdition(typedIsbn) : undefined,
      });
    });
  }

  return (
    <FormScreen
      icon="book-open-text"
      title="Manually define a book"
      submitLabel="Create book"
      canSubmit={canCreate}
      onSubmit={handleCreate}
      loading={loading}
      error={error}
    >
      <FormField
        label="BOOK NAME"
        placeholder="The Hobbit"
        value={title}
        onChangeText={setTitle}
        autoCapitalize="words"
      />
      <FormField
        label="AUTHOR"
        placeholder="J. R. R. Tolkien"
        value={author}
        onChangeText={setAuthor}
        autoCapitalize="words"
      />
      <FormField
        label="ISBN (OPTIONAL)"
        placeholder="978-0-7475-3269-9"
        value={isbn}
        onChangeText={setIsbn}
        onSubmitEditing={handleCreate}
        autoCapitalize="characters"
        autoCorrect={false}
      />
    </FormScreen>
  );
}
