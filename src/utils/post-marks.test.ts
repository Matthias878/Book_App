// path: src/utils/post-marks.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { EXAMPLE_POST } from './example-post.ts';
import { changeMark } from './post-marks.ts';

const POSTS = [
  { id: '2', likeCount: 5, liked: true },
  { id: '1', likeCount: 0, liked: false },
].map(post => ({ ...EXAMPLE_POST, ...post }));

/** The likes of each post after one was changed, with a star if one is from the user. */
function show(id: string, liked: boolean) {
  return changeMark(POSTS, id, 'liked', liked).map(post => `${post.likeCount}${post.liked ? '*' : ''}`);
}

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

test('hiding a post is counted on its own', () => {
  const [hidden, other] = changeMark(POSTS, '2', 'hidden', true);
  assert.deepEqual(hidden, { ...POSTS[0], hidden: true, hiddenCount: 1 });
  assert.equal(other, POSTS[1]);
});
