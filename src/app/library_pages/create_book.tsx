// path: src/app/library_pages/create_book.tsx
import { router, useLocalSearchParams } from 'expo-router';
import BookIcon from 'lucide-react-native/icons/book-open-text';
import { useState } from 'react';

import { FormField, FormScreen } from '@/components/FormScreen';
import { addBook } from '@/constants/library';
import { isValidIsbn, normalizeIsbn } from '@/hooks/ISBN_hook';

export default function NewBookScreen() {
  // Route: /library_pages/create_book?libraryId=<library the book is added to>
  const { libraryId } = useLocalSearchParams<{ libraryId: string }>();
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [isbn, setIsbn] = useState('');
  const [shelf, setShelf] = useState('');

  const canCreate = !!title.trim() && !!author.trim() && (!isbn.trim() || isValidIsbn(isbn));

  function handleCreate() {
    if (!canCreate) return;

    addBook(
      libraryId,
      {
        title: title.trim(),
        author: author.trim(),
        isbn: normalizeIsbn(isbn) || undefined,
      },
      shelf.trim(),
    );
    router.back();
  }

  return (
    <FormScreen
      icon={BookIcon}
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
        autoCapitalize="characters"
        autoCorrect={false}
      />
      <FormField
        label="SHELF (OPTIONAL)"
        placeholder="Fantasy"
        value={shelf}
        onChangeText={setShelf}
        onSubmitEditing={handleCreate}
        autoCapitalize="words"
      />
    </FormScreen>
  );
}
