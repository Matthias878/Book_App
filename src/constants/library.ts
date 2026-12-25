// path: src/constants/library.ts
import type { Book } from '@/constants/book';

// --------------------------------------------------
// Types
// --------------------------------------------------

type Shelf = {
    id: string;
    name: string;
    open: boolean;
    /** In the order they are shown. */
    books: Book[];
};

export type Library = {
    id: string;
    name: string;
    /** In the order they are shown. Always includes the standard shelf. */
    shelves: Shelf[];
};

// --------------------------------------------------
// Initial libraries
// --------------------------------------------------

/** The shelf every library starts with. It has the id of its library. */
function standardShelf(libraryId: string, libraryName: string, open: boolean = true, books: Book[] = []): Shelf {
    return { id: libraryId, name: `${libraryName} shelf`, open, books };
}

export const LIBRARIES: Library[] = [
    {
        id: 'fiction',
        name: 'Fiction',
        shelves: [
            standardShelf('fiction', 'Fiction'),
            {
                id: 'fantasy',
                name: 'Fantasy',
                open: true,
                books: [
                    { id: '1', title: 'Piranesi', author: 'Susanna Clarke', status: 'sharable' },
                    { id: '2', title: 'The Night Circus', author: 'Erin Morgenstern', status: 'reading' },
                    { id: '10', title: 'The Night Circus', author: 'Erin Morgenstern', status: 'reading' },
                    { id: '12', title: 'The Night Circus', author: 'Erin Morgenstern', status: 'reading' },
                    { id: '14', title: 'The Night Circus', author: 'Erin Morgenstern', status: 'reading' },
                    { id: '16', title: 'The Night Circus', author: 'Erin Morgenstern', status: 'reading' },
                    { id: '18', title: 'The Night Circus', author: 'Erin Morgenstern', status: 'reading' },
                    { id: '20', title: 'The Night Circus', author: 'Erin Morgenstern', status: 'reading' },
                ],
            },
            {
                id: 'mythology',
                name: 'Mythology',
                open: true,
                books: [
                    { id: '3', title: 'Circe', author: 'Madeline Miller', status: 'to-read' },
                    { id: '11', title: 'Circe', author: 'Madeline Miller', status: 'to-read' },
                    { id: '13', title: 'Circe', author: 'Madeline Miller', status: 'to-read' },
                    { id: '15', title: 'Circe', author: 'Madeline Miller', status: 'to-read' },
                    { id: '17', title: 'Circe', author: 'Madeline Miller', status: 'to-read' },
                    { id: '19', title: 'Circe', author: 'Madeline Miller', status: 'to-read' },
                    { id: '21', title: 'Circe', author: 'Madeline Miller', status: 'to-read' },
                ],
            },
        ],
    },
    {
        id: 'reading',
        name: 'Reading now',
        shelves: [
            standardShelf('reading', 'Reading now', true, [
                { id: '4', title: 'Project Hail Mary', author: 'Andy Weir' },
                { id: '5', title: 'Klara and the Sun', author: 'Kazuo Ishiguro' },
            ]),
        ],
    },
    {
        id: 'classics',
        name: 'Classics',
        shelves: [
            standardShelf('classics', 'Classics', true, [
                { id: '6', title: 'Frankenstein', author: 'Mary Shelley' },
                { id: '7', title: 'Jane Eyre', author: 'Charlotte Brontë' },
            ]),
        ],
    },
    {
        id: 'to-read',
        name: 'To read',
        shelves: [
            standardShelf('to-read', 'To read', true, [
                { id: '8', title: 'Babel', author: 'R. F. Kuang' },
                { id: '9', title: 'Beloved', author: 'Toni Morrison' },
            ]),
        ],
    },
];

// --------------------------------------------------
// Library state
// --------------------------------------------------

type LibraryState = {
    libraries: Library[];
    /** The selected library. It is still open which of its shelves is the active one. */
    active: { libraryId: string; shelfId?: string };
};

let state: LibraryState = {
    libraries: LIBRARIES,
    active: { libraryId: LIBRARIES[0]?.id ?? '' },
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
    const id = `library-${Date.now()}`;
    const newLibrary: Library = { id, name, shelves: [standardShelf(id, name)] };

    state = {
        libraries: [...state.libraries, newLibrary],
        active: { libraryId: id },
    };

    notifyLibraries();
}

export function setActiveLibrary(id: string) {
    if (!state.libraries.some(library => library.id === id)) return;

    state = {
        ...state,
        active: { libraryId: id },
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
    const added = names.map((name, index) => ({ id: `shelf-${Date.now()}-${index}`, name, open: true, books: [] }));

    return { ...library, shelves: [...library.shelves, ...added] };
}

/** Replaces the shelves of a library, after a shelf or a book was moved. */
export function setShelves(libraryId: string, shelves: Shelf[]) {
    updateLibrary(libraryId, library => ({ ...library, shelves }));
}

// --------------------------------------------------
// Book management
// --------------------------------------------------

/** Adds a book to the named shelf, which is created if needed, or else to the standard shelf. */
export function addBook(libraryId: string, book: Omit<Book, 'id'>, shelfName?: string) {
    if (shelfName) createShelf(libraryId, shelfName);

    updateLibrary(libraryId, library => {
        const shelfId = shelfName ? findShelf(library, shelfName)?.id : library.id;
        const added = { ...book, id: `book-${Date.now()}` };

        return {
            ...library,
            shelves: library.shelves.map(shelf =>
                shelf.id === shelfId ? { ...shelf, books: [...shelf.books, added] } : shelf,
            ),
        };
    });
}

/** Sets the reading status of a book. */
export function setBookStatus(bookId: string, status: NonNullable<Book['status']>) {
    state = {
        ...state,
        libraries: state.libraries.map(library => ({
            ...library,
            shelves: library.shelves.map(shelf => ({
                ...shelf,
                books: shelf.books.map(book => (book.id === bookId ? { ...book, status } : book)),
            })),
        })),
    };

    notifyLibraries();
}
