// path: src/constants/book.ts
export type Book = {
    id: string;
    title: string;
    author: string;
    status?: 'to-read' | 'reading' | 'sharable';
    description?: string;
    isbn?: string;
    publisher?: string;
    publishedYear?: number;
};