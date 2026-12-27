import assert from 'node:assert/strict';
import { test } from 'node:test';

import { changeReaction, getShownReactions } from './reactions.ts';

const POST = {
    id: '1',
    authorName: 'Anna',
    text: 'Hello',
    createdAt: '2026-12-24T10:00:00.000Z',
    likeCount: 0,
    liked: false,
    reactions: { '👍': 1, '🔥': 3, '📚': 2 },
    reaction: '👍',
};
const POSTS = [{ ...POST, id: '2' }, POST];

test('only the post with the id gets the reaction, which replaces the one before', () => {
    const [other, changed] = changeReaction(POSTS, '1', '🔥');

    assert.deepEqual(other, POSTS[0]);
    assert.deepEqual(changed.reactions, { '🔥': 4, '📚': 2 });
    assert.equal(changed.reaction, '🔥');
});

test('a reaction can be taken back and added again', () => {
    const without = changeReaction(POSTS, '1');
    assert.deepEqual(without[1].reactions, { '🔥': 3, '📚': 2 });
    assert.equal(without[1].reaction, undefined);

    assert.deepEqual(changeReaction(without, '1', '👍')[1].reactions, POST.reactions);
});

test('nobody can react twice with the same emoji', () => {
    assert.deepEqual(changeReaction(POSTS, '1', '👍'), POSTS);
});

test('the most frequent reactions are shown in their order, with the one of the user', () => {
    assert.deepEqual(getShownReactions(POST, 3), ['👍', '🔥', '📚']);
    assert.deepEqual(getShownReactions(POST, 2), ['👍', '🔥']);
    assert.deepEqual(getShownReactions({ ...POST, reaction: undefined }, 2), ['🔥', '📚']);
});
