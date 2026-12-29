// path: src/utils/honeycomb.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getClosest, getHexagon, getHoneycomb } from './honeycomb.ts';

const POINTS = getHoneycomb(2, 10);

test('two rings of 6 and 12 points lie around the middle', () => {
  const distances = POINTS.map(({ x, y }) => Math.hypot(x, y));

  assert.equal(POINTS.length, 19);
  assert.equal(distances[0], 0);
  assert.ok(distances.slice(1, 7).every(distance => Math.abs(distance - 10) < 0.001));
  assert.ok(distances.slice(7).every(distance => distance > 17 && distance < 20.001));
});

test('the corners of the hexagon are points of the outer ring', () => {
  for (const { x, y } of getHexagon(2, 10)) assert.ok(getClosest(POINTS, x, y, 0.001) >= 7);
});

test('the closest point is found, but only within reach', () => {
  assert.equal(getClosest(POINTS, 1, -2, 6), 0);
  assert.equal(getClosest(POINTS, 9, 1, 6), 4);
  assert.equal(getClosest(POINTS, 25, 0, 6), 13);
  assert.equal(getClosest(POINTS, 27, 0, 6), -1);
});
