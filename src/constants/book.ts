// path: src/constants/book.ts
export type BookStatus = 'to-read' | 'reading' | 'sharable';

export type Book = {
  id: string;
  /** Is missing if the book was not found by the search. */
  workId?: string;
  title: string;
  author: string;
  status?: BookStatus;
  isbn?: string;
};
