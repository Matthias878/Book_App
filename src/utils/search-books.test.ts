// path: src/utils/search-books.test.ts
import assert from 'node:assert/strict';
import { afterEach, mock, test } from 'node:test';

import type { NewBook } from '@/constants/book';
import type { CatalogueEntry, Work } from '@/constants/work';
import { SOURCES, type BookSource } from '../backend/sources/index.ts';
import { setAccount } from '../constants/account.ts';
import { createWork } from '../constants/work.ts';
import { searchCatalogue, searchSources } from './search-books.ts';

const dune: Work = { ...createWork('Dune', 'Frank Herbert'), translatedTitles: { de: 'Der Wüstenplanet' } };
const messiah: CatalogueEntry = {
  work: createWork('Dune Messiah', 'Frank Herbert'),
  editions: [{ id: 'edition-1', isbn13: '9783453186842' }],
};

/** Lets the catalogue answer with this. Returns the names of the tables that something was added to. */
function mockCatalogue({ works = [], entries = [] }: { works?: Work[]; entries?: CatalogueEntry[] }) {
  const added: string[] = [];
  mock.method(globalThis, 'fetch', async (input: string | URL | Request) => {
    const { pathname } = new URL(String(input));
    const name = pathname.split('/').at(-1)!;
    if (name === 'search_works') return Response.json(works);
    if (name === 'find_works') return Response.json(entries);
    if (name === 'find_book_by_isbn') return Response.json(null);
    added.push(name);
    return new Response(null, { status: 201 });
  });
  return added;
}

/** Replaces the sources. */
function mockSources(...sources: BookSource[]) {
  const original = SOURCES.splice(0, SOURCES.length, ...sources);
  restore = () => SOURCES.splice(0, SOURCES.length, ...original);
}
let restore = () => {};

async function search(text: string) {
  let books: NewBook[] = [];
  let error: unknown;
  await searchSources(text, found => { books = found; }).catch(reason => { error = reason; });
  return { titles: books.map(({ work }) => work.originalTitle), books, error };
}

afterEach(() => {
  mock.restoreAll();
  restore();
  setAccount(null);
});

test('only a whole title is an exact result', async () => {
  mockCatalogue({ works: [dune] });
  assert.equal((await searchCatalogue('der wüstenplanet')).exact, true);
  assert.deepEqual(await searchCatalogue('wüstenplanet'), { books: [{ work: dune }], exact: false });
});

test('an ISBN that the catalogue does not have finds nothing', async () => {
  mockCatalogue({ works: [dune] });
  assert.deepEqual(await searchCatalogue('978-3-453-18684-2'), { books: [], exact: false });
});

test('with an account, what is found is added to the catalogue', async () => {
  const added = mockCatalogue({});
  mockSources(async (_, onFound) => onFound([messiah]));

  assert.deepEqual((await search('messiah')).titles, ['Dune Messiah']);
  assert.deepEqual(added, []);

  setAccount({ id: '1', name: 'Anna', handle: 'anna', email: 'anna@example.com' });
  await search('messiah');
  assert.deepEqual(added, ['works', 'editions']);
});

test('what the catalogue already has is shown, but not added again', async () => {
  setAccount({ id: '1', name: 'Anna', handle: 'anna', email: 'anna@example.com' });
  const added = mockCatalogue({ entries: [messiah] });
  mockSources(async (_, onFound) => onFound([{ work: createWork('Dune messiah', 'F. Herbert'), editions: messiah.editions }]));

  assert.equal((await search('messiah')).books[0].work.id, messiah.work.id);
  assert.deepEqual(added, []);
});

test('a translation waits for a source that knows its work, and is shown last if there is none', async () => {
  const translation = { work: createWork('Der Herr des Wüstenplaneten', 'Frank Herbert'), editions: messiah.editions, originalUnknown: true };
  const unknown = { work: createWork('Butlers Djihad', 'Brian Herbert'), editions: [], originalUnknown: true };
  mockCatalogue({});
  mockSources(async (_, onFound) => onFound([unknown, translation]), async (_, onFound) => onFound([messiah]));

  assert.deepEqual((await search('herbert')).titles, ['Dune Messiah', 'Butlers Djihad']);
});

test('an incomplete book is shown at once and keeps its place, but is only added when it is complete', async () => {
  setAccount({ id: '1', name: 'Anna', handle: 'anna', email: 'anna@example.com' });
  const added = mockCatalogue({});
  const other = { work: dune, editions: [] };
  const steps: { titles: string[]; added: number }[] = [];
  mockSources(async (_, onFound) => {
    await onFound([{ work: messiah.work, editions: [], incomplete: true }, { ...other, incomplete: true }]);
    await onFound([other]);
    await onFound([messiah]);
  });

  await searchSources('dune', books => (
    steps.push({ titles: books.map(({ work }) => work.originalTitle), added: added.length })
  ));
  const titles = ['Dune Messiah', 'Dune'];
  assert.deepEqual(steps, [{ titles, added: 0 }, { titles, added: 0 }, { titles, added: 1 }]);
  assert.deepEqual(added, ['works', 'works', 'editions']);
});

test('a book that two sources find at the same time is only added once', async () => {
  setAccount({ id: '1', name: 'Anna', handle: 'anna', email: 'anna@example.com' });
  const added = mockCatalogue({});
  const same = { ...messiah, work: { ...messiah.work, id: 'other-id' } };
  mockSources(async (_, onFound) => onFound([messiah]), async (_, onFound) => onFound([same]));

  assert.deepEqual((await search('messiah')).titles, ['Dune Messiah']);
  assert.deepEqual(added, ['works', 'editions']);
});

test('if a source fails, the others go on', async () => {
  mockCatalogue({});
  mockSources(async () => { throw new Error('offline'); }, async (_, onFound) => onFound([messiah]));

  const { titles, error } = await search('messiah');
  assert.deepEqual(titles, ['Dune Messiah']);
  assert.match(String(error), /offline/);
});

test('a search for an ISBN only finds the book with this edition', async () => {
  mockCatalogue({});
  mockSources(async (_, onFound) => onFound([messiah, { work: dune, editions: [] }]));

  assert.deepEqual((await search('978-3-453-18684-2')).books, [{ work: messiah.work, edition: messiah.editions[0] }]);
});
