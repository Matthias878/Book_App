// path: src/utils/sectors.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  getClosestSector,
  getPointAt,
  getSectorPath,
  getSectorSpan,
  SECTOR_ANGLES,
  type Sector,
} from './sectors.ts';

const SECTORS = Object.keys(SECTOR_ANGLES) as Sector[];

test('the middle of each sector lies in its direction', () => {
  for (const sector of SECTORS) {
    assert.equal(getClosestSector(SECTORS, getPointAt(SECTOR_ANGLES[sector], 100)), sector);
  }
});

test('a movement chooses the closest sector, also where the angles start again', () => {
  assert.equal(getClosestSector(SECTORS, { x: 30, y: -40 }), 'up');
  assert.equal(getClosestSector(SECTORS, { x: 40, y: 10 }), 'right');
  assert.equal(getClosestSector(SECTORS, { x: 40, y: 30 }), 'downRight');
  assert.equal(getClosestSector(SECTORS, { x: -40, y: -1 }), 'left');
  assert.equal(getClosestSector(SECTORS, { x: -40, y: 1 }), 'left');
});

test('two sectors share the whole circle', () => {
  assert.equal(getClosestSector(['left', 'right'], { x: 1, y: -40 }), 'right');
  assert.equal(getClosestSector(['left', 'right'], { x: -1, y: 40 }), 'left');
});

test('sectors reach halfway to the ones next to them', () => {
  assert.deepEqual(getSectorSpan(SECTORS, 'up'), { start: -135, end: -45 });
  assert.deepEqual(getSectorSpan(['left', 'right'], 'right'), { start: -90, end: 90 });

  // Without one below, the left and the right one share its place.
  assert.deepEqual(
    (['left', 'up', 'right'] as const).map((sector, _index, sectors) => getSectorSpan([...sectors], sector)),
    [{ start: 90, end: 225 }, { start: -135, end: -45 }, { start: -45, end: 90 }],
  );

  // Two that share the place below also take a bit from the left and the right one.
  assert.deepEqual(getSectorSpan(['up', 'right', 'downRight', 'downLeft', 'left'], 'downRight'), { start: 22.5, end: 90 });
});

test('a single sector takes up the whole circle', () => {
  assert.equal(getClosestSector(['up'], { x: 1, y: 40 }), 'up');
  assert.deepEqual(getSectorSpan(['up'], 'up'), { start: -270, end: 90 });
});

test('the outline of a sector goes from its first to its last angle and back, each in two halves', () => {
  const show = (...args: Parameters<typeof getSectorPath>) => getSectorPath(...args)
    .replace(/-?\d+\.\d+(e-\d+)?/g, number => `${Math.round(+number)}`)
    .replaceAll('-0', '0');

  assert.equal(
    show({ start: -90, end: 90 }, 10, 20),
    'M 0 -20 A 20 20 0 0 1 20 0 A 20 20 0 0 1 0 20 L 0 10 A 10 10 0 0 0 10 0 A 10 10 0 0 0 0 -10 Z',
  );
  assert.equal(
    show({ start: -270, end: 90 }, 10, 20),
    'M 0 20 A 20 20 0 0 1 0 -20 A 20 20 0 0 1 0 20 L 0 10 A 10 10 0 0 0 0 -10 A 10 10 0 0 0 0 10 Z',
  );
});
