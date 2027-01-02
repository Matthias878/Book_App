// path: src/utils/record-reading.test.ts
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { getJournal, setJournal, type JournalEntry } from '../constants/journal.ts';
import {
  addBook,
  createFirstLibraries,
  designateLibrary,
  getLibraryState,
  getReadingBooks,
  startReading,
} from '../constants/library.ts';
import { getReadingDays, setReadingDays } from '../constants/reading-days.ts';
import { createWork } from '../constants/work.ts';
import { toDayKey } from './month.ts';
import { recordReading } from './record-reading.ts';

const DUNE = { work: createWork('Dune', 'Frank Herbert') };
const EMMA = { work: createWork('Emma', 'Jane Austen') };

function createEntry(book: typeof DUNE, page: number, day = '2027-01-02'): JournalEntry {
  return { ...book, day, page, pageCount: 250, note: '' };
}

/** Each library that is not empty, with the titles and statuses of its books. */
function show() {
  return getLibraryState().libraries
    .map(({ name, shelves }) => [name, ...shelves.flatMap(({ books }) => books).map(({ work, status }) => `${work.originalTitle}: ${status}`)])
    .filter(([, ...books]) => books.length);
}

const getTitles = (items: { work: { originalTitle: string } }[]) => items.map(({ work }) => work.originalTitle);

beforeEach(() => {
  createFirstLibraries();
  setJournal([]);
  setReadingDays([]);
});

test('a book the user does not have joins their personal library', () => {
  designateLibrary(getLibraryState().libraries[2].id, 'personal');
  startReading(DUNE);

  assert.deepEqual(show(), [['Borrowed', 'Dune: reading']]);
});

test('a book the user has is only marked, also if the search has found it with another id', () => {
  addBook(getLibraryState().libraries[1].id, DUNE);
  const copy = startReading({ work: createWork('Dune', 'F. Herbert') });

  assert.equal(copy.work.id, DUNE.work.id);
  assert.deepEqual(show(), [['Wishes', 'Dune: reading']]);
});

test('a book that is in two libraries is only read once', () => {
  const [personal, wishes] = getLibraryState().libraries;
  for (const { id } of [personal, wishes]) addBook(id, { ...DUNE, status: 'reading' });
  startReading(EMMA);

  assert.deepEqual(getTitles(getReadingBooks(getLibraryState().libraries)), ['Dune', 'Emma']);
});

test('each book has one entry for a day, and the day is marked in the calendar', () => {
  recordReading([createEntry(DUNE, 10), createEntry(EMMA, 20)]);
  recordReading([createEntry(DUNE, 30)]);
  recordReading([createEntry(DUNE, 40, '2027-01-03')]);

  assert.deepEqual(getJournal().map(({ day, page }) => [day, page]), [['2027-01-02', 30], ['2027-01-02', 20], ['2027-01-03', 40]]);
  assert.deepEqual(getReadingDays().map(toDayKey), ['2027-01-02', '2027-01-03']);
});

test('a finished book can be shared, and is only finished once', () => {
  startReading(DUNE);
  startReading(EMMA);
  const finished = createEntry(DUNE, 250);

  assert.deepEqual(getTitles(recordReading([finished, createEntry(EMMA, 249)])), ['Dune']);
  assert.deepEqual(show(), [['Personal', 'Dune: sharable', 'Emma: reading']]);
  // E.g. to add a note later.
  assert.deepEqual(recordReading([{ ...finished, note: 'Great' }]), []);
});
