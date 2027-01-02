// path: src/app/library_pages/search_books.tsx
import { router, useLocalSearchParams } from 'expo-router';

import { BookSearch } from '@/components/BookSearch';
import { addBook, findLibrary } from '@/constants/library';

export default function SearchBooksScreen() {
  // Route: /library_pages/search_books?libraryId=<library the book is added to>
  const { libraryId } = useLocalSearchParams<{ libraryId: string }>();
  const library = findLibrary(libraryId);

  return (
    <BookSearch
      title={library ? `Add to ${library.name}` : 'Library not found'}
      onSelect={book => {
        addBook(libraryId, book);
        router.back();
      }}
    />
  );
}
