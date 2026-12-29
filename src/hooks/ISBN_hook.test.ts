// path: src/hooks/ISBN_hook.test.ts
import assert from 'node:assert/strict';
import { afterEach, mock, test } from 'node:test';

import { createEdition, createWork } from '../constants/work.ts';
import { fetchBookByIsbn } from './ISBN_hook.ts';

const ISBN = '9780060853983';

/** Lets the catalogue and Open Library answer with this. The German National Library knows no book. */
function answerWith({ known = null, docs = [], status = 200 }: { known?: object | null; docs?: object[]; status?: number }) {
  return mock.method(globalThis, 'fetch', async (input: string | URL | Request) => {
    const url = String(input);
    if (url.includes('dnb.de')) return new Response('<searchRetrieveResponse/>');
    if (url.includes('search.json')) return Response.json({ docs }, { status });
    if (url.includes('editions.json')) return Response.json({ entries: [{ key: '/books/OL1M', isbn_13: [ISBN] }] });
    return Response.json(url.endsWith('find_book_by_isbn') ? known : []);
  });
}

afterEach(() => mock.restoreAll());

test('a book of the catalogue is found without the other sources', async () => {
  const known = { work: createWork('Good Omens', 'Terry Pratchett'), edition: createEdition(ISBN) };
  const lookup = answerWith({ known });

  assert.deepEqual(await fetchBookByIsbn(ISBN), known);
  assert.equal(lookup.mock.callCount(), 1);
});

test('a new book is found by its ISBN', async () => {
  answerWith({ docs: [{ key: '/works/OL1W', title: 'Good Omens', author_name: ['Terry Pratchett', 'Neil Gaiman'] }] });

  const book = await fetchBookByIsbn(ISBN);
  assert.equal(book?.work.originalTitle, 'Good Omens');
  assert.equal(book.work.author, 'Terry Pratchett, Neil Gaiman');
  assert.equal(book.edition?.isbn13, ISBN);
});

test('an unknown book is not an error, but a failed lookup is', async () => {
  answerWith({});
  assert.equal(await fetchBookByIsbn(ISBN), null);

  mock.restoreAll();
  answerWith({ status: 503 });
  await assert.rejects(fetchBookByIsbn(ISBN), /Open Library failed \(503\)/);
});
