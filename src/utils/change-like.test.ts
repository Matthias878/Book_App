import assert from 'node:assert/strict';
import { test } from 'node:test';

import { changeLike } from './change-like.ts';

const POSTS = [
    { id: '2', likeCount: 5, liked: true },
    { id: '1', likeCount: 0, liked: false },
].map(post => ({ ...post, authorName: 'Anna', text: 'Hello', createdAt: '2026-12-24T10:00:00.000Z' }));

/** The likes of each post after one was changed, with a star if one is from the user. */
function show(id: string, liked: boolean) {
    return changeLike(POSTS, id, liked).map(post => `${post.likeCount}${post.liked ? '*' : ''}`);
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
