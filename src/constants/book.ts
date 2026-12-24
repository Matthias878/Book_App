// path: src/constants/book.ts
export type Book = {
    id: string;
    title: string;
    author: string;
    status?: 'to-read' | 'reading' | 'sharable';
    /** The shelf of its library the book sits on, if any. */
    shelfId?: string;
    description?: string;
    isbn?: string;
    publisher?: string;
    publishedYear?: number;
};