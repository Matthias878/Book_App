// path: src/utils/sync.test.ts
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import type { JournalEntry } from '@/constants/journal';
import type { Library } from '@/constants/library';
import type { Work } from '@/constants/work';
import { getAccount, setAccount } from '../constants/account.ts';
import { getJournal, removeEntry, setJournal } from '../constants/journal.ts';
import {
  addBook,
  createFirstLibraries,
  createNextShelf,
  deleteShelf,
  getLibraryState,
  keepVisitedLibrary,
  removeLibrary,
  reorderLibraries,
  replaceLibraries,
  visitLibrary,
} from '../constants/library.ts';
import { getReadingDays } from '../constants/reading-days.ts';
import { createEdition, createWork } from '../constants/work.ts';
import { createExampleLibrary } from './example-library.ts';
import { leaveAccount, setSynced, syncAccount } from './sync.ts';

const ACCOUNT = { id: 'anna-id', name: 'Anna', handle: 'anna', email: 'anna@example.com' };
const DUNE = { work: createNamedWork('Dune'), edition: { ...createEdition('9780441172719'), id: 'Paperback' } };

/** What the account has. The fake backend returns it, but doesn't change it. */
let remote: Library[];
let remoteJournal: JournalEntry[];
/** What was sent, e.g. "POST works Dune" or "DELETE shelves". */
let sent: string[];
/** Is called before each answer. */
let onRequest: (request: string) => Response | void;

globalThis.fetch = async (input, init) => {
  const table = new URL(String(input)).pathname.split('/').pop();
  if (table === 'get_libraries') {
    onRequest('load');
    return Response.json(remote);
  }
  if (table === 'get_journal') return Response.json(remoteJournal);
  if (init?.method === 'GET' || table === 'logout') return Response.json([]);

  const rows = init?.body ? JSON.parse(String(init.body)) : [];
  const names = rows.map((row: { id: string; name?: string; work_id?: string }) => row.name ?? row.work_id ?? row.id);
  const request = [init?.method, table, ...names].join(' ');
  sent.push(request);
  return onRequest(request) ?? new Response(null, { status: 204 });
};

/** Has its title as its id. */
function createNamedWork(title: string): Work {
  return { ...createWork(title, 'Someone'), id: title };
}

function createRemote(name: string, titles: string[]): Library {
  const books = titles.map(title => ({ id: `${name}-${title}`, work: createNamedWork(title) }));
  return { id: name, name, ownerId: ACCOUNT.id, editors: [], requests: [], shelves: [{ id: name, name: 'Shelf 1', open: true, books }] };
}

function createEntry(title: string, page: number): JournalEntry {
  return { day: '2027-01-02', work: createNamedWork(title), page, pageCount: 250, note: '' };
}

function getLibraries() {
  return getLibraryState().libraries;
}

/** Each library with its books. */
function show() {
  return getLibraries().map(({ name, shelves }) => [name, ...shelves.flatMap(shelf => shelf.books).map(book => book.work.id)]);
}

