import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Post } from '@/constants/post';
import { changeReaction, sortReactions } from './reactions.ts';

const POST = {
    authorName: 'Anna',
    text: 'Hello',
    createdAt: '2026-12-24T10:00:00.000Z',
    likeCount: 0,
    liked: false,
    reactions: { '👍': 1, '🔥': 3, '📚': 2 },
    ownReactions: ['👍'],
};
const POSTS = [{ ...POST, id: '2' }, { ...POST, id: '1' }];

/** The reactions to the post in the order in which they are shown, with a star behind those of the user. */
function show([, post]: Post[]) {
    return sortReactions(post).map(([emoji, count]) => (
        `${emoji}${count}${post.ownReactions.includes(emoji) ? '*' : ''}`
    )).join(' ');
}

test('the most frequent reactions come first', () => {
    assert.equal(show(POSTS), '🔥3 📚2 👍1*');
    assert.equal(show(changeReaction(POSTS, '1', '📚', true)), '📚3* 🔥3 👍1*');
});

test('only the post with the id gets the reaction', () => {
    const changed = changeReaction(POSTS, '1', '🔥', true);

    assert.equal(changed[0], POSTS[0]);
    assert.equal(show(changed), '🔥4* 📚2 👍1*');
    assert.equal(show(changeReaction(POSTS, '1', '🎉', true)), '🔥3 📚2 👍1* 🎉1*');
});

test('a reaction can be taken back', () => {
    const both = changeReaction(POSTS, '1', '🔥', true);

    assert.equal(show(changeReaction(both, '1', '🔥', false)), '🔥3 📚2 👍1*');
    assert.equal(show(changeReaction(both, '1', '👍', false)), '🔥4* 📚2');
});

test('nobody can react twice with the same emoji', () => {
    assert.deepEqual(changeReaction(POSTS, '1', '👍', true), POSTS);
    assert.deepEqual(changeReaction(POSTS, '1', '🔥', false), POSTS);
});
