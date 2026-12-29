// path: src/constants/book.ts
export type Book = {
  id: string;
  /** Is missing if the book was not found by the search. */
  workId?: string;
  title: string;
  author: string;
  status?: 'to-read' | 'reading' | 'sharable';
  isbn?: string;
};
