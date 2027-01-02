// path: src/constants/book.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getStatus, getTitle } from './book.ts';
import { createWork } from './work.ts';

test('a title is shown in the language of the edition', () => {
  const work = {
    ...createWork('Il nome della rosa', 'Umberto Eco'),
    translatedTitles: { en: 'The Name of the Rose', de: 'Der Name der Rose' },
  };

  assert.equal(getTitle({ work }), 'The Name of the Rose');
  assert.equal(getTitle({ work, edition: { id: '1', language: 'de' } }), 'Der Name der Rose');
  assert.equal(getTitle({ work, edition: { id: '1', language: 'it' } }), 'Il nome della rosa');
});

test('a book without a status will be read', () => {
  assert.deepEqual([getStatus({}), getStatus({ status: 'reading' })], ['to-read', 'reading']);
});
