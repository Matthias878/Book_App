// path: src/constants/library.test.ts
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import {
    addBook,
    createLibrary,
    createNextShelf,
    createNumberedShelves,
    createShelf,
    getLibraryState,
    setBookStatus,
} from './library.ts';

const BOOK = { title: 'The Hobbit', author: 'J. R. R. Tolkien' };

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

// Every test starts with a new, empty library, which is selected automatically.
beforeEach(() => createLibrary('Test'));

test('a new library starts with one empty shelf', () => {
    assert.deepEqual(getShelfNames(), ['Test shelf']);
    assert.equal(getLibrary().shelves[0].books.length, 0);
});

test('a book without a shelf goes on the standard shelf', () => {
    addBook(getLibrary().id, BOOK);

    assert.equal(getLibrary().shelves[0].books[0].title, 'The Hobbit');
});

test('a book with a new shelf creates that shelf only once', () => {
    addBook(getLibrary().id, BOOK, 'Fantasy');
    addBook(getLibrary().id, BOOK, 'fantasy');

    assert.deepEqual(getShelfNames(), ['Test shelf', 'Fantasy']);
    assert.equal(getLibrary().shelves[1].books.length, 2);
});

test('numbered shelves skip names that are already used', () => {
    createShelf(getLibrary().id, 'Shelf 2');
    createNumberedShelves(getLibrary().id, 2);

    assert.deepEqual(getShelfNames(), ['Test shelf', 'Shelf 2', 'Shelf 1', 'Shelf 3']);
});

test('a long pull adds the next shelf at the top', () => {
    createNextShelf(getLibrary().id);
    createNextShelf(getLibrary().id);

    assert.deepEqual(getShelfNames(), ['Test shelf 3', 'Test shelf 2', 'Test shelf']);
});

test('a new status changes only that book', () => {
    addBook(getLibrary().id, BOOK);
    addBook(getLibrary().id, BOOK);
    setBookStatus(getLibrary().shelves[0].books[0].id, 'reading');

    assert.deepEqual(getLibrary().shelves[0].books.map(book => book.status), ['reading', undefined]);
});

test('shelves created at the same moment get different ids', () => {
    createShelf(getLibrary().id, 'Fantasy');
    createShelf(getLibrary().id, 'Holiday');

    const [, fantasy, holiday] = getLibrary().shelves;
    assert.notEqual(fantasy.id, holiday.id);
});
