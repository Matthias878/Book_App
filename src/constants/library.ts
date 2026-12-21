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
            { id: '1', title: 'Piranesi', author: 'Susanna Clarke', status: 'sharable' },
            { id: '2', title: 'The Night Circus', author: 'Erin Morgenstern', status: 'reading' },
            { id: '3', title: 'Circe', author: 'Madeline Miller', status: 'to-read' },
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