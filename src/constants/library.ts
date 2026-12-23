// path: src/constants/library.ts
import type { Book } from '@/constants/book';

// --------------------------------------------------
// Types
// --------------------------------------------------

export type Shelf = {
    id: string;
    name: string;
};

export type Library = {
    id: string;
    name: string;
    /** In the order they are shown. */
    shelves: Shelf[];
    /** Books on the same shelf are shown in this order. */
    books: Book[];
};

// --------------------------------------------------
// Initial libraries
// --------------------------------------------------

export const LIBRARIES: Library[] = [
    {
        id: 'fiction',
        name: 'Fiction',
        shelves: [
            { id: 'fantasy', name: 'Fantasy' },
            { id: 'mythology', name: 'Mythology' },
        ],
        books: [
            { id: '1', title: 'Piranesi', author: 'Susanna Clarke', status: 'sharable', shelfId: 'fantasy' },
            { id: '2', title: 'The Night Circus', author: 'Erin Morgenstern', status: 'reading', shelfId: 'fantasy' },
            { id: '3', title: 'Circe', author: 'Madeline Miller', status: 'to-read', shelfId: 'mythology' },
        ],
    },
    {
        id: 'reading',
        name: 'Reading now',
        shelves: [],
        books: [
            { id: '4', title: 'Project Hail Mary', author: 'Andy Weir' },
            { id: '5', title: 'Klara and the Sun', author: 'Kazuo Ishiguro' },
        ],
    },
    {
        id: 'classics',
        name: 'Classics',
        shelves: [],
        books: [
            { id: '6', title: 'Frankenstein', author: 'Mary Shelley' },
            { id: '7', title: 'Jane Eyre', author: 'Charlotte Brontë' },
        ],
    },
    {
        id: 'to-read',
        name: 'To read',
        shelves: [],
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
        shelves: [],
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

/** Applies a change to one library. Does nothing if the library doesn't exist. */
function updateLibrary(id: string, change: (library: Library) => Library) {
    if (!state.libraries.some(library => library.id === id)) return;

    state = {
        ...state,
        libraries: state.libraries.map(library => (library.id === id ? change(library) : library)),
    };

    notifyLibraries();
}

// --------------------------------------------------
// Shelf management
// --------------------------------------------------

/** Finds a shelf by its name, no matter how it is capitalized. */
function findShelf(library: Library, name: string) {
    return library.shelves.find(shelf => shelf.name.toLowerCase() === name.toLowerCase());
}

/** Whether the library already has a shelf with this name, ignoring upper/lower case. */
export function hasShelf(library: Library, name: string) {
    return !!findShelf(library, name);
}

/** Adds a shelf. Does nothing if the library doesn't exist or already has that shelf. */
export function createShelf(libraryId: string, name: string) {
    updateLibrary(libraryId, library =>
        hasShelf(library, name) ? library : appendShelves(library, [name]),
    );
}

/** Adds `count` shelves named "Shelf 1", "Shelf 2", ..., skipping names already in use. */
export function createNumberedShelves(libraryId: string, count: number) {
    updateLibrary(libraryId, library => {
        const names: string[] = [];
        for (let number = 1; names.length < count; number++) {
            const name = `Shelf ${number}`;
            if (!hasShelf(library, name)) names.push(name);
        }

        return appendShelves(library, names);
    });
}

function appendShelves(library: Library, names: string[]): Library {
    const added = names.map((name, index) => ({ id: `shelf-${Date.now()}-${index}`, name }));

    return { ...library, shelves: [...library.shelves, ...added] };
}

/** Replaces the shelves of a library with the same ones in a new order. */
export function reorderShelves(libraryId: string, shelves: Shelf[]) {
    updateLibrary(libraryId, library => ({ ...library, shelves }));
}

// --------------------------------------------------
// Book management
// --------------------------------------------------

/** Replaces the books of a library. */
export function setBooks(libraryId: string, books: Book[]) {
    updateLibrary(libraryId, library => ({ ...library, books }));
}

/** Adds a book to a library. If a shelf is named, the book is put there and the shelf is created if needed. */
export function addBook(libraryId: string, book: Omit<Book, 'id' | 'shelfId'>, shelfName?: string) {
    if (shelfName) createShelf(libraryId, shelfName);

    updateLibrary(libraryId, library => ({
        ...library,
        books: [
            ...library.books,
            {
                ...book,
                id: `book-${Date.now()}`,
                shelfId: shelfName ? findShelf(library, shelfName)?.id : undefined,
            },
        ],
    }));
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
