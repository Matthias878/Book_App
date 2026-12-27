// path: src/constants/library.ts
import type { Book } from '@/constants/book';
import type { IconName } from '@/utils/search-icons';
// Not '@/backend/api', because the tests run without the alias.
import { publishActivity } from '../backend/api.ts';
import { OWN_ID } from './account.ts';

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
    ownerId: string;
    /** Who can change it besides its owner. */
    editorIds: string[];
    /** In the order they are shown. */
    shelves: Shelf[];
};

// --------------------------------------------------
// Library state
// --------------------------------------------------

type LibraryState = {
    /** Those of the user and those of others that the user added. */
    libraries: Library[];
    /** One of them that is only being looked at. It goes away when the next one is, or when the app restarts. */
    visitedId?: string;
    /** The selected library. It is still open which of its shelves is the active one. */
    active: { libraryId: string; shelfId?: string };
};

// Stays empty until the greeting creates the first libraries.
let state: LibraryState = {
    libraries: [],
    active: { libraryId: '' },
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

/** What every user starts with. The first one is selected. */
const FIRST_LIBRARIES = ['Personal', 'Wishes', 'Borrowed', 'Sold'];

/** Whether the user can change what is in a library. */
export function canEdit(library: Library) {
    return library.ownerId === OWN_ID || library.editorIds.includes(OWN_ID);
}

export function countBooks(library: Library) {
    return library.shelves.reduce((count, shelf) => count + shelf.books.length, 0);
}

/** The books of all libraries, in the order they are shown. */
export function getAllBooks(libraries: Library[]) {
    return libraries.flatMap(library => library.shelves).flatMap(shelf => shelf.books);
}

/** The shelf every library starts with. It has the id of its library. */
function standardShelf(libraryId: string): Shelf {
    return { id: libraryId, name: 'Shelf 1', open: true, books: [] };
}

/** An empty library of the user. */
function newLibrary(name: string): Library {
    const id = createId('library');
    return { id, name, ownerId: OWN_ID, editorIds: [], shelves: [standardShelf(id)] };
}

/** Brings back the libraries that were saved on this device. */
export function restoreLibraries(saved: Library[]) {
    state = {
        // Before libraries had an owner, all of them were the user's own.
        libraries: saved.map(library => ({
            ...library,
            ownerId: library.ownerId ?? OWN_ID,
            editorIds: library.editorIds ?? [],
        })),
        active: { libraryId: saved[0]?.id ?? '' },
    };

    notifyLibraries();
}

/** Creates the libraries that every user starts with. */
export function createFirstLibraries() {
    const libraries = FIRST_LIBRARIES.map(name => newLibrary(name));
    state = { libraries, active: { libraryId: libraries[0].id } };

    notifyLibraries();
}

export function createLibrary(name: string) {
    const library = newLibrary(name);

    state = {
        ...state,
        libraries: [...state.libraries, library],
        active: { libraryId: library.id },
    };

    notifyLibraries();
    publishActivity(`has established the library ${name}`);
}

/** Selects a library of someone else. Unless the user added it before, it is only there for a visit, as the last one. */
export function visitLibrary(library: Library) {
    if (!state.libraries.some(({ id }) => id === library.id)) {
        state = {
            ...state,
            libraries: [...state.libraries.filter(({ id }) => id !== state.visitedId), library],
            visitedId: library.id,
        };
    }

    setActiveLibrary(library.id);
}

/** Adds the visited library for good. */
export function keepVisitedLibrary() {
    state = { ...state, visitedId: undefined };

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

/** Applies a change to one library. Does nothing if the library doesn't exist or the user can't edit it. */
function updateLibrary(id: string, change: (library: Library) => Library) {
    changeLibrary(id, library => (canEdit(library) ? change(library) : library));
}

/** The same for what everyone can change, because it is only about how the library is shown. */
function changeLibrary(id: string, change: (library: Library) => Library) {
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
    changeLibrary(libraryId, library => ({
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

/** Adds a book to the standard shelf. If that was deleted, the first one replaces it. */
export function addBook(libraryId: string, book: Omit<Book, 'id'>) {
    updateLibrary(libraryId, library => {
        const existing = library.shelves.find(shelf => shelf.id === library.id) ?? library.shelves[0];
        const target = existing ?? newShelves([nextShelfName(library)])[0];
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

/** Sets the reading status of a book. Does nothing if the user can't edit the book or it already has the status. */
export function setBookStatus(bookId: string, status: NonNullable<Book['status']>) {
    const changed = getAllBooks(state.libraries.filter(canEdit)).find(book => book.id === bookId);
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
