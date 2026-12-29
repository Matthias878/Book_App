// path: src/utils/find-work.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createWork } from '../constants/work.ts';
import { findOrCreateWork } from './find-work.ts';

test('a work of the catalogue is found by its author and each of its titles', async t => {
  const dune = { ...createWork('Dune', 'Frank Herbert'), translatedTitles: { de: 'Der Wüstenplanet' } };
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json([createWork('Dune', 'Someone'), dune]));

  assert.deepEqual(await findOrCreateWork('dune', 'frank herbert'), dune);
  assert.deepEqual(await findOrCreateWork('Der Wüstenplanet', 'Frank Herbert'), dune);
  assert.equal(request.mock.calls[0].arguments[1]?.body, JSON.stringify({ search: 'dune frank herbert' }));

  const messiah = await findOrCreateWork('Dune Messiah', 'Frank Herbert');
  assert.equal(messiah.originalTitle, 'Dune Messiah');
  assert.notEqual(messiah.id, dune.id);
});

test('without internet, a work is new', async t => {
  t.mock.method(globalThis, 'fetch', async () => {
    throw new TypeError('Network request failed');
  });

  assert.equal((await findOrCreateWork('Dune', 'Frank Herbert')).originalTitle, 'Dune');
});
