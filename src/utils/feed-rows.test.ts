// path: src/utils/feed-rows.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getFeedRows } from './feed-rows.ts';

/** `3` answers `2`, which answers `1`. */
const POSTS = [
  { id: '4' },
  { id: '3', answerTo: '2' },
  { id: '2', answerTo: '1' },
  { id: '1' },
].map(post => ({ ...post, authorName: 'Anna', text: 'Hello', createdAt: '2026-12-24T10:00:00.000Z', likeCount: 0, liked: false, reactions: {}, ownReactions: [] }));

/** Each row as `id`, or as `id>answered id`. */
function show(openIds: string[]) {
  return getFeedRows(POSTS, openIds).map(({ post, answered }) => (
    answered ? `${post.id}>${answered.id}` : post.id
  ));
}

test('answers only show below an open post', () => {
  assert.deepEqual(show([]), ['4', '1']);
  assert.deepEqual(show(['1']), ['4', '1', '2>1']);
  assert.deepEqual(show(['1', '2']), ['4', '1', '2>1', '3>2']);
});

test('closing a post also hides the answers to its answers', () => {
  assert.deepEqual(show(['2']), ['4', '1']);
});

test('answers to answers are counted too', () => {
  assert.deepEqual(
    getFeedRows(POSTS, ['1', '2']).map(row => row.answerCount),
    [0, 2, 1, 0],
  );
});
