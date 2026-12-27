// path: src/utils/nervous-typing.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { typeNervously } from './nervous-typing.ts';

const TEXT = 'Hallo, ich bin Huga👋🏼\nUuuund wer bist du?';

/** Always the same "random" numbers. */
function createRandom(seed: number) {
    return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

/** What can be seen after each key. */
function show(text: string, seed: number) {
    return typeNervously(text, createRandom(seed)).map(({ typed, wrong }) => text.slice(0, typed) + wrong);
}

const SEEDS = Array.from({ length: 50 }, (_, index) => index + 1);

test('the text is complete in the end', () => {
    for (const seed of SEEDS) assert.equal(show(TEXT, seed).at(-1), TEXT);
});

test('something is always mistyped and corrected', () => {
    for (const seed of SEEDS) assert.ok(show(TEXT, seed).some(shown => !TEXT.startsWith(shown)));
});

test('every key adds or deletes a single character', () => {
    for (const seed of SEEDS) {
        const lengths = show(TEXT, seed).map(shown => [...shown.replace('🏼', '')].length);
        lengths.slice(1).forEach((length, index) => assert.equal(Math.abs(length - lengths[index]), 1));
    }
});

test('an emoji appears together with its colour', () => {
    for (const seed of SEEDS) assert.ok(show(TEXT, seed).every(shown => !shown.endsWith('👋')));
});
