// path: src/utils/search-icons.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { searchIcons } from './search-icons.ts';

test('without a search, all icons are shown', () => {
  assert.ok(searchIcons('').length > 2000);
  assert.equal(searchIcons(' ').length, searchIcons('').length);
});

test('icons are found by the start of their name first, then by their search words', () => {
  const icons = searchIcons('Heart');

  assert.equal(icons[0], 'heart');
  assert.ok(icons.indexOf('heart-pulse') < icons.indexOf('book-heart'));
  assert.ok(searchIcons('museum').includes('landmark'));
});

test('all words have to fit, no matter in which order', () => {
  assert.ok(searchIcons('heart book').includes('book-heart'));
  assert.ok(!searchIcons('heart book').includes('heart'));
  assert.deepEqual(searchIcons('book-heart'), searchIcons('book heart'));
});

test('only the start of a word is found', () => {
  assert.ok(!searchIcons('andmark').length);
});
