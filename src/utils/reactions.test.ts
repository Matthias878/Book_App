import assert from 'node:assert/strict';
import { test } from 'node:test';

import { changeReaction } from './reactions.ts';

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

/** The reactions to the post in their order, with a star behind those of the user. */
function show([, { reactions, ownReactions }]: typeof POSTS) {
    return Object.entries(reactions).map(([emoji, count]) => (
        `${emoji}${count}${ownReactions.includes(emoji) ? '*' : ''}`
    )).join(' ');
}

test('only the post with the id gets the reaction, which keeps its place', () => {
    const changed = changeReaction(POSTS, '1', '🔥', true);

    assert.equal(changed[0], POSTS[0]);
    assert.equal(show(changed as typeof POSTS), '👍1* 🔥4* 📚2');
});

test('a new emoji comes first', () => {
    assert.equal(show(changeReaction(POSTS, '1', '🎉', true) as typeof POSTS), '🎉1* 👍1* 🔥3 📚2');
});

test('a reaction can be taken back', () => {
    const both = changeReaction(POSTS, '1', '🔥', true);

    assert.equal(show(changeReaction(both, '1', '🔥', false) as typeof POSTS), '👍1* 🔥3 📚2');
    assert.equal(show(changeReaction(both, '1', '👍', false) as typeof POSTS), '🔥4* 📚2');
});

test('nobody can react twice with the same emoji', () => {
    assert.deepEqual(changeReaction(POSTS, '1', '👍', true), POSTS);
    assert.deepEqual(changeReaction(POSTS, '1', '🔥', false), POSTS);
});
