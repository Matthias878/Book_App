// path: src/app/library_pages/create_book.tsx
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { FormField, FormScreen } from '@/components/FormScreen';
import { addBook } from '@/constants/library';
import { isIsbnShaped, normalizeIsbn } from '@/utils/isbn-from-text';

export default function NewBookScreen() {
  // Route: /library_pages/create_book?libraryId=<library the book is added to>
  const { libraryId } = useLocalSearchParams<{ libraryId: string }>();
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [isbn, setIsbn] = useState('');

  const canCreate = !!title.trim() && !!author.trim() && (!isbn.trim() || isIsbnShaped(isbn));

  function handleCreate() {
    if (!canCreate) return;

    addBook(libraryId, {
      title: title.trim(),
      author: author.trim(),
      isbn: normalizeIsbn(isbn) || undefined,
    });
    router.back();
  }

  return (
    <FormScreen
      icon="book-open-text"
      title="Manually define a book"
      submitLabel="Create book"
      canSubmit={canCreate}
      onSubmit={handleCreate}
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
