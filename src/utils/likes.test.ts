// path: src/utils/likes.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getLikeStep } from './likes.ts';

test('each step has its first and its last number of likes', () => {
  const counts = [0, 1, 2, 3, 4, 10, 11, 74, 75, 250, 251, 9999];
  assert.deepEqual(counts.map(getLikeStep), [0, 0, 1, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
});
