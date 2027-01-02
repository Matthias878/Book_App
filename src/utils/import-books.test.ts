// path: src/utils/import-books.test.ts
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import type { CatalogueEntry } from '@/constants/work';
import { getPosts } from '../backend/api.ts';
import { createFirstLibraries, findOwnLibrary, getLibraryState } from '../constants/library.ts';
import { createWork } from '../constants/work.ts';
import { importBooks, type ImportedBook } from './import-books.ts';
import { toRows } from './library-rows.ts';

/** What the catalogue has, and how many times it was asked. */
let catalogue: CatalogueEntry[];
let requests: number;

globalThis.fetch = async () => {
  requests++;
  return Response.json(catalogue);
};

function createImported(id: string, title: string, shelf = 'Read', isbn13?: string): ImportedBook {
  return { shelf, work: { ...createWork(title, 'Frank Herbert'), id }, edition: { id, isbn13 } };
}

/** Each shelf with the ids of the works and editions on it. */
function show() {
  return findOwnLibrary('Goodreads')?.shelves.map(({ name, books }) => (
    [name, ...books.map(({ work, edition }) => [work.id, edition?.id])]
  ));
}

beforeEach(() => {
  catalogue = [];
  requests = 0;
  createFirstLibraries();
});

test('the books get a library with their shelves, which is a single activity', async () => {
  const before = (await getPosts()).length;
  await importBooks('Goodreads', [createImported('a', 'Dune'), createImported('b', 'Heretics', 'Will-read'), createImported('c', 'Children')]);

  assert.deepEqual(show(), [['Read', ['a', 'a'], ['c', 'c']], ['Will-read', ['b', 'b']]]);
  assert.equal(getLibraryState().active.libraryId, findOwnLibrary('Goodreads')?.id);
  assert.deepEqual((await getPosts()).slice(0, -before).map(({ text }) => text), ['Me has established the library Goodreads']);
});

test('works and editions of the catalogue are used, also for another edition of the same book', async () => {
  catalogue = [
    { work: { ...createWork('Dune', 'F. Herbert'), id: 'dune' }, editions: [{ id: 'ace', isbn13: '9780441172719' }] },
    { work: { ...createWork('Children of Dune', 'Frank Herbert'), id: 'children' }, editions: [{ id: 'heyne', isbn13: '9783453186859' }] },
  ];
  await importBooks('Goodreads', [
    createImported('a', 'Dune', 'Read', '9780441172719'),
    createImported('b', 'DUNE', 'Read', '9780593099322'),
    createImported('c', 'Die Kinder des Wüstenplaneten', 'Read', '9783453186859'),
    createImported('d', 'Heretics of Dune'),
    createImported('e', 'Heretics of Dune'),
  ]);

  assert.deepEqual(show(), [['Read', ['dune', 'ace'], ['dune', 'b-dune'], ['children', 'heyne'], ['d', 'd'], ['d', 'e-d']]]);
  // The database only accepts an edition together with its own work.
  const { editions, shelf_books: books } = toRows([findOwnLibrary('Goodreads')!], []);
  assert.ok(books.every(book => editions.some(({ id, work_id: workId }) => id === book.edition_id && workId === book.work_id)));
});

test('importing again only adds what is new', async () => {
  const books = [createImported('a', 'Dune'), createImported('b', 'Kinder', 'Read', '9783453186859')];
  catalogue = [{ work: { ...createWork('Children of Dune', 'Frank Herbert'), id: 'children' }, editions: [{ id: 'heyne', isbn13: '9783453186859' }] }];
  await importBooks('Goodreads', books);
  await importBooks('Goodreads', [...books, createImported('c', 'Heretics', 'read')]);

  assert.deepEqual(show(), [['Read', ['a', 'a'], ['children', 'heyne'], ['c', 'c']]]);
  assert.equal(getLibraryState().libraries.filter(({ name }) => name === 'Goodreads').length, 1);
});

test('many books are looked up in batches, and nothing is added if that fails', async () => {
  const books = Array.from({ length: 250 }, (_, index) => createImported(`${index}`, `Book ${index}`));
  await importBooks('Goodreads', books);
  assert.equal(requests, 3);

  createFirstLibraries();
  globalThis.fetch = async () => Response.json({ message: 'No internet' }, { status: 500 });
  await assert.rejects(importBooks('Goodreads', books), /No internet/);
  assert.equal(findOwnLibrary('Goodreads'), undefined);
});
