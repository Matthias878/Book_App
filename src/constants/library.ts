// path: src/constants/library.ts
import type { IconName } from '@/utils/search-icons';
// Not with '@/', because the tests run without the alias.
import { publishActivity } from '../backend/api.ts';
import { createId } from '../utils/create-id.ts';
import { isSameWork } from '../utils/find-work.ts';
import { createStore } from '../utils/store.ts';
import { OWN_ID, type Profile } from './account.ts';
import { getTitle, toUniqueWorks, type Book, type BookStatus, type NewBook } from './book.ts';
import { createEdition, createWork, type Work } from './work.ts';

// --------------------------------------------------
// Types
// --------------------------------------------------

type Shelf = {
  id: string;
  name: string;
  /** Without one, it is the DEFAULT_SHELF_ICON. */
  icon?: IconName;
  open: boolean;
  /** In the order they are shown. */
  books: Book[];
};

export type Editor = { id: string; handle: string };

/** Only the database changes them, as they are up to several people. See src/utils/editors.ts. */
export type LibraryRights = {
  /** Who can change the library besides its owner. */
  editors: Editor[];
  /** Who asked to become one of them. */
  requests: Editor[];
};

/** What the user has a library for. There is at most one library for each purpose. */
export type LibraryPurpose = 'personal' | 'wishlist';

export type Library = LibraryRights & {
  id: string;
  name: string;
  ownerId: string;
  /** Both are missing on the user's own libraries, because they can still change them. */
  ownerName?: string;
  ownerHandle?: string;
  purpose?: LibraryPurpose;
  /** In the order they are shown. */
  shelves: Shelf[];
};

/** Where a book stands. By default, this is the end of the standard shelf. */
export type BookPlace = { libraryId: string; shelfId?: string; index?: number };

/** A book that is not in the library yet, with the name of the shelf it goes on. */
export type ShelvedBook = NewBook & { shelf: string };

/** How a book was saved on the device before there were works and editions. */
type OldBook = { id: string; title: string; author: string; workId?: string; isbn?: string; status?: BookStatus };

type LibraryState = {
  /** Those of the user and those of others that the user added. */
  libraries: Library[];
  /** One of them that is only being looked at. It goes away when the next one is, or when the app restarts. */
  visitedId?: string;
  /** The selected library. It is still open which of its shelves is the active one. */
  active: { libraryId: string; shelfId?: string };
};

/** What every user starts with. The first one is selected. */
const FIRST_LIBRARIES: { name: string; purpose?: LibraryPurpose }[] = [
  { name: 'Personal', purpose: 'personal' },
  { name: 'Wishes', purpose: 'wishlist' },
  { name: 'Borrowed' },
  { name: 'Sold' },
];

export const DEFAULT_SHELF_ICON: IconName = 'library';

/** What the feed says when a book gets this status, followed by the book. */
const STATUS_ACTIVITIES: Record<BookStatus, string> = {
  'to-read': 'will read',
  'reading': 'has started to read',
  'sharable': 'is ready to share',
};

// --------------------------------------------------
// State
// --------------------------------------------------

// Stays empty until the greeting creates the first libraries.
const store = createStore<LibraryState>({ libraries: [], active: { libraryId: '' } });

export const getLibraryState = store.get;
export const subscribeLibraries = store.subscribe;

function changeState(change: Partial<LibraryState>) {
  store.set({ ...store.get(), ...change });
}

/** Changes one library. Does nothing if it doesn't exist. */
function changeLibrary(id: string, change: (library: Library) => Library) {
  if (!findLibrary(id)) return;

  changeState({
    libraries: store.get().libraries.map(library => (library.id === id ? change(library) : library)),
  });
}

/** The same for everything that only its owner and its editors can change. */
function editLibrary(id: string, change: (library: Library) => Library) {
  changeLibrary(id, library => (canEdit(library) ? change(library) : library));
}

function changeShelf(library: Library, id: string, change: (shelf: Shelf) => Shelf): Library {
  return { ...library, shelves: library.shelves.map(shelf => (shelf.id === id ? change(shelf) : shelf)) };
}

// --------------------------------------------------
// Libraries
// --------------------------------------------------

export function findLibrary(id: string) {
  return store.get().libraries.find(library => library.id === id);
}

/** The library of the user with this name. */
export function findOwnLibrary(name: string) {
  return store.get().libraries.find(library => isOwn(library) && library.name === name);
}

export function isOwn(library: Library) {
  return library.ownerId === OWN_ID;
}

/** Whether the user can change what is in a library. */
export function canEdit(library: Library) {
  return isOwn(library) || library.editors.some(({ id }) => id === OWN_ID);
}

