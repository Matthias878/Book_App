// path: src/constants/library.test.ts
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { getPosts } from '../backend/api.ts';
import { createExampleLibrary } from '../utils/example-library.ts';
import { getTitle } from './book.ts';
import {
  addBook,
  canEdit,
  countBooks,
  createFirstLibraries,
  createLibrary,
  createNextShelf,
  deleteBook,
  deleteShelf,
  designateLibrary,
  findBookPlace,
  getEditors,
  getLibraryState,
  keepVisitedLibrary,
  moveBook,
  removeLibrary,
  renameLibrary,
  renameShelf,
  reorderBooks,
  reorderLibraries,
  restoreLibraries,
  setActiveLibrary,
  setBookStatus,
  setShelfIcon,
  stepActiveLibrary,
  toggleShelf,
  visitLibrary,
  withBookAt,
  type Library,
} from './library.ts';
import { createWork } from './work.ts';

const BOOK = { work: createWork('The Hobbit', 'J. R. R. Tolkien') };
const OTHER_BOOK = { work: createWork('Dune', 'Frank Herbert') };

/** The library that is selected right now. */
function getLibrary() {
  const { libraries, active } = getLibraryState();
  const library = libraries.find(item => item.id === active.libraryId);
  assert.ok(library);

  return library;
}

function getShelfNames() {
  return getLibrary().shelves.map(shelf => shelf.name);
}

/** The titles on each shelf. */
function getTitles() {
  return getLibrary().shelves.map(shelf => shelf.books.map(getTitle));
}

// Every test starts with a new, empty library, which is selected automatically.
beforeEach(() => createLibrary('Test'));

test('a new library starts with one empty shelf', () => {
  assert.deepEqual(getShelfNames(), ['Shelf 1']);
  assert.equal(getLibrary().shelves[0].books.length, 0);
});

test('a book goes on the standard shelf', () => {
  addBook(getLibrary().id, BOOK);

  assert.deepEqual(getTitles(), [['The Hobbit']]);
});

test('without any shelf, a book gets a new one', () => {
  deleteShelf(getLibrary().id, getLibrary().shelves[0].id);
  addBook(getLibrary().id, BOOK);

  assert.deepEqual(getShelfNames(), ['Shelf 1']);
  assert.equal(countBooks(getLibrary()), 1);
});

test('without the standard shelf, a book goes on the first one', () => {
  createNextShelf(getLibrary().id);
  createNextShelf(getLibrary().id);
  deleteShelf(getLibrary().id, getLibrary().id);
  addBook(getLibrary().id, BOOK);

  assert.deepEqual(getShelfNames(), ['Shelf 3', 'Shelf 2']);
  assert.equal(getLibrary().shelves[0].books.length, 1);
});

test('a new shelf skips names that are already used', () => {
  renameShelf(getLibrary().id, getLibrary().shelves[0].id, 'shelf 2');
  createNextShelf(getLibrary().id);
  createNextShelf(getLibrary().id);

  assert.deepEqual(getShelfNames(), ['Shelf 3', 'Shelf 1', 'shelf 2']);
});

test('a shelf only gets a new name that is not empty or used by another one', () => {
  createNextShelf(getLibrary().id);
  const { id } = getLibrary().shelves[0];

  renameShelf(getLibrary().id, id, ' ');
  renameShelf(getLibrary().id, id, 'shelf 1');
  assert.deepEqual(getShelfNames(), ['Shelf 2', 'Shelf 1']);

  renameShelf(getLibrary().id, id, ' shelf two ');
  assert.deepEqual(getShelfNames(), ['shelf two', 'Shelf 1']);
});

test('a long pull adds the next shelf at the top', () => {
  createNextShelf(getLibrary().id);
  createNextShelf(getLibrary().id);

  assert.deepEqual(getShelfNames(), ['Shelf 3', 'Shelf 2', 'Shelf 1']);
});

test('stepping through the libraries stops at the last one', () => {
  const last = getLibrary();

  stepActiveLibrary(1);
  assert.equal(getLibrary(), last);

  stepActiveLibrary(-1);
  assert.equal(getLibraryState().libraries.at(-2), getLibrary());
});

test('a book moves to the end of another shelf', () => {
  const { id } = getLibrary();
  addBook(id, OTHER_BOOK);
  createNextShelf(id);
  const [top, standard] = getLibrary().shelves;
  moveBook(standard.books[0].id, { libraryId: id, shelfId: top.id });
  addBook(id, BOOK);
  assert.deepEqual(getTitles(), [['Dune'], ['The Hobbit']]);

  moveBook(getLibrary().shelves[1].books[0].id, { libraryId: id, shelfId: top.id });
  assert.deepEqual(getTitles(), [['Dune', 'The Hobbit'], []]);
});

