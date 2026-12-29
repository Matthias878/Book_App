// path: src/hooks/ISBN_hook.test.ts
import assert from 'node:assert/strict';
import { afterEach, mock, test } from 'node:test';

import { createEdition, createWork } from '../constants/work.ts';
import { fetchBookByIsbn } from './ISBN_hook.ts';

/** Lets the catalogue and Open Library answer with this. */
function answerWith({ known = null, openLibrary = {}, status = 200 }: { known?: object | null; openLibrary?: object; status?: number }) {
  return mock.method(globalThis, 'fetch', async (input: string | URL | Request) => {
    const url = String(input);
    if (url.includes('openlibrary.org')) return Response.json(openLibrary, { status });
    return Response.json(url.endsWith('find_book_by_isbn') ? known : []);
  });
}

afterEach(() => mock.restoreAll());

test('a book of the catalogue is found without Open Library', async () => {
  const known = { work: createWork('Good Omens', 'Terry Pratchett'), edition: createEdition('9780060853983') };
  const lookup = answerWith({ known });

  assert.deepEqual(await fetchBookByIsbn('9780060853983'), known);
  assert.equal(lookup.mock.callCount(), 1);
});

test('a new book is found by its ISBN', async () => {
  const lookup = answerWith({
    openLibrary: {
      'ISBN:9780060853983': { title: 'Good Omens', authors: [{ name: 'Terry Pratchett' }, { name: 'Neil Gaiman' }] },
    },
  });

  const book = await fetchBookByIsbn('9780060853983');
  assert.equal(book?.work.originalTitle, 'Good Omens');
  assert.equal(book.work.author, 'Terry Pratchett, Neil Gaiman');
  assert.equal(book.edition?.isbn13, '9780060853983');
  assert.match(String(lookup.mock.calls[1].arguments[0]), /bibkeys=ISBN:9780060853983&/);
});

test('a book without authors can still be added', async () => {
  answerWith({ openLibrary: { 'ISBN:1': { title: 'Beowulf' } } });
  assert.equal((await fetchBookByIsbn('1'))?.work.author, 'Unknown author');
});

test('an unknown book is not an error, but a failed lookup is', async () => {
  answerWith({});
  assert.equal(await fetchBookByIsbn('1'), null);

  mock.restoreAll();
  answerWith({ status: 503 });
  await assert.rejects(fetchBookByIsbn('1'), /Lookup failed \(503\)/);
});
