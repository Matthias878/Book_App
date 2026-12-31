// path: src/utils/author-books.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createWork } from '../constants/work.ts';
import { getAuthorBooks } from './author-books.ts';

test('the books of the libraries come first, and each book is only there once', () => {
  const dune = { id: 'a', work: createWork('Dune', 'Frank Herbert') };
  const hellstrom = { id: 'b', work: createWork("Hellstrom's Hive", 'Frank Herbert') };
  const omens = { id: 'c', work: createWork('Good Omens', 'Terry Pratchett, Neil Gaiman') };
  const libraryBooks = [omens, dune, { ...dune, id: 'd' }];

  // The catalogue can have a work under another id.
  const works = [hellstrom.work, createWork('Dune', 'Frank Herbert')];
  const books = getAuthorBooks('Frank Herbert', libraryBooks, works);
  assert.deepEqual(books.map(({ work }) => work), [dune.work, hellstrom.work]);

  // Without internet, those of the libraries are still there.
  assert.deepEqual(getAuthorBooks('Neil Gaiman', libraryBooks, []), [omens]);
});
