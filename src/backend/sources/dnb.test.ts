// path: src/backend/sources/dnb.test.ts
import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';

import type { FoundEntry } from '@/constants/work';
import { searchDnb } from './dnb.ts';

/** Writes a record the way the German National Library does. A field is e.g. "245 a Title b Subtitle". */
function record(id: string, fields: [tag: string, ...parts: [code: string, text: string][]][], leader = '00000pam a2200000 cb4500') {
  const all: typeof fields = [['336', ['b', 'txt']], ...fields];
  return `<record xmlns="http://www.loc.gov/MARC21/slim"><leader>${leader}</leader><controlfield tag="001">${id}</controlfield>${
    all.map(([tag, ...parts]) => `<datafield tag="${tag}" ind1=" " ind2=" ">${
      parts.map(([code, text]) => `<subfield code="${code}">${text}</subfield>`).join('')
    }</datafield>`).join('')
  }</record>`;
}

async function search(t: TestContext, text: string, ...records: string[]) {
  const request = t.mock.method(globalThis, 'fetch', async () => new Response(
    `<searchRetrieveResponse xmlns="http://www.loc.gov/zing/srw/"><records>${records.join('')}</records></searchRetrieveResponse>`,
  ));
  const found: FoundEntry[] = [];
  await searchDnb({ text }, async entries => void found.push(...entries));

  return { found, query: new URL(String(request.mock.calls[0].arguments[0])).searchParams.get('query') };
}

const TOLKIEN: [string, ...[string, string][]] = ['100', ['a', 'Tolkien, J. R. R.'], ['4', 'aut']];

test('a translation belongs to the work with its uniform title', async t => {
  const { found: [{ work, editions, originalUnknown }], query } = await search(t, 'Türme, tolkien', record('1', [
    ['020', ['a', '9783608939828'], ['c', 'Broschur : EUR 18.00 (DE)'], ['9', '978-3-608-93982-8']],
    ['041', ['a', 'ger'], ['h', 'eng']],
    TOLKIEN,
    ['240', ['a', '\u0098The\u009c two towers']],
    ['245', ['a', '\u0098Die\u009c zwei Tu\u0308rme'], ['b', 'Roman']],
    ['250', ['a', '2. Auflage']],
    ['264', ['b', 'Klett-Cotta'], ['c', '11/2024']],
    ['300', ['a', '512 Seiten']],
    ['700', ['a', 'Krege, Wolfgang'], ['4', 'trl']],
  ]));

  assert.equal(query, '(tit="Türme" or per="Türme") and (tit="tolkien" or per="tolkien") and mat=books');
  assert.equal(originalUnknown, false);
  assert.equal(work.originalTitle, 'The two towers');
  assert.deepEqual(work.translatedTitles, { de: 'Die zwei Türme' });
  assert.equal(work.author, 'J. R. R. Tolkien');
  assert.deepEqual(editions, [{
    id: 'dnb-1',
    isbn10: '3608939822',
    isbn13: '9783608939828',
    format: 'paperback',
    name: '2. Auflage',
    language: 'de',
    translator: 'Wolfgang Krege',
    editor: undefined,
    publisher: 'Klett-Cotta',
    published: '2024-11',
    pageCount: 512,
  }]);
});

test('without a uniform title, only a translation has an unknown original title', async t => {
  const { found } = await search(t, 'x', 
    record('1', [['041', ['a', 'ger']], ['245', ['a', 'Der Zauberberg']]]),
    record('2', [['041', ['a', 'ger'], ['h', 'eng']], ['245', ['a', 'Der Hobbit oder hin und zurück']]]),
  );
  assert.deepEqual(found.map(({ originalUnknown }) => originalUnknown), [false, true]);
});

test('a volume has its own title and not the ISBN of its set', async t => {
  const { found: [{ work, editions }] } = await search(t, 'x', record('1', [
    ['020', ['a', '9783608987010'], ['q', 'Teil 1-3']],
    ['020', ['a', '9783453524347']],
    ['245', ['a', 'Der Wüstenplanet - die Legende'], ['n', '2.'], ['p', 'Der Kreuzzug : Roman / [dt. Übers. von Bernhard Kempen]']],
  ]));
  assert.equal(work.originalTitle, 'Der Kreuzzug');
  assert.equal(editions[0].isbn13, '9783453524347');
});

test('calendars, games and sets are not books, and the best title comes first', async t => {
  const { found } = await search(t, 'herr ringe',
    record('1', [['245', ['a', 'Das Quiz für Herr der Ringe-Fans']]]),
    record('2', [['245', ['a', 'Ruinen'], ['b', 'Der Herr der Ringe']]]),
    record('3', [['245', ['a', 'Der Herr der Ringe']]]),
    record('4', [['245', ['a', 'Herr der Ringe']]], '00000nam a2200000 ca4500'),
    record('5', [['245', ['a', 'Herr der Ringe']]]).replace('txt', 'sti'),
  );
  assert.deepEqual(found.map(({ work }) => work.originalTitle), [
    'Der Herr der Ringe', 'Das Quiz für Herr der Ringe-Fans', 'Ruinen',
  ]);
});