/** Everyone who can change what is in a library, its owner first. The user has the handle of their profile. */
export function getEditors({ ownerId, ownerHandle = '', editors }: Library, profile: Profile): Editor[] {
  return [{ id: ownerId, handle: ownerHandle }, ...editors]
    .map(editor => (editor.id === OWN_ID ? { ...editor, handle: profile.handle } : editor))
    // A library that was saved before it had the handle of its owner doesn't know it.
    .filter(({ handle }) => handle);
}

/** All libraries except the one that is only being looked at. */
export function getKeptLibraries() {
  const { libraries, visitedId } = store.get();
  return libraries.filter(library => library.id !== visitedId);
}

/** Follows the name of a library to tell whose it is. Is empty for the user's own. */
export function getByline({ ownerName }: Library) {
  return ownerName ? ` by ${ownerName}` : '';
}

/** The books of all libraries, in the order they are shown. */
export function getAllBooks(libraries: Library[]) {
  return libraries.flatMap(library => library.shelves).flatMap(shelf => shelf.books);
}

/** The books in the user's own libraries. */
export function getOwnBooks(libraries: Library[]) {
  return getAllBooks(libraries.filter(isOwn));
}

/** What the user is reading, each work once. */
export function getReadingBooks(libraries: Library[]) {
  return toUniqueWorks(getOwnBooks(libraries).filter(({ status }) => status === 'reading'));
}

/** The user's own copy of a work. If there are several, it is the one they are reading. */
export function findOwnBook(work: Work) {
  const copies = getOwnBooks(store.get().libraries).filter(book => isSameWork(book.work, work));
  return copies.find(({ status }) => status === 'reading') ?? copies[0];
}

export function countBooks(library: Library) {
  return getAllBooks([library]).length;
}

/** A library of the user, with one empty shelf. This standard shelf has the id of its library. */
function newLibrary(name: string): Library {
  const id = createId('library');
  return {
    id,
    name,
    ownerId: OWN_ID,
    editors: [],
    requests: [],
    shelves: [{ id, name: 'Shelf 1', open: true, books: [] }],
  };
}

function updateBook(book: Book | OldBook): Book {
  if ('work' in book) return book;

  const { id, title, author, workId, isbn, status } = book;
  const work = createWork(title, author);
  return { id, work: { ...work, id: workId ?? work.id }, edition: isbn ? createEdition(isbn) : undefined, status };
}

/** Brings back the libraries that were saved on this device. */
export function restoreLibraries(saved: Library[]) {
  store.set({
    // Before libraries had an owner, all of them were the user's own.
    libraries: saved.map(library => ({
      ...library,
      ownerId: library.ownerId ?? OWN_ID,
      editors: library.editors ?? [],
      requests: library.requests ?? [],
      shelves: library.shelves.map(shelf => ({ ...shelf, books: shelf.books.map(updateBook) })),
    })),
    active: { libraryId: saved[0]?.id ?? '' },
  });
}

/** Creates the libraries that every user starts with. */
export function createFirstLibraries() {
  const libraries = FIRST_LIBRARIES.map(({ name, purpose }) => ({ ...newLibrary(name), purpose }));
  store.set({ libraries, active: { libraryId: libraries[0].id } });
}

/** Without any shelves given, it starts with an empty one. */
export function createLibrary(name: string, shelves?: Shelf[]) {
  const library = { ...newLibrary(name), ...(shelves && { shelves }) };

  changeState({
    libraries: [...store.get().libraries, library],
    active: { libraryId: library.id },
  });
  publishActivity(`has established the library ${name}`, { libraryIds: [library.id] });
}

/** Selects a library of someone else. Unless the user added it before, it is only there for a visit, as the last one. */
export function visitLibrary(library: Library) {
  if (findLibrary(library.id)) {
    // It may have changed since the last visit.
    changeLibrary(library.id, known => (canEdit(known) ? known : library));
    setActiveLibrary(library.id);
    return;
  }

  const { libraries, visitedId } = store.get();

  changeState({
    libraries: [...libraries.filter(({ id }) => id !== visitedId), library],
    // Otherwise, the changes of an editor would not be saved.
    visitedId: canEdit(library) ? undefined : library.id,
    active: { libraryId: library.id },
  });
}

/** Adds the visited library for good. */
export function keepVisitedLibrary() {
  const { visitedId } = store.get();
  const library = visitedId && findLibrary(visitedId);
  if (!library) return;

  changeState({ visitedId: undefined });
  publishActivity(
    `has added ${library.name} library${getByline(library)} to their libraries`,
    { libraryIds: [library.id] },
  );
}

/** Deletes a library of the user with all of its books, or takes one of someone else out of theirs. */
export function removeLibrary(id: string) {
  const { libraries, active } = store.get();
  const index = libraries.findIndex(library => library.id === id);
  if (index === -1) return;

  const others = libraries.filter(library => library.id !== id);
  const next = others[Math.max(0, index - 1)];
  changeState({ libraries: others, active: active.libraryId === id ? { libraryId: next?.id ?? '' } : active });
}