test('a book moves to another library and back to its old place', () => {
  const from = getLibrary();
  addBook(from.id, OTHER_BOOK);
  addBook(from.id, BOOK);
  const { id } = getLibrary().shelves[0].books[0];
  const place = findBookPlace(getLibraryState().libraries, id);
  assert.deepEqual(place, { libraryId: from.id, shelfId: from.id, index: 0 });

  createLibrary('Without shelves', []);
  const { libraryId } = getLibraryState().active;
  moveBook(id, { libraryId });
  assert.deepEqual([getShelfNames(), getTitles()], [['Shelf 1'], [['Dune']]]);

  moveBook(id, place);
  assert.deepEqual(getTitles(), [[]]);
  setActiveLibrary(from.id);
  assert.deepEqual(getTitles(), [['Dune', 'The Hobbit']]);
});

test('a deleted book leaves the others where they are', () => {
  const { id } = getLibrary();
  addBook(id, OTHER_BOOK);
  addBook(id, BOOK);

  deleteBook(id, getLibrary().shelves[0].books[0].id);
  assert.deepEqual(getTitles(), [['The Hobbit']]);
});

test('books, shelf icons and libraries can be arranged', () => {
  const { id, shelves } = getLibrary();
  addBook(id, OTHER_BOOK);
  addBook(id, BOOK);

  reorderBooks(id, shelves[0].id, getLibrary().shelves[0].books.toReversed());
  assert.deepEqual(getTitles(), [['The Hobbit', 'Dune']]);

  setShelfIcon(id, shelves[0].id, 'castle');
  assert.equal(getLibrary().shelves[0].icon, 'castle');

  reorderLibraries(getLibraryState().libraries.toReversed());
  assert.equal(getLibraryState().libraries[0].id, id);
  assert.equal(getLibrary().id, id);
});

test('a library that does not exist is never selected', () => {
  const library = getLibrary();
  setActiveLibrary('nothing');
  assert.equal(getLibrary(), library);
});

test('a new status changes only that book', () => {
  addBook(getLibrary().id, BOOK);
  addBook(getLibrary().id, BOOK);
  setBookStatus(getLibrary().shelves[0].books[0].id, 'reading');

  assert.deepEqual(getLibrary().shelves[0].books.map(book => book.status), ['reading', undefined]);
});

test('shelves created at the same moment get different ids', () => {
  createNextShelf(getLibrary().id);
  createNextShelf(getLibrary().id);

  const [newest, older] = getLibrary().shelves;
  assert.notEqual(newest.id, older.id);
});

test('new libraries, new books and new statuses are published as activities', async () => {
  addBook(getLibrary().id, BOOK);
  const { id } = getLibrary().shelves[0].books[0];
  setBookStatus(id, 'reading');
  setBookStatus(id, 'reading');
  setBookStatus(id, 'sharable');

  const posts = await getPosts();
  assert.deepEqual(posts.slice(0, 4).map(post => post.text), [
    'Me is ready to share @The Hobbit by J. R. R. Tolkien',
    'Me has started to read @The Hobbit by J. R. R. Tolkien',
    'Me has added @The Hobbit by J. R. R. Tolkien to Test library',
    'Me has established the library Test',
  ]);
  assert.equal(posts[0].authorName, 'Me-activity');
  assert.deepEqual(posts.slice(0, 4).map(post => post.bookId), [id, id, id, undefined]);
});

test('every user starts with the same four libraries', () => {
  createFirstLibraries();

  assert.deepEqual(getLibraryState().libraries.map(library => library.name), ['Personal', 'Wishes', 'Borrowed', 'Sold']);
  assert.equal(getLibrary().name, 'Personal');
});

test('a visited library is the last one until the next visit, unless it is kept', () => {
  const [personal, wishes, borrowed] = ['Personal', 'Wishes', 'Borrowed'].map(name => createExampleLibrary('Anna', name));
  const own = getLibraryState().libraries;

  visitLibrary(personal);
  assert.equal(getLibrary(), personal);
  visitLibrary(wishes);
  assert.deepEqual(getLibraryState().libraries, [...own, wishes]);

  keepVisitedLibrary();
  visitLibrary(borrowed);
  visitLibrary(wishes);
  assert.deepEqual(getLibraryState().libraries, [...own, wishes, borrowed]);
  assert.equal(getLibrary(), wishes);
});

test('a library of someone else is up to date after another visit', () => {
  const library = createExampleLibrary('Anna', 'Personal');
  visitLibrary(library);
  keepVisitedLibrary();

  const renamed = { ...library, name: 'Favorites' };
  visitLibrary(renamed);
  assert.equal(getLibrary(), renamed);
});

test('only keeping a visited library is published, once', async () => {
  const getTexts = async () => (await getPosts()).map(post => post.text);
  const before = await getTexts();

  visitLibrary(createExampleLibrary('Ben', 'Personal'));
  keepVisitedLibrary();
  keepVisitedLibrary();

  assert.deepEqual(await getTexts(), ['Me has added Personal library by Ben to their libraries', ...before]);
});

