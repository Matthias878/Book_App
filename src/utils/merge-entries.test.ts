// path: src/utils/merge-entries.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { CatalogueEntry } from '@/constants/work';
import { createWork } from '../constants/work.ts';
import { mergeEntries } from './merge-entries.ts';

function entry(title: string, author: string, isbns: string[], translatedTitles: Record<string, string> = {}): CatalogueEntry {
  return {
    work: { ...createWork(title, author), id: `${title} by ${author}`, translatedTitles },
    editions: isbns.map(isbn13 => ({ id: `edition ${isbn13}`, isbn13 })),
  };
}

const hobbit = entry('The Hobbit', 'J. R. R. Tolkien', ['1'], { de: 'Der Hobbit' });

test('a known work only gets the editions that it does not have', () => {
  const found = entry('Der Hobbit', 'John Ronald Reuel Tolkien', ['1', '2']);
  const { entries, newWorks, newEditions } = mergeEntries([hobbit], [found]);

  assert.deepEqual(newWorks, []);
  assert.deepEqual(newEditions, [{ work: hobbit.work, edition: found.editions[1] }]);
  assert.deepEqual(entries, [{ work: hobbit.work, editions: [hobbit.editions[0], found.editions[1]] }]);
});

test('the same title by someone else is another work', () => {
  const { newWorks } = mergeEntries([entry('Emma', 'Jane Austen', ['1'])], [entry('Emma', 'Charlotte Brontë', ['2'])]);
  assert.equal(newWorks.length, 1);
});

test('several editions of a new work become one entry with all titles', () => {
  const { entries, newWorks, newEditions } = mergeEntries([], [
    entry('The lord of the rings', 'J. R. R. Tolkien', ['1'], { de: 'Der Herr der Ringe' }),
    entry('Emma', 'Jane Austen', []),
    entry('The Lord of the Rings', 'J.R.R. Tolkien', ['2', '2'], { fr: 'Le Seigneur des anneaux' }),
  ]);

  assert.deepEqual(entries.map(({ editions }) => editions.length), [2, 0]);
  assert.deepEqual(newWorks[0].translatedTitles, { de: 'Der Herr der Ringe', fr: 'Le Seigneur des anneaux' });
  assert.deepEqual(newWorks, entries.map(({ work }) => work));
  assert.ok(newEditions.every(({ work }) => work.id === newWorks[0].id));
});

test('a translation without its original title is recognized by its ISBN', () => {
  const translation = { ...entry('Der Hobbit oder hin und zurück', 'J. R. R. Tolkien', ['1']), originalUnknown: true };
  const stranger = { ...entry('Butlers Djihad', 'Brian Herbert', ['3']), originalUnknown: true };
  const { entries, unmatched } = mergeEntries([], [translation, stranger, hobbit]);

  assert.deepEqual(entries.map(({ work }) => work.originalTitle), ['The Hobbit']);
  assert.deepEqual(unmatched, [stranger]);
});

test('with an original title, the same ISBN is not enough, because it can be the one of a set', () => {
  const { newWorks } = mergeEntries([hobbit], [entry('The Two Towers', 'J. R. R. Tolkien', ['1'])]);
  assert.equal(newWorks.length, 1);
});
