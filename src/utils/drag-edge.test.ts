// path: src/utils/drag-edge.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { continueReach, getPulledEdge, type Reach } from './drag-edge.ts';

/** Moves a finger to each of these places and tells at which edge it ends. */
function pull(...places: number[]) {
  return getPulledEdge(places.reduce<Reach | null>(continueReach, null)!, 36, 364);
}

test('only a finger that is pulled to an edge is there', () => {
  assert.equal(pull(200, 100), 0);
  assert.equal(pull(200, 10), -1);
  assert.equal(pull(200, 390), 1);
  assert.equal(pull(200, 10, 200), 0);
});

test('a finger that starts at an edge has to come back to it', () => {
  assert.equal(pull(10, 12, 8), 0);
  assert.equal(pull(10, 60, 10), -1);
  assert.equal(pull(390, 300, 390), 1);
});
