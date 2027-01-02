// path: src/constants/journal.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getPageAt, getPercent, openEntry, type JournalEntry } from './journal.ts';
import { createWork } from './work.ts';

const DUNE = { work: { ...createWork('Dune', 'Frank Herbert'), id: 'dune' } };

function createEntry(day: string, page: number, pageCount = 400): JournalEntry {
  return { ...DUNE, day, page, pageCount, note: 'Spice' };
}

function open(journal: JournalEntry[], day: string, edition?: JournalEntry['edition']) {
  const { page, pageCount, note } = openEntry(journal, { ...DUNE, edition }, day);
  return [page, pageCount, note];
}

test('a new entry starts where the user stopped before that day', () => {
  const journal = [createEntry('2027-01-05', 120), createEntry('2027-01-02', 50)];

  assert.deepEqual(open(journal, '2027-01-06'), [120, 400, '']);
  assert.deepEqual(open(journal, '2027-01-04'), [50, 400, '']);
  // The number of pages is known, although nothing was read yet.
  assert.deepEqual(open(journal, '2027-01-01'), [0, 400, '']);
});

test('a day that already has an entry goes on with it', () => {
  const entry = createEntry('2027-01-05', 400);
  assert.equal(openEntry([entry], DUNE, '2027-01-05'), entry);
});

test('a finished book starts from the beginning again', () => {
  assert.deepEqual(open([createEntry('2027-01-05', 400)], '2027-01-06'), [0, 400, '']);
});

test('the number of pages comes from the edition, or is a guess', () => {
  assert.deepEqual(open([], '2027-01-01', { id: 'ace', pageCount: 896 }), [0, 896, '']);
  assert.deepEqual(open([], '2027-01-01'), [0, 250, '']);
});

test('a typed percentage stays the same, and only the last page is 100 %', () => {
  for (const pageCount of [100, 250, 333, 896]) {
    for (let percent = 0; percent <= 100; percent++) {
      assert.equal(getPercent(createEntry('2027-01-01', getPageAt(percent, pageCount), pageCount)), percent);
    }
  }
  assert.equal(getPercent(createEntry('2027-01-01', 895, 896)), 99);
  assert.equal(getPageAt(150, 250), 250);
});
