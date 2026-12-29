// path: src/utils/search-emojis.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { LIKE, REACTIONS } from '../constants/post.ts';
import { searchEmojis } from './search-emojis.ts';

test('all emojis but the like can be found', () => {
  const emojis = searchEmojis('');

  assert.ok(emojis.length > 1900);
  assert.ok(REACTIONS.every(emoji => emojis.includes(emoji)));
  assert.ok(!emojis.includes(LIKE));
});

test('emojis are found by their name first, then by their other words', () => {
  assert.equal(searchEmojis('Books')[0], '📚');
  assert.equal(searchEmojis('red heart')[0], '❤️');
  assert.ok(searchEmojis('library').includes('📚'));
});
