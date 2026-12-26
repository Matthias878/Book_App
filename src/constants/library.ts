// path: src/constants/library.ts
import type { Book } from '@/constants/book';
import type { IconName } from '@/utils/search-icons';
// Not '@/backend/api', because the tests run without the alias.
import { publishActivity } from '../backend/api.ts';

// --------------------------------------------------
// Types
// --------------------------------------------------

type Shelf = {
    id: string;
    name: string;
    /** Without one, it is the library icon. */
    icon?: IconName;
    open: boolean;
    /** In the order they are shown. */
    books: Book[];
};

export type Library = {
    id: string;
    name: string;
    /** In the order they are shown. */
    shelves: Shelf[];
};

// --------------------------------------------------
// Initial libraries
// --------------------------------------------------

/** The shelf every library starts with. It has the id of its library. */
function standardShelf(libraryId: string, books: Book[] = []): Shelf {
    return { id: libraryId, name: 'Shelf 1', open: true, books };
}

export const LIBRARIES: Library[] = [
    {
        id: 'fiction',
        name: 'Fiction',
        shelves: [
            standardShelf('fiction', [
                { id: '1', title: 'Normal People', author: 'Sally Rooney', status: 'sharable' },
                { id: '2', title: 'A Man Called Ove', author: 'Fredrik Backman', status: 'sharable' },
                { id: '3', title: 'Never Let Me Go', author: 'Kazuo Ishiguro', status: 'reading' },
                { id: '4', title: 'The Kite Runner', author: 'Khaled Hosseini', status: 'to-read' },
                { id: '5', title: 'Where the Crawdads Sing', author: 'Delia Owens', status: 'to-read' },
            ]),
            {
                id: 'fantasy',
                name: 'Fantasy',
                open: true,
                books: [
                    { id: '6', title: 'The Hobbit', author: 'J. R. R. Tolkien', status: 'sharable' },
                    { id: '7', title: 'Piranesi', author: 'Susanna Clarke', status: 'sharable' },
                    { id: '8', title: 'The Night Circus', author: 'Erin Morgenstern', status: 'reading' },
                    { id: '9', title: 'A Wizard of Earthsea', author: 'Ursula K. Le Guin', status: 'to-read' },
                    { id: '10', title: 'The Name of the Wind', author: 'Patrick Rothfuss', status: 'to-read' },
                    { id: '11', title: 'The Final Empire', author: 'Brandon Sanderson', status: 'to-read' },
                ],
            },
            {
                id: 'mythology',
                name: 'Mythology',
                open: true,
                books: [
                    { id: '12', title: 'Circe', author: 'Madeline Miller', status: 'sharable' },
                    { id: '13', title: 'The Song of Achilles', author: 'Madeline Miller', status: 'sharable' },
                    { id: '14', title: 'Mythos', author: 'Stephen Fry', status: 'reading' },
                    { id: '15', title: 'Norse Mythology', author: 'Neil Gaiman', status: 'to-read' },
                    { id: '16', title: 'The Penelopiad', author: 'Margaret Atwood', status: 'to-read' },
                ],
            },
        ],
    },
    {
        id: 'reading',
        name: 'Reading now',
        shelves: [
            standardShelf('reading', [
                { id: '17', title: 'Project Hail Mary', author: 'Andy Weir', status: 'reading' },
                { id: '18', title: 'Klara and the Sun', author: 'Kazuo Ishiguro', status: 'reading' },
                { id: '19', title: 'Sapiens', author: 'Yuval Noah Harari', status: 'reading' },
            ]),
        ],
    },
    {
        id: 'classics',
        name: 'Classics',
        shelves: [
            standardShelf('classics', [
                { id: '20', title: 'Pride and Prejudice', author: 'Jane Austen', status: 'sharable' },
                { id: '21', title: 'Frankenstein', author: 'Mary Shelley', status: 'sharable' },
                { id: '22', title: 'Jane Eyre', author: 'Charlotte Brontë', status: 'reading' },
                { id: '23', title: 'The Picture of Dorian Gray', author: 'Oscar Wilde', status: 'to-read' },
                { id: '24', title: 'Dracula', author: 'Bram Stoker', status: 'to-read' },
            ]),
            {
                id: 'german-classics',
                name: 'German classics',
                open: true,
                books: [
                    { id: '25', title: 'Faust', author: 'Johann Wolfgang von Goethe', status: 'sharable' },
                    { id: '26', title: 'The Trial', author: 'Franz Kafka', status: 'reading' },
                    { id: '27', title: 'Buddenbrooks', author: 'Thomas Mann', status: 'to-read' },
                ],
            },
            {
                id: 'russian-classics',
                name: 'Russian classics',
                open: true,
                books: [
                    { id: '28', title: 'Crime and Punishment', author: 'Fyodor Dostoevsky', status: 'sharable' },
                    { id: '29', title: 'Anna Karenina', author: 'Leo Tolstoy', status: 'to-read' },
                    { id: '30', title: 'The Master and Margarita', author: 'Mikhail Bulgakov', status: 'to-read' },
                ],
            },
        ],
    },
    {
        id: 'to-read',
        name: 'To read',
        shelves: [
            standardShelf('to-read', [
                { id: '31', title: 'Babel', author: 'R. F. Kuang', status: 'to-read' },
                { id: '32', title: 'Beloved', author: 'Toni Morrison', status: 'to-read' },
                { id: '33', title: 'Pachinko', author: 'Min Jin Lee', status: 'to-read' },
            ]),
            {
                id: 'non-fiction',
                name: 'Non-fiction',
                open: true,
                books: [
                    { id: '34', title: 'Educated', author: 'Tara Westover', status: 'to-read' },
                    { id: '35', title: 'Thinking, Fast and Slow', author: 'Daniel Kahneman', status: 'to-read' },
                    { id: '36', title: 'A Short History of Nearly Everything', author: 'Bill Bryson', status: 'to-read' },
                ],
            },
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
// Ids
// --------------------------------------------------

let idCount = 0;

/** The time keeps ids unique after a restart, the count when several are created at once. */
function createId(kind: 'library' | 'shelf' | 'book') {
    return `${kind}-${Date.now()}-${idCount++}`;
}

// --------------------------------------------------
// Library management
// --------------------------------------------------

export function countBooks(library: Library) {
    return library.shelves.reduce((count, shelf) => count + shelf.books.length, 0);
}

/** The books of all libraries, in the order they are shown. */
export function getAllBooks(libraries: Library[]) {
    return libraries.flatMap(library => library.shelves).flatMap(shelf => shelf.books);
}

export function createLibrary(name: string) {
    const id = createId('library');
    const newLibrary: Library = { id, name, shelves: [standardShelf(id)] };

    state = {
        libraries: [...state.libraries, newLibrary],
        active: { libraryId: id },
    };

    notifyLibraries();
    publishActivity(`has established the library ${name}`);
}

export function setActiveLibrary(id: string) {
    if (!state.libraries.some(library => library.id === id)) return;

    state = {
        ...state,
        active: { libraryId: id },
    };

    notifyLibraries();
}

/** Selects the library before (-1) or after (1) the selected one, if there is one. */
export function stepActiveLibrary(step: 1 | -1) {
    const index = state.libraries.findIndex(library => library.id === state.active.libraryId);
    const next = state.libraries[index + step];
    if (next) setActiveLibrary(next.id);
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
        hasShelf(library, name) ? library : { ...library, shelves: [...library.shelves, ...newShelves([name])] },
    );
}

/** The first `count` names of "Shelf 1", "Shelf 2", ... that are not in use. */
function freeShelfNames(library: Library, count: number) {
    const names: string[] = [];
    for (let number = 1; names.length < count; number++) {
        const name = `Shelf ${number}`;
        if (!hasShelf(library, name)) names.push(name);
    }

    return names;
}

/** The name of the shelf that `createNextShelf` adds. */
export function nextShelfName(library: Library) {
    return freeShelfNames(library, 1)[0];
}

/** Adds a shelf with the next free number at the top. */
export function createNextShelf(libraryId: string) {
    updateLibrary(libraryId, library => ({
        ...library,
        shelves: [...newShelves([nextShelfName(library)]), ...library.shelves],
    }));
}

/** Adds `count` numbered shelves at the end. */
export function createNumberedShelves(libraryId: string, count: number) {
    updateLibrary(libraryId, library => ({
        ...library,
        shelves: [...library.shelves, ...newShelves(freeShelfNames(library, count))],
    }));
}

function newShelves(names: string[]): Shelf[] {
    return names.map(name => ({ id: createId('shelf'), name, open: true, books: [] }));
}

/** Opens or closes a shelf. */
export function toggleShelf(libraryId: string, shelfId: string) {
    updateLibrary(libraryId, library => ({
        ...library,
        shelves: library.shelves.map(shelf => (shelf.id === shelfId ? { ...shelf, open: !shelf.open } : shelf)),
    }));
}

/** Deletes a shelf and all books on it. */
export function deleteShelf(libraryId: string, shelfId: string) {
    updateLibrary(libraryId, library => ({
        ...library,
        shelves: library.shelves.filter(shelf => shelf.id !== shelfId),
    }));
}

/** Whether a shelf can get this name: it is not empty and no other shelf has it. */
export function canRenameShelf(library: Library, shelfId: string, name: string) {
    const sameName = findShelf(library, name.trim());
    return !!name.trim() && (!sameName || sameName.id === shelfId);
}

/** Renames a shelf. Does nothing if it can't get this name. */
export function renameShelf(libraryId: string, shelfId: string, name: string) {
    updateLibrary(libraryId, library => !canRenameShelf(library, shelfId, name) ? library : {
        ...library,
        shelves: library.shelves.map(shelf => (shelf.id === shelfId ? { ...shelf, name: name.trim() } : shelf)),
    });
}

/** Changes the icon of a shelf. */
export function setShelfIcon(libraryId: string, shelfId: string, icon: IconName) {
    updateLibrary(libraryId, library => ({
        ...library,
        shelves: library.shelves.map(shelf => (shelf.id === shelfId ? { ...shelf, icon } : shelf)),
    }));
}

/** Replaces the shelves of a library, after a shelf or a book was moved. */
export function setShelves(libraryId: string, shelves: Shelf[]) {
    updateLibrary(libraryId, library => ({ ...library, shelves }));
}

// --------------------------------------------------
// Book management
// --------------------------------------------------

/** Adds a book to the named shelf, or else to the standard shelf. If that was deleted, the first one replaces it. */
export function addBook(libraryId: string, book: Omit<Book, 'id'>, shelfName?: string) {
    updateLibrary(libraryId, library => {
        const existing = shelfName
            ? findShelf(library, shelfName)
            : library.shelves.find(shelf => shelf.id === library.id) ?? library.shelves[0];

        const target = existing ?? newShelves([shelfName || nextShelfName(library)])[0];
        const shelves = existing ? library.shelves : [...library.shelves, target];
        const added = { ...book, id: createId('book') };

        publishActivity(`has added ${book.title} by ${book.author} to ${library.name}`, added.id);

        return {
            ...library,
            shelves: shelves.map(shelf =>
                shelf === target ? { ...shelf, books: [...shelf.books, added] } : shelf,
            ),
        };
    });
}

/** What the feed says when a book gets this status, followed by the book. */
const STATUS_ACTIVITIES: Record<NonNullable<Book['status']>, string> = {
    'to-read': 'wants to read',
    'reading': 'has started to read',
    'sharable': 'is ready to share',
};

/** Sets the reading status of a book. Does nothing if the book doesn't exist or already has it. */
export function setBookStatus(bookId: string, status: NonNullable<Book['status']>) {
    const changed = getAllBooks(state.libraries).find(book => book.id === bookId);
    if (!changed || changed.status === status) return;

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
    publishActivity(`${STATUS_ACTIVITIES[status]} ${changed.title} by ${changed.author}`, bookId);
}
