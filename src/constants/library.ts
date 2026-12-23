// path: src/constants/library.ts
import type { Book } from '@/constants/book';

// --------------------------------------------------
// Types
// --------------------------------------------------

export type Library = {
    id: string;
    name: string;
    books: Book[];
};

// --------------------------------------------------
// Initial libraries
// --------------------------------------------------

export const LIBRARIES: Library[] = [
    {
        id: 'fiction',
        name: 'Fiction',
        books: [
            { id: '1', title: 'Piranesi', author: 'Susanna Clarke', status: 'sharable', shelf: 'Fantasy' },
            { id: '2', title: 'The Night Circus', author: 'Erin Morgenstern', status: 'reading', shelf: 'Fantasy' },
            { id: '3', title: 'Circe', author: 'Madeline Miller', status: 'to-read', shelf: 'Mythology' },
        ],
    },
    {
        id: 'reading',
        name: 'Reading now',
        books: [
            { id: '4', title: 'Project Hail Mary', author: 'Andy Weir' },
            { id: '5', title: 'Klara and the Sun', author: 'Kazuo Ishiguro' },
        ],
    },
    {
        id: 'classics',
        name: 'Classics',
        books: [
            { id: '6', title: 'Frankenstein', author: 'Mary Shelley' },
            { id: '7', title: 'Jane Eyre', author: 'Charlotte Brontë' },
        ],
    },
    {
        id: 'to-read',
        name: 'To read',
        books: [
            { id: '8', title: 'Babel', author: 'R. F. Kuang' },
            { id: '9', title: 'Beloved', author: 'Toni Morrison' },
        ],
    },
];

// --------------------------------------------------
// Library state
// --------------------------------------------------

type LibraryState = {
    libraries: Library[];
    activeLibraryId: string;
};

let state: LibraryState = {
    libraries: LIBRARIES,
    activeLibraryId: LIBRARIES[0]?.id ?? '',
};

/**
 * Current libraries. This is a live export: it is kept in sync with the state
 * (see notifyLibraries), so `import { libraries }` always sees the latest list.
 * It does not trigger re-renders; use subscribeLibraries for that.
 */
export let libraries: Library[] = state.libraries;

const listeners = new Set<() => void>();

// --------------------------------------------------
// Subscription
// --------------------------------------------------

export function subscribeLibraries(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export function getLibraryState() {
    return state;
}

function notifyLibraries() {
    libraries = state.libraries;
    listeners.forEach(listener => listener());
}

// --------------------------------------------------
// Library management
// --------------------------------------------------

export function createLibrary(name: string) {
    const newLibrary: Library = {
        id: `library-${Date.now()}`,
        name,
        books: [],
    };

    state = {
        libraries: [...state.libraries, newLibrary],
        activeLibraryId: newLibrary.id,
    };

    notifyLibraries();
}

export function setActiveLibrary(id: string) {
    if (!state.libraries.some(library => library.id === id)) return;

    state = {
        ...state,
        activeLibraryId: id,
    };

    notifyLibraries();
}

/** Replaces the libraries with the same ones in a new order. */
export function reorderLibraries(ordered: Library[]) {
    state = { ...state, libraries: ordered };

    notifyLibraries();
}

// --------------------------------------------------
// Book management
// --------------------------------------------------

/** Replaces the books of a library. Their order is also the order of its shelves. */
export function setBooks(libraryId: string, books: Book[]) {
    state = {
        ...state,
        libraries: state.libraries.map(library =>
            library.id === libraryId ? { ...library, books } : library,
        ),
    };

    notifyLibraries();
}

/** Adds a book to the given library. Does nothing if the library doesn't exist. */
export function addBook(libraryId: string, book: Omit<Book, 'id'>) {
    if (!state.libraries.some(library => library.id === libraryId)) return;

    const newBook = { ...book, id: `book-${Date.now()}` } as Book;

    state = {
        ...state,
        libraries: state.libraries.map(library =>
            library.id === libraryId
                ? { ...library, books: [...library.books, newBook] }
                : library,
        ),
    };

    notifyLibraries();
}

/** Sets the reading status of a book. Does nothing if no library contains the book. */
export function setBookStatus(bookId: string, status: NonNullable<Book['status']>) {
    const exists = state.libraries.some(library =>
        library.books.some(book => book.id === bookId),
    );
    if (!exists) return;

    state = {
        ...state,
        libraries: state.libraries.map(library =>
            library.books.some(book => book.id === bookId)
                ? {
                      ...library,
                      books: library.books.map(book =>
                          book.id === bookId ? { ...book, status } : book,
                      ),
                  }
                : library,
        ),
    };

    notifyLibraries();
}