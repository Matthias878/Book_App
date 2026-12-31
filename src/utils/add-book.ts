// path: src/utils/add-book.ts
import { router } from 'expo-router';

/** The page for each way to add a book, by where it is in the plus menu. */
const PAGES = {
  tap: '/library_pages/scanner',
  left: '/library_pages/add-by-isbn/[libraryId]',
  right: '/library_pages/create_book',
  downLeft: '/library_pages/search_books',
} as const;

export const ADD_BOOK_LABELS = {
  left: 'Add\nISBN',
  right: 'Add\nentry',
} as const;

/** Opens a page that adds a book to the library. */
export function openAddBook(way: keyof typeof PAGES, libraryId: string) {
  router.push({ pathname: PAGES[way], params: { libraryId } });
}
