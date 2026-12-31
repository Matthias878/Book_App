// path: src/utils/feed-rows.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { EXAMPLE_POST } from './example-post.ts';
import { getFeedRows } from './feed-rows.ts';

/** `3` answers `2`, which answers `1`. */
const POSTS = [
  { id: '4' },
  { id: '3', answerTo: '2' },
  { id: '2', answerTo: '1' },
  { id: '1' },
].map(post => ({ ...EXAMPLE_POST, ...post }));

/** Each row as `id`, or as `id>answered id`. */
function show(openIds: string[], posts = POSTS) {
  return getFeedRows(posts, openIds).map(({ post, answered }) => (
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

test('a hidden post is gone together with its answers', () => {
  const posts = POSTS.map(post => ({ ...post, hidden: post.id === '2' }));
  assert.deepEqual(show(['1', '2'], posts), ['4', '1']);
  assert.deepEqual(getFeedRows(posts, []).map(row => row.answerCount), [0, 0]);
});

test('the answers to a prepared post are there before it opens', () => {
  const showPrepared = (openIds: string[]) => (
    getFeedRows(POSTS, openIds, '1').filter(row => row.prepared).map(row => row.post.id)
  );

  assert.deepEqual(showPrepared([]), ['2']);
  // Whatever will be shown with it
  assert.deepEqual(showPrepared(['2']), ['2', '3']);
  assert.deepEqual(showPrepared(['1', '2']), []);
});
