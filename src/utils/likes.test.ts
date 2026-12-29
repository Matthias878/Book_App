// path: src/utils/likes.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { changeLike, getLikeStep } from './likes.ts';

const POSTS = [
  { id: '2', likeCount: 5, liked: true },
  { id: '1', likeCount: 0, liked: false },
].map(post => ({ ...post, authorName: 'Anna', text: 'Hello', createdAt: '2026-12-24T10:00:00.000Z', reactions: {}, ownReactions: [] }));

/** The likes of each post after one was changed, with a star if one is from the user. */
function show(id: string, liked: boolean) {
  return changeLike(POSTS, id, liked).map(post => `${post.likeCount}${post.liked ? '*' : ''}`);
}

test('each step has its first and its last number of likes', () => {
  const counts = [1, 2, 3, 4, 10, 11, 74, 75, 250, 251, 9999];
  assert.deepEqual(counts.map(getLikeStep), [0, 1, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
});

test('only the post with the id gets the like', () => {
  assert.deepEqual(show('1', true), ['5*', '1*']);
});

test('a like can be taken back', () => {
  assert.deepEqual(show('2', false), ['4', '0']);
});

test('nobody can like a post twice', () => {
  assert.deepEqual(show('2', true), ['5*', '0']);
  assert.deepEqual(show('1', false), ['5*', '0']);
});
