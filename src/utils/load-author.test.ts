// path: src/utils/load-author.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addBook, countBooks, createFirstLibraries, getAllBooks, getLibraryState, visitLibrary } from '../constants/library.ts';
import { createWork, type Work } from '../constants/work.ts';
import { loadAuthor } from './load-author.ts';

const HERBERT = { name: 'Frank Herbert', handle: 'frankherbert' };

const getTitles = (books: { work: Work }[]) => books.map(({ work }) => work.originalTitle);

test('an author has the libraries of every user, and one with all of their books', async t => {
  const works = [createWork("Hellstrom's Hive", 'Frank Herbert'), createWork('Dune', 'Frank Herbert')];
  t.mock.method(globalThis, 'fetch', async () => Response.json(works.map(work => ({ work_json: work }))));

  createFirstLibraries();
  const { libraryId } = getLibraryState().active;
  // The first one is in the catalogue under another id, the second one is missing there.
  addBook(libraryId, { work: createWork('Dune', 'Frank Herbert'), status: 'reading' });
  addBook(libraryId, { work: createWork('The Lazarus Effect', 'Bill Ransom, Frank Herbert') });
  addBook(libraryId, { work: createWork('Emma', 'Jane Austen') });

  const { libraries, recentBooks } = await loadAuthor(HERBERT);
  const [written, ...others] = libraries;
  assert.deepEqual(libraries.map(({ name }) => name), ['Written', 'Personal', 'Wishes', 'Borrowed', 'Sold']);
  assert.deepEqual(getTitles(getAllBooks([written])), ["Hellstrom's Hive", 'Dune', 'The Lazarus Effect']);
  assert.ok(others.every(library => countBooks(library) === 0));
  // The status is only the user's own.
  assert.ok(recentBooks.every(book => !book.status));

  // The next visit shows what was added to the catalogue since.
  visitLibrary(written);
  works.push(createWork('Dune Messiah', 'Frank Herbert'));
  const [newer] = (await loadAuthor(HERBERT)).libraries;
  visitLibrary(newer);
  assert.equal(getLibraryState().libraries.find(({ id }) => id === written.id), newer);
});
