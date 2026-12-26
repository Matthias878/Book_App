// path: src/utils/profile-gestures.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { continueTrail, opensProfile, startTrail } from './profile-gestures.ts';

const WIDTH = 390;

type Point = [x: number, y: number];

function trail([start, ...rest]: Point[]) {
  return rest.reduce((trail, point) => continueTrail(trail, ...point), startTrail(...start));
}

function line([fromX, fromY]: Point, [toX, toY]: Point) {
  return trail(Array.from({ length: 21 }, (_, step) => [
    fromX + ((toX - fromX) * step) / 20,
    fromY + ((toY - fromY) * step) / 20,
  ]));
}

/** The way of a thumb that turns around its base. At 0 degrees it points up, at 90 away from the side. */
function sweep(thumb: 'left' | 'right', fromDegrees: number, toDegrees: number, length = 230) {
  return trail(Array.from({ length: 21 }, (_, step) => {
    const angle = ((fromDegrees + ((toDegrees - fromDegrees) * step) / 20) * Math.PI) / 180;
    const x = length * Math.sin(angle);
    return [thumb === 'left' ? x : WIDTH - x, 600 - length * Math.cos(angle)];
  }));
}

const restingHand = line([380, 700], [377, 704]);

test('two fingers that pull down open the profile', () => {
  assert.ok(opensProfile([line([150, 200], [155, 300]), line([230, 180], [225, 290])], WIDTH));
});

test('one finger that pulls down does not', () => {
  const pull = line([200, 150], [205, 500]);
  assert.ok(!opensProfile([pull], WIDTH));
  assert.ok(!opensProfile([pull, restingHand], WIDTH));
});

test('two fingers in other directions do not', () => {
  assert.ok(!opensProfile([line([150, 500], [150, 300]), line([230, 500], [230, 300])], WIDTH));
  assert.ok(!opensProfile([line([300, 200], [100, 290]), line([350, 200], [150, 290])], WIDTH));
});

test('a thumb that sweeps down from its side opens the profile', () => {
  assert.ok(opensProfile([sweep('right', 10, 75)], WIDTH));
  assert.ok(opensProfile([sweep('left', 10, 75)], WIDTH));
  assert.ok(opensProfile([sweep('right', 20, 85, 200)], WIDTH));
});

test('the rest of the hand may touch the screen meanwhile', () => {
  assert.ok(opensProfile([restingHand, sweep('right', 10, 75)], WIDTH));
});

test('a thumb that scrolls or swipes does not', () => {
  // Straight down along the side, and diagonally.
  assert.ok(!opensProfile([line([350, 200], [320, 550])], WIDTH));
  assert.ok(!opensProfile([line([370, 200], [170, 400])], WIDTH));
  // To the next library, a little downwards.
  assert.ok(!opensProfile([sweep('right', 5, 50)], WIDTH));
  // The same curve upwards.
  assert.ok(!opensProfile([sweep('right', 75, 10)], WIDTH));
});

test('a curve from the middle of the screen does not', () => {
  assert.ok(!opensProfile([sweep('right', 35, 90)], WIDTH));
});
