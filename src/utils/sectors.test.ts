// path: src/utils/sectors.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getClosestSector, getPointAt, getSectorPath, SECTOR_ANGLES, type Sector } from './sectors.ts';

const SECTORS = Object.keys(SECTOR_ANGLES) as Sector[];

test('the middle of each sector lies in its direction', () => {
  for (const sector of SECTORS) {
    assert.equal(getClosestSector(SECTORS, getPointAt(SECTOR_ANGLES[sector], 100)), sector);
  }
});

test('a movement chooses the closest sector, also where the angles start again', () => {
  assert.equal(getClosestSector(SECTORS, { x: 30, y: -40 }), 'up');
  assert.equal(getClosestSector(SECTORS, { x: 40, y: 30 }), 'right');
  assert.equal(getClosestSector(SECTORS, { x: -40, y: -1 }), 'left');
  assert.equal(getClosestSector(SECTORS, { x: -40, y: 1 }), 'left');
});

test('two sectors share the whole circle', () => {
  assert.equal(getClosestSector(['left', 'right'], { x: 1, y: -40 }), 'right');
  assert.equal(getClosestSector(['left', 'right'], { x: -1, y: 40 }), 'left');
});

test('the outline of a sector goes from its first to its last angle and back', () => {
  const path = getSectorPath('right', 90, 10, 20).replace(/-?\d+\.\d+(e-\d+)?/g, number => `${Math.round(+number)}`);
  assert.equal(path.replaceAll('-0', '0'), 'M 0 -20 A 20 20 0 0 1 0 20 L 0 10 A 10 10 0 0 0 0 -10 Z');
});