/** Renames a library of the user. Does nothing without a name. */
export function renameLibrary(id: string, name: string) {
  changeLibrary(id, library => (isOwn(library) && name.trim() ? { ...library, name: name.trim() } : library));
}

/** The library that was for this purpose before no longer is. */
export function designateLibrary(id: string, purpose: LibraryPurpose) {
  changeState({
    libraries: store.get().libraries.map(library => {
      if (library.id === id) return { ...library, purpose };
      return library.purpose === purpose ? { ...library, purpose: undefined } : library;
    }),
  });
}

/** Takes over the rights from the database. */
export function setLibraryRights(id: string, { editors, requests }: LibraryRights) {
  changeLibrary(id, library => ({ ...library, editors, requests }));
}

export function setActiveLibrary(id: string) {
  if (findLibrary(id)) changeState({ active: { libraryId: id } });
}

/** Selects the library before (-1) or after (1) the selected one, if there is one. */
export function stepActiveLibrary(step: 1 | -1) {
  const { libraries, active } = store.get();
  const index = libraries.findIndex(library => library.id === active.libraryId);
  const next = libraries[index + step];
  if (next) setActiveLibrary(next.id);
}

/** Replaces the libraries with the same ones in a new order. */
export function reorderLibraries(libraries: Library[]) {
  changeState({ libraries });
}

/**
 * Replaces all libraries with those of an account, and the visited one, if there is any.
 * The selected one stays selected if it is still there.
 */
export function replaceLibraries(kept: Library[], visited?: Library) {
  const { active } = store.get();
  const libraries = visited ? [...kept, visited] : kept;
  const stays = libraries.some(library => library.id === active.libraryId);

  store.set({
    libraries,
    visitedId: visited?.id,
    active: stays ? active : { libraryId: libraries[0]?.id ?? '' },
  });
}

// --------------------------------------------------
// Shelves
// --------------------------------------------------

/** Finds a shelf by its name, no matter how it is capitalized. */
function findShelf(library: Library, name: string) {
  return library.shelves.find(shelf => shelf.name.toLowerCase() === name.toLowerCase());
}

/** The first name of "Shelf 1", "Shelf 2", ... that is not in use. */
export function nextShelfName(library: Library) {
  let number = 1;
  while (findShelf(library, `Shelf ${number}`)) number++;

  return `Shelf ${number}`;
}

function nextShelf(library: Library): Shelf {
  return { id: createId('shelf'), name: nextShelfName(library), open: true, books: [] };
}

/** Adds a shelf with the next free number at the top. */
export function createNextShelf(libraryId: string) {
  editLibrary(libraryId, library => ({ ...library, shelves: [nextShelf(library), ...library.shelves] }));
}

/** Opens or closes a shelf. Everyone can do this, because it only changes how the library is shown. */
export function toggleShelf(libraryId: string, shelfId: string) {
  changeLibrary(libraryId, library => changeShelf(library, shelfId, shelf => ({ ...shelf, open: !shelf.open })));
}

