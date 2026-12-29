// path: src/hooks/ISBN_hook.test.ts
import assert from 'node:assert/strict';
import { afterEach, mock, test } from 'node:test';

import { fetchBookByIsbn } from './ISBN_hook.ts';

/** Lets Open Library answer with this. */
function answerWith(body: object, status = 200) {
  return mock.method(globalThis, 'fetch', async () => Response.json(body, { status }));
}

afterEach(() => mock.restoreAll());

test('a book is found by its ISBN', async () => {
  const lookup = answerWith({
    'ISBN:9780060853983': { title: 'Good Omens', authors: [{ name: 'Terry Pratchett' }, { name: 'Neil Gaiman' }] },
  });

  assert.deepEqual(await fetchBookByIsbn('9780060853983'), {
    title: 'Good Omens',
    author: 'Terry Pratchett, Neil Gaiman',
  });
  assert.match(String(lookup.mock.calls[0].arguments[0]), /bibkeys=ISBN:9780060853983&/);
});

test('a book without authors can still be added', async () => {
  answerWith({ 'ISBN:1': { title: 'Beowulf' } });
  assert.deepEqual(await fetchBookByIsbn('1'), { title: 'Beowulf', author: 'Unknown author' });
});

test('an unknown book is not an error, but a failed lookup is', async () => {
  answerWith({});
  assert.equal(await fetchBookByIsbn('1'), null);

  mock.restoreAll();
  answerWith({}, 503);
  await assert.rejects(fetchBookByIsbn('1'), /Lookup failed \(503\)/);
});
