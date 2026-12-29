// path: src/utils/words.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isSameText, toWords } from './words.ts';

test('capital letters, accents and punctuation make no difference', () => {
  assert.deepEqual(toWords('Gabriel García-Márquez: »Übungen«'), ['gabriel', 'garcia', 'marquez', 'ubungen']);
  assert.ok(isSameText('The Lord of the Rings', 'The lord of the rings.'));
  assert.ok(!isSameText('The Lord of the Rings', 'The Rings of the Lord'));
});

test('other scripts have words too', () => {
  assert.deepEqual(toWords('ノルウェイの森 1'), toWords('ノルウェイの森、1'));
  assert.deepEqual(toWords('...'), []);
});
