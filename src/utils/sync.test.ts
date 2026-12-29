// path: src/utils/sync.test.ts
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import type { Library } from '@/constants/library';
import { getAccount, setAccount } from '../constants/account.ts';
import {
  addBook,
  createFirstLibraries,
  createNextShelf,
  deleteShelf,
  getLibraryState,
  replaceLibraries,
} from '../constants/library.ts';
import { getReadingDays } from '../constants/reading-days.ts';
import { leaveAccount, setSynced, syncAccount } from './sync.ts';

const ACCOUNT = { id: 'anna-id', name: 'Anna', handle: 'anna', email: 'anna@example.com' };
const DUNE = { title: 'Dune', author: 'Frank Herbert' };

/** What the account has. The fake backend returns it, but doesn't change it. */
let remote: Library[];
/** What was sent, e.g. "POST books Dune" or "DELETE shelves". */
let sent: string[];
/** Is called before each answer. */
let onRequest: (request: string) => Response | void;

globalThis.fetch = async (input, init) => {
  const table = new URL(String(input)).pathname.split('/').pop();
  if (table === 'get_libraries') {
    onRequest('load');
    return Response.json(remote);
  }
  if (init?.method === 'GET' || table === 'logout') return Response.json([]);

  const rows = init?.body ? JSON.parse(String(init.body)) : [];
  const names = rows.map((row: { name?: string; title?: string }) => row.name ?? row.title);
  const request = [init?.method, table, ...names].join(' ');
  sent.push(request);
  return onRequest(request) ?? new Response(null, { status: 204 });
};

function createRemote(name: string, titles: string[]): Library {
  const books = titles.map(title => ({ id: `${name}-${title}`, title, author: 'Someone' }));
  return { id: name, name, ownerId: ACCOUNT.id, editorIds: [], shelves: [{ id: name, name: 'Shelf 1', open: true, books }] };
}

function getLibraries() {
  return getLibraryState().libraries;
}

/** Each library with its books. */
function show() {
  return getLibraries().map(({ name, shelves }) => [name, ...shelves.flatMap(shelf => shelf.books).map(book => book.title)]);
}

beforeEach(() => {
  remote = [];
  sent = [];
  onRequest = () => {};
  setSynced(null);
  replaceLibraries([]);
  setAccount(ACCOUNT);
});

test('a new account gets the libraries of the device', async () => {
  createFirstLibraries();
  addBook(getLibraries()[0].id, DUNE);
  // Ends before the libraries of the account are loaded again, which the fake backend doesn't have.
  let loads = 0;
  onRequest = request => {
    if (request === 'load' && ++loads === 2) throw new Error('No internet');
  };
  await assert.rejects(syncAccount());

  assert.deepEqual(sent, [
    'POST libraries Personal Wishes Borrowed Sold',
    'POST shelves Shelf 1 Shelf 1 Shelf 1 Shelf 1',
    'POST books Dune',
  ]);
  assert.deepEqual(show(), [['Personal', 'Dune'], ['Wishes'], ['Borrowed'], ['Sold']]);
});

test('on a new device, the empty libraries make room for those of the account', async () => {
  remote = [createRemote('Alexandria', ['Emma'])];
  createFirstLibraries();
  await syncAccount();

  assert.deepEqual(show(), [['Alexandria', 'Emma']]);
  assert.equal(getLibraryState().active.libraryId, 'Alexandria');
  assert.deepEqual(sent, []);
});

test('only what changed is sent', async () => {
  remote = [createRemote('Alexandria', ['Emma'])];
  await syncAccount();

  createNextShelf('Alexandria');
  addBook('Alexandria', DUNE);
  onRequest = request => {
    // Another change while the first ones are on their way is not lost.
    if (request === 'load') addBook('Alexandria', { title: 'Emil', author: 'Erich Kästner' });
  };
  await syncAccount();

  assert.deepEqual(sent, ['POST shelves Shelf 2 Shelf 1', 'POST books Dune']);
  assert.deepEqual(show(), [['Alexandria', 'Emma', 'Dune', 'Emil']]);
});

test('a removed shelf takes its books with it', async () => {
  remote = [createRemote('Alexandria', ['Emma'])];
  await syncAccount();
  deleteShelf('Alexandria', 'Alexandria');
  await syncAccount();

  assert.deepEqual(sent, ['DELETE shelves']);
});

test('a shelf that another device removed comes back for a new book', async () => {
  remote = [createRemote('Alexandria', ['Emma'])];
  await syncAccount();

  addBook('Alexandria', DUNE);
  remote = [{ ...remote[0], shelves: [] }];
  onRequest = request => {
    if (sent.length === 1 && request !== 'load') return Response.json({ message: 'No shelf' }, { status: 403 });
  };
  await syncAccount();

  assert.deepEqual(sent, ['POST books Dune', 'POST shelves Shelf 1', 'POST books Emma Dune']);
});

test('without internet, nobody can log out and lose changes', async () => {
  remote = [createRemote('Alexandria', [])];
  await syncAccount();
  addBook('Alexandria', DUNE);
  onRequest = () => {
    throw new Error('No internet');
  };

  await assert.rejects(leaveAccount(), /No internet/);
  assert.deepEqual(getAccount(), ACCOUNT);
  assert.deepEqual(show(), [['Alexandria', 'Dune']]);
});

test('after logging out, nothing of the account is left, and it is not mixed with the next one', async () => {
  remote = [createRemote('Alexandria', ['Emma'])];
  await syncAccount();
  await leaveAccount();

  assert.equal(getAccount(), null);
  assert.deepEqual([getLibraries(), getReadingDays()], [[], []]);
});