beforeEach(() => {
  remote = [];
  remoteJournal = [];
  sent = [];
  onRequest = () => {};
  setSynced(null);
  setJournal([]);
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
    'POST works Dune',
    'POST editions Dune',
    'POST libraries Personal Wishes Borrowed Sold',
    'POST shelves Shelf 1 Shelf 1 Shelf 1 Shelf 1',
    'POST shelf_books Dune',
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

test('an account that has a personal library keeps it when the one of the device joins', async () => {
  remote = [{ ...createRemote('Alexandria', ['Emma']), purpose: 'personal' }];
  createFirstLibraries();
  addBook(getLibraries()[0].id, DUNE);
  // Ends before the libraries of the account are loaded again, which the fake backend doesn't have.
  let loads = 0;
  onRequest = request => {
    if (request === 'load' && ++loads === 2) throw new Error('No internet');
  };
  await assert.rejects(syncAccount());

  assert.deepEqual(getLibraries().map(({ name, purpose }) => [name, purpose]), [['Alexandria', 'personal'], ['Personal', undefined]]);
});

test('only what changed is sent', async () => {
  remote = [createRemote('Alexandria', ['Emma'])];
  await syncAccount();

  createNextShelf('Alexandria');
  addBook('Alexandria', DUNE);
  onRequest = request => {
    // Another change while the first ones are on their way is not lost.
    if (request === 'load') addBook('Alexandria', { work: createNamedWork('Emil') });
  };
  await syncAccount();

  assert.deepEqual(sent, [
    'POST works Dune',
    'POST editions Dune',
    'POST shelves Shelf 2 Shelf 1',
    'POST shelf_books Dune',
  ]);
  assert.deepEqual(show(), [['Alexandria', 'Emma', 'Dune', 'Emil']]);
});

test('a work is only sent once, no matter how many books are the same', async () => {
  remote = [createRemote('Alexandria', ['Emma'])];
  await syncAccount();

  addBook('Alexandria', DUNE);
  addBook('Alexandria', { work: DUNE.work });
  addBook('Alexandria', remote[0].shelves[0].books[0]);
  await syncAccount();

  assert.deepEqual(sent, ['POST works Dune', 'POST editions Dune', 'POST shelf_books Dune Dune Emma']);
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
    if (sent.length === 3 && request !== 'load') return Response.json({ message: 'No shelf' }, { status: 403 });
  };
  await syncAccount();

  assert.deepEqual(sent, [
    'POST works Dune',
    'POST editions Dune',
    'POST shelf_books Dune',
    'POST works Emma Dune',
    'POST editions Dune',
    'POST shelves Shelf 1',
    'POST shelf_books Emma Dune',
  ]);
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
  remoteJournal = [createEntry('Emma', 10)];
  await syncAccount();
  await leaveAccount();

  assert.equal(getAccount(), null);
  assert.deepEqual([getLibraries(), getReadingDays(), getJournal()], [[], [], []]);
});

test('an added library of someone else belongs to the account, a visited one does not', async () => {
  remote = [createRemote('Alexandria', ['Emma'])];
  await syncAccount();

  visitLibrary(createExampleLibrary('Ben', 'Wishes'));
  await syncAccount();
  assert.deepEqual(sent, []);

  keepVisitedLibrary();
  visitLibrary(createExampleLibrary('Clara', 'Wishes'));
  await syncAccount();
  // Nothing of what is in it is sent.
  assert.deepEqual(sent, ['POST added_libraries Ben-Wishes']);
});

test('added libraries come back at their place, together with the visited one', async () => {
  const visited = createExampleLibrary('Clara', 'Wishes');
  remote = [createRemote('Alexandria', ['Emma']), createExampleLibrary('Ben', 'Wishes'), createRemote('Pergamon', [])];
  visitLibrary(visited);
  await syncAccount();

  const ids = () => getLibraries().map(library => library.id);
  assert.deepEqual(ids(), ['Alexandria', 'Ben-Wishes', 'Pergamon', 'Clara-Wishes']);
  assert.equal(getLibraryState().visitedId, visited.id);
  assert.deepEqual(sent, []);

  // Another device adds the one that is visited here.
  remote = [...remote, visited];
  await syncAccount();
  assert.deepEqual(ids(), ['Alexandria', 'Ben-Wishes', 'Pergamon', 'Clara-Wishes']);
  assert.equal(getLibraryState().visitedId, undefined);
  assert.deepEqual(sent, []);

  const [alexandria, ...others] = getLibraries();
  reorderLibraries([others[0], alexandria, ...others.slice(1)]);
  await syncAccount();
  assert.deepEqual(sent, ['POST libraries Alexandria', 'POST added_libraries Ben-Wishes']);
});

test('what was added before the login joins the account', async () => {
  remote = [createRemote('Alexandria', ['Emma'])];
  createFirstLibraries();
  visitLibrary(createExampleLibrary('Ben', 'Wishes'));
  keepVisitedLibrary();
  await syncAccount();

  assert.deepEqual(sent, ['POST added_libraries Ben-Wishes']);
});

/** A library of Ben that the user can edit. */
function createShared(): Library {
  return { ...createExampleLibrary('Ben', 'Wishes'), editors: [{ id: ACCOUNT.id, handle: ACCOUNT.handle }] };
}

test('an editor saves what is in a library of someone else, and only their own place for it', async () => {
  remote = [createRemote('Alexandria', ['Emma']), createShared()];
  await syncAccount();
  assert.deepEqual(sent, []);

  addBook('Ben-Wishes', DUNE);
  reorderLibraries(getLibraries().toReversed());
  await syncAccount();
  assert.deepEqual(sent, [
    'POST works Dune',
    'POST editions Dune',
    'POST libraries Alexandria',
    'POST added_libraries Ben-Wishes',
    'POST shelf_books Dune',
  ]);
});

test('an editor who no longer wants a library leaves it as it is for the others', async () => {
  remote = [createRemote('Alexandria', ['Emma']), createShared()];
  await syncAccount();
  removeLibrary('Ben-Wishes');
  await syncAccount();

  assert.deepEqual(sent, ['DELETE added_libraries']);
});

test('a library of someone else that was deleted does not stop the sync', async () => {
  remote = [createRemote('Alexandria', ['Emma']), createShared()];
  await syncAccount();

  addBook('Ben-Wishes', DUNE);
  addBook('Alexandria', { work: createNamedWork('Emil') });
  remote = [remote[0]];
  onRequest = request => {
    if (request.includes('shelf_books Emil Dune')) return Response.json({ message: 'No library' }, { status: 403 });
  };
  await syncAccount();

  assert.deepEqual(getLibraries().map(({ id }) => id), ['Alexandria']);
  assert.equal(sent.at(-1), 'POST shelf_books Emil');
});

test('the journal joins the account, which keeps its own entry for the same book and day', async () => {
  remote = [createRemote('Alexandria', ['Emma'])];
  remoteJournal = [createEntry('Emma', 90)];
  setJournal([createEntry('Emma', 10), createEntry('Dune', 20)]);
  // Ends before the journal of the account is loaded again, which the fake backend doesn't change.
  let loads = 0;
  onRequest = request => {
    if (request === 'load' && ++loads === 2) throw new Error('No internet');
  };
  await assert.rejects(syncAccount());

  // Dune stands on no shelf, so only the journal brings it into the catalogue.
  assert.deepEqual(sent, ['POST works Dune', 'POST journal_entries Dune']);
  assert.deepEqual(getJournal().map(({ work, page }) => [work.id, page]), [['Emma', 90], ['Dune', 20]]);
});

test('a changed entry is sent again, and a removed one is deleted', async () => {
  remote = [createRemote('Alexandria', ['Emma', 'Dune'])];
  remoteJournal = [createEntry('Emma', 90), createEntry('Dune', 20)];
  await syncAccount();
  assert.deepEqual(sent, []);

  removeEntry(createEntry('Emma', 90));
  setJournal(getJournal().map(entry => ({ ...entry, page: 30 })));
  await syncAccount();
  assert.deepEqual(sent, ['POST journal_entries Dune', 'DELETE journal_entries']);
});
