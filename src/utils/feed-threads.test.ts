// path: src/utils/feed-threads.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { EXAMPLE_POST } from './example-post.ts';
import { getThreads, threadFits, type FeedThread } from './feed-threads.ts';

/** `3` and `5` answer `2`, which answers `1`. */
const POSTS = [
  { id: '5', answerTo: '2' },
  { id: '4' },
  { id: '3', answerTo: '2' },
  { id: '2', answerTo: '1' },
  { id: '1' },
].map(post => ({ ...EXAMPLE_POST, ...post }));

const hide = (id: string) => POSTS.map(post => ({ ...post, hidden: post.id === id }));

/** Each post as its id and the number of answers, followed by its answers. */
function show(threads: FeedThread[]): string {
  return threads.map(({ post, answers, answerCount }) => (
    `${post.id}:${answerCount}${answers.length > 0 ? `(${show(answers)})` : ''}`
  )).join(' ');
}

test('each post has its answers below it, and those have theirs', () => {
  assert.equal(show(getThreads(POSTS)), '4:0 1:3(2:2(5:0 3:0))');
});

test('answers know which post they answer', () => {
  const [, { answered, answers }] = getThreads(POSTS);
  assert.equal(answered, undefined);
  assert.equal(answers[0].answered?.id, '1');
});

test('a hidden post keeps its place, but has no answers and does not count', () => {
  assert.equal(show(getThreads(hide('2'))), '4:0 1:0(2:0)');
  assert.equal(show(getThreads(hide('3'))), '4:0 1:2(2:1(5:0 3:0))');
  assert.equal(show(getThreads(hide('1'))), '4:0 1:0');
});

test('a post fits if one of its answers does', () => {
  const [four, one] = getThreads(POSTS);
  assert.equal(threadFits(one, ({ id }) => id === '5'), true);
  assert.equal(threadFits(four, ({ id }) => id === '5'), false);
});