/** Deletes a shelf and all books on it. */
export function deleteShelf(libraryId: string, shelfId: string) {
  editLibrary(libraryId, library => ({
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
  editLibrary(libraryId, library => (canRenameShelf(library, shelfId, name)
    ? changeShelf(library, shelfId, shelf => ({ ...shelf, name: name.trim() }))
    : library));
}

export function setShelfIcon(libraryId: string, shelfId: string, icon: IconName) {
  editLibrary(libraryId, library => changeShelf(library, shelfId, shelf => ({ ...shelf, icon })));
}

/** Replaces the shelves of a library, after one was moved. */
export function setShelves(libraryId: string, shelves: Shelf[]) {
  editLibrary(libraryId, library => ({ ...library, shelves }));
}

// --------------------------------------------------
// Books
// --------------------------------------------------

/** The shelf for books that were not put on another one. If the standard shelf was deleted, the first one replaces it. */
export function findStandardShelf({ id, shelves }: Library): Shelf | undefined {
  return shelves.find(shelf => shelf.id === id) ?? shelves[0];
}

/** Creates a shelf if the library has none. */
function shelveBook(library: Library, book: Book, { shelfId, index = Infinity }: Partial<BookPlace> = {}): Library {
  const filled = library.shelves.length ? library : { ...library, shelves: [nextShelf(library)] };
  const target = filled.shelves.find(shelf => shelf.id === shelfId) ?? findStandardShelf(filled)!;

  return changeShelf(filled, target.id, shelf => ({
    ...shelf,
    books: [...shelf.books.slice(0, index), book, ...shelf.books.slice(index)],
  }));
}

function unshelveBook(library: Library, bookId: string): Library {
  return {
    ...library,
    shelves: library.shelves.map(shelf => ({ ...shelf, books: shelf.books.filter(({ id }) => id !== bookId) })),
  };
}

/** Adds a book to the standard shelf. */
export function addBook(libraryId: string, book: NewBook) {
  editLibrary(libraryId, library => {
    const added = { ...book, id: createId('book') };
    publishActivity(
      `has added ${getTitle(book)} by ${book.work.author} to ${library.name} library`,
      { libraryIds: [library.id], workIds: [book.work.id] },
      added.id,
    );

    return shelveBook(library, added);
  });
}

/** Puts each book on the shelf with its name. Creates those that are missing, closed, because they can get very long. */
function shelveBooks(library: Library, books: ShelvedBook[]): Library {
  const names = [...new Set(books.map(book => book.shelf))];

  return names.reduce((library, name) => {
    const added = books
      .filter(book => book.shelf === name)
      .map(({ work, edition, status }) => ({ id: createId('book'), work, edition, status }));
    const known = findShelf(library, name);

    return known
      ? changeShelf(library, known.id, shelf => ({ ...shelf, books: [...shelf.books, ...added] }))
      : { ...library, shelves: [...library.shelves, { id: createId('shelf'), name, open: false, books: added }] };
  }, library);
}

/** Adds many books at once to the user's library with this name, and selects it. Creates it if there is none. */
export function addBooks(libraryName: string, books: ShelvedBook[]) {
  const known = findOwnLibrary(libraryName);
  if (known) setActiveLibrary(known.id);
  else createLibrary(libraryName, []);

  // Not an activity for each book, because they would flood the feed.
  editLibrary(store.get().active.libraryId, library => shelveBooks(library, books));
}

/** Replaces the books of a shelf with the same ones in a new order. */
export function reorderBooks(libraryId: string, shelfId: string, books: Book[]) {
  editLibrary(libraryId, library => changeShelf(library, shelfId, shelf => ({ ...shelf, books })));
}

export function findBookPlace(libraries: Library[], bookId: string): Required<BookPlace> | undefined {
  for (const library of libraries) {
    for (const shelf of library.shelves) {
      const index = shelf.books.findIndex(book => book.id === bookId);
      if (index !== -1) return { libraryId: library.id, shelfId: shelf.id, index };
    }
  }
}

/** The same libraries, but with one of their books in another place. */
export function withBookAt(libraries: Library[], bookId: string, place: BookPlace) {
  const from = findBookPlace(libraries, bookId);
  const book = getAllBooks(libraries).find(({ id }) => id === bookId);
  if (!from || !book || !libraries.some(({ id }) => id === place.libraryId)) return libraries;

  return libraries.map(library => {
    const others = library.id === from.libraryId ? unshelveBook(library, bookId) : library;
    return library.id === place.libraryId ? shelveBook(others, book, place) : others;
  });
}

/** Moves a book to another place. Does nothing if the user can't edit the library there or the one it comes from. */
export function moveBook(bookId: string, place: BookPlace) {
  const { libraries } = store.get();
  const from = findBookPlace(libraries, bookId);
  const involved = libraries.filter(({ id }) => id === from?.libraryId || id === place.libraryId);

  if (involved.every(canEdit)) changeState({ libraries: withBookAt(libraries, bookId, place) });
}

export function deleteBook(libraryId: string, bookId: string) {
  editLibrary(libraryId, library => unshelveBook(library, bookId));
}

/** Sets the reading status of a book. Does nothing if the user can't edit the book or it already has the status. */
export function setBookStatus(bookId: string, status: BookStatus) {
  const { libraries } = store.get();
  const changed = getAllBooks(libraries.filter(canEdit)).find(book => book.id === bookId);
  if (!changed || changed.status === status) return;

  changeState({
    libraries: libraries.map(library => ({
      ...library,
      shelves: library.shelves.map(shelf => ({
        ...shelf,
        books: shelf.books.map(book => (book.id === bookId ? { ...book, status } : book)),
      })),
    })),
  });
  publishActivity(
    `${STATUS_ACTIVITIES[status]} ${getTitle(changed)} by ${changed.work.author}`,
    { workIds: [changed.work.id] },
    bookId,
  );
}

/** Marks a book as being read and returns it. If the user doesn't have it yet, it joins their personal library first. */
export function startReading(book: NewBook) {
  if (!findOwnBook(book.work)) {
    const own = store.get().libraries.filter(isOwn);
    addBook((own.find(({ purpose }) => purpose === 'personal') ?? own[0]).id, book);
  }

  const copy = findOwnBook(book.work);
  setBookStatus(copy.id, 'reading');
  return copy;
}
