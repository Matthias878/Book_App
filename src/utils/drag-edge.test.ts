// path: src/utils/drag-edge.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { continueReach, getPulledEdge, type Reach } from './drag-edge.ts';

const WIDTH = 400;

/** Moves a finger to each of these places and tells at which side it ends. */
function pull(...places: number[]) {
  return getPulledEdge(places.reduce<Reach | null>(continueReach, null)!, WIDTH);
}

test('only a finger that is pulled to a side is there', () => {
  assert.equal(pull(200, 100), 0);
  assert.equal(pull(200, 10), -1);
  assert.equal(pull(200, 390), 1);
  assert.equal(pull(200, 10, 200), 0);
});

test('a finger that starts at a side has to come back to it', () => {
  assert.equal(pull(10, 12, 8), 0);
  assert.equal(pull(10, 60, 10), -1);
  assert.equal(pull(390, 300, 390), 1);
});
