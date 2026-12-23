export type Book = {
    id: string;
    title: string;
    author: string;
    status?: 'to-read' | 'reading' | 'sharable';
    /** Name of the shelf the book sits on, if any. */
    shelf?: string;
    description?: string;
    isbn?: string;
    publisher?: string;
    publishedYear?: number;
};