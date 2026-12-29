// path: src/backend/sources/open-library.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { FoundEntry } from '@/constants/work';
import { searchOpenLibrary } from './open-library.ts';

test('a work is found at once, then with its editions, also with the one that was searched for', async t => {
  t.mock.method(globalThis, 'fetch', async (input: string | URL | Request) => {
    const { pathname } = new URL(String(input));
    if (pathname === '/search.json') {
      return Response.json({
        docs: [{ key: '/works/OL1W', title: 'Dune', author_name: ['Frank Herbert'], first_publish_year: 1965, editions: { docs: [{ key: '/books/OL2M', title: 'Der Wüstenplanet', language: ['ger'] }] } }],
      });
    }
    if (pathname === '/works/OL1W/editions.json') {
      return Response.json({ entries: [{ key: '/books/OL1M', title: 'Dune', languages: [{ key: '/languages/eng' }], publish_date: 'Dec 06, 2012' }] });
    }
    return Response.json({
      key: '/books/OL2M',
      title: 'Der Wüstenplanet',
      languages: [{ key: '/languages/ger' }],
      isbn_13: ['9783453317178'],
      physical_format: 'Mass Market Paperback',
      publishers: ['Heyne'],
      publish_date: '2016-01-11',
      number_of_pages: 800,
      contributors: [{ role: 'Translator', name: 'Jakob Schmidt' }, { role: 'Illustrator', name: 'Someone' }],
    });
  });

  const found: FoundEntry[] = [];
  await searchOpenLibrary({ text: '9783453317178', isbn: '9783453317178' }, async entries => void found.push(...entries));

  const work = {
    id: 'openlibrary-OL1W',
    originalTitle: 'Dune',
    translatedTitles: { de: 'Der Wüstenplanet' },
    author: 'Frank Herbert',
    tags: [],
    firstPublished: '1965',
  };
  assert.deepEqual(found[0], { work, editions: [], incomplete: true });
  assert.deepEqual(found[1].work, work);
  assert.equal(found[1].editions[0].published, '2012');
  assert.deepEqual(found[1].editions[1], {
    id: 'openlibrary-OL2M',
    isbn10: '3453317173',
    isbn13: '9783453317178',
    format: 'paperback',
    name: undefined,
    language: 'de',
    translator: 'Jakob Schmidt',
    publisher: 'Heyne',
    published: '2016-01-11',
    pageCount: 800,
  });
});