test('the library of someone else can only be changed by its editors', () => {
  addBook(getLibrary().id, BOOK);
  const own = getLibrary();
  const library = createExampleLibrary('Clara', 'Personal');
  visitLibrary(library);
  assert.equal(canEdit(library), false);

  addBook(library.id, BOOK);
  createNextShelf(library.id);
  const { id: bookId } = library.shelves[0].books[0];
  setBookStatus(bookId, 'sharable');
  deleteBook(library.id, bookId);
  moveBook(bookId, { libraryId: own.id });
  assert.equal(getLibrary(), library);

  // A book can be shown there, but not moved.
  const { libraries } = getLibraryState();
  const ownBook = own.shelves[0].books[0].id;
  moveBook(ownBook, { libraryId: library.id });
  assert.equal(getLibraryState().libraries, libraries);
  assert.deepEqual(withBookAt(libraries, ownBook, { libraryId: library.id }).slice(-2).map(countBooks), [0, 2]);

  // This only changes how it is shown.
  toggleShelf(library.id, library.shelves[0].id);
  assert.equal(getLibrary().shelves[0].open, false);

  restoreLibraries([{ ...library, editors: [{ id: 'me', handle: 'me' }] }]);
  addBook(library.id, BOOK);
  assert.equal(countBooks(getLibrary()), countBooks(library) + 1);
});

test('a library that the user can edit is kept, because its changes have to be saved', () => {
  visitLibrary({ ...createExampleLibrary('Dora', 'Personal'), editors: [{ id: 'me', handle: 'me' }] });
  assert.equal(getLibraryState().visitedId, undefined);
});

test('the editors start with the owner, and the user has their current handle', () => {
  const library = { ...createExampleLibrary('Anna', 'Personal'), editors: [{ id: 'me', handle: 'old' }] };
  const profile = { name: 'Ben', handle: 'new' };

  assert.deepEqual(getEditors(library, profile).map(({ handle }) => handle), ['anna', 'new']);
  assert.deepEqual(getEditors(getLibrary(), profile).map(({ handle }) => handle), ['new']);
  // As it was saved by older versions of the app.
  assert.deepEqual(getEditors({ ...library, ownerHandle: undefined }, profile).map(({ handle }) => handle), ['new']);
});

test('after a library was removed, the one before it is selected', () => {
  createFirstLibraries();
  const [personal, wishes, borrowed] = getLibraryState().libraries;

  removeLibrary(borrowed.id);
  assert.equal(getLibrary(), personal);

  setActiveLibrary(wishes.id);
  removeLibrary(wishes.id);
  assert.equal(getLibrary(), personal);

  removeLibrary(personal.id);
  assert.deepEqual(getLibraryState().libraries.map(({ name }) => name), ['Sold']);
  assert.equal(getLibrary().name, 'Sold');
});

test('only the owner can rename a library, and it always has a name', () => {
  renameLibrary(getLibrary().id, ' Alexandria ');
  renameLibrary(getLibrary().id, ' ');
  assert.equal(getLibrary().name, 'Alexandria');

  visitLibrary({ ...createExampleLibrary('Emil', 'Personal'), editors: [{ id: 'me', handle: 'me' }] });
  renameLibrary(getLibrary().id, 'Mine');
  assert.equal(getLibrary().name, 'Personal');
});

test('there is only one library for each purpose', () => {
  createFirstLibraries();
  const purposes = () => getLibraryState().libraries.map(({ purpose }) => purpose);
  assert.deepEqual(purposes(), ['personal', 'wishlist', undefined, undefined]);

  designateLibrary(getLibraryState().libraries[2].id, 'wishlist');
  assert.deepEqual(purposes(), ['personal', undefined, 'wishlist', undefined]);

  designateLibrary(getLibraryState().libraries[2].id, 'personal');
  assert.deepEqual(purposes(), [undefined, undefined, 'personal', undefined]);
});

test('libraries that were saved without an owner belong to the user', () => {
  const { ownerId, editors, requests, ...saved } = getLibrary();
  restoreLibraries([saved as Library]);

  assert.deepEqual(getLibrary(), { ...saved, ownerId, editors, requests });
  assert.ok(canEdit(getLibrary()));
});

test('books that were saved before there were works get one', () => {
  const library = getLibrary();
  const books = [
    { id: 'a', title: 'Dune', author: 'Frank Herbert', workId: 'work-1', status: 'reading' },
    { id: 'b', title: 'Emma', author: 'Jane Austen', isbn: '9780141439587' },
  ];
  restoreLibraries([{ ...library, shelves: [{ ...library.shelves[0], books }] } as unknown as Library]);

  const [dune, emma] = getLibrary().shelves[0].books;
  assert.deepEqual([dune.work.id, dune.work.author, dune.edition, dune.status], ['work-1', 'Frank Herbert', undefined, 'reading']);
  assert.deepEqual([getTitle(emma), emma.edition?.isbn13], ['Emma', '9780141439587']);

  // From then on, they stay as they are.
  restoreLibraries([getLibrary()]);
  assert.deepEqual(getLibrary().shelves[0].books, [dune, emma]);
});
