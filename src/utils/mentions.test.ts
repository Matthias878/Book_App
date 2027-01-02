// path: src/utils/mentions.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { findHandles, findTyped, findUnknownHandles, keepLinked, splitPost } from './mentions.ts';

const DUNE = { id: 'dune', title: 'Dune' };
const MESSIAH = { id: 'messiah', title: 'Dune Messiah' };
const ANNA = { name: 'Anna', handle: 'anna_reads' };

test('a text has a handle after each @', () => {
  assert.deepEqual(findHandles('@ben_and_coffee, ask @Anna! Not me@home.'), ['ben_and_coffee', 'anna']);
});

test('people are linked with their name and books with their title', () => {
  assert.deepEqual(splitPost({ text: '@Anna_reads, is @Dune good?', mentions: { people: [ANNA], works: [DUNE] } }), [
    { text: '@Anna', handle: 'anna_reads' },
    { text: ', is ' },
    { text: '@Dune', workId: 'dune' },
    { text: ' good?' },
  ]);
});

test('only whole titles and handles after an @ are linked', () => {
  const mentions = { people: [ANNA], works: [DUNE, MESSIAH] };

  for (const text of ['Dune', 'me@Dune', '@Dunes', '@Düne', '@anna', '@anna_reads_more']) {
    assert.deepEqual(splitPost({ text, mentions }), [{ text }]);
  }
  assert.deepEqual(splitPost({ text: '@Dune Messiah', mentions }), [{ text: '@Dune Messiah', workId: 'messiah' }]);
  assert.deepEqual(splitPost({ text: 'No links' }), [{ text: 'No links' }]);
});

test('of two books with the same title, the first one is linked', () => {
  const mentions = { works: [DUNE, { id: 'other', title: 'Dune' }] };
  assert.deepEqual(keepLinked({ text: '@Dune', mentions }).works, [DUNE]);
});

test('a title is no handle', () => {
  assert.deepEqual(findUnknownHandles({ text: '@Dune by @frank', mentions: { works: [DUNE] } }), ['frank']);
  assert.deepEqual(findUnknownHandles({ text: '@anna_reads and @ben', mentions: { people: [ANNA] } }), ['ben']);
});

test('what is typed after an @ can have several words', () => {
  assert.equal(findTyped({ text: 'I read @Norwegian Wo' }), 'Norwegian Wo');
  assert.equal(findTyped({ text: '@Dune or @Dune Mess' }), 'Dune Mess');

  for (const text of ['', 'I read', 'I read @', 'At @ home', 'me@home', '@Dune\nNext']) {
    assert.equal(findTyped({ text }), '');
  }
});

test('behind a link, nothing is typed anymore', () => {
  const mentions = { works: [DUNE] };
  assert.equal(findTyped({ text: '@Dune', mentions }), '');
  assert.equal(findTyped({ text: '@Dune is', mentions }), '');
  assert.equal(findTyped({ text: '@Dun', mentions }), 'Dun');
  assert.equal(findTyped({ text: '@Dune and @An', mentions }), 'An');
});

test('only what is still in the text stays mentioned', () => {
  const mentions = { people: [ANNA], libraryIds: ['library'], works: [DUNE, MESSIAH] };
  assert.deepEqual(keepLinked({ text: 'Read @Dune!', mentions }), { people: [], libraryIds: ['library'], works: [DUNE] });
});
