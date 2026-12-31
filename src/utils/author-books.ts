// path: src/utils/author-books.ts
import type { Book } from '@/constants/book';
import { isWrittenBy, type Work } from '../constants/work.ts';
import { isSameWork } from './find-work.ts';

/** The books of an author, each one once: first those from the libraries, then the other works of the catalogue. */
export function getAuthorBooks(name: string, libraryBooks: Book[], works: Work[]): Book[] {
  const books: Book[] = [];
  const isMissing = (work: Work) => !books.some(book => isSameWork(book.work, work));

  for (const book of libraryBooks) {
    if (isWrittenBy(book.work, name) && isMissing(book.work)) books.push(book);
  }

  return [...books, ...works.filter(isMissing).map(work => ({ id: work.id, work }))];
}
