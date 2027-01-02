// path: src/utils/friends.test.ts
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import type { Library } from '@/constants/library';
import { setAccount } from '../constants/account.ts';
import { createFirstLibraries, getLibraryState, replaceLibraries } from '../constants/library.ts';
import { createExampleLibrary } from './example-library.ts';
import { setFriend } from './friends.ts';
import { setSynced, syncAccount } from './sync.ts';

const ACCOUNT = { id: 'anna-id', name: 'Anna', handle: 'anna', email: 'anna@example.com' };

/** The libraries of the account. */
let remote: Library[];
/** Who was added or removed, e.g. "add_friend ben". */
let changes: string[];

globalThis.fetch = async (input, init) => {
  const name = new URL(String(input)).pathname.split('/').pop()!;
  if (name === 'get_libraries') return Response.json(remote);
  if (!name.endsWith('_friend')) return Response.json([]);

  const { wanted } = JSON.parse(String(init?.body));
  if (wanted === 'nobody') return Response.json({ message: 'There is no @nobody' }, { status: 400 });

  changes.push(`${name} ${wanted}`);
  // The database brings the libraries of the friend along.
  const others = remote.filter(({ ownerHandle }) => ownerHandle !== wanted);
  remote = name === 'add_friend' ? [...others, createExampleLibrary('Ben', 'Wishes')] : others;
  return new Response(null, { status: 204 });
};

function getNames() {
  return getLibraryState().libraries.map(({ name, ownerName }) => `${name} ${ownerName ?? ''}`.trim());
}

beforeEach(async () => {
  changes = [];
  setSynced(null);
  setAccount(ACCOUNT);
  createFirstLibraries();
  replaceLibraries(getLibraryState().libraries.slice(0, 1));
  remote = getLibraryState().libraries.map(library => ({ ...library, ownerId: ACCOUNT.id }));
  await syncAccount();
});

test('the libraries of a friend come and go with them', async () => {
  await setFriend('ben', true);
  // Waits for the one that was started.
  await syncAccount();
  assert.deepEqual(getNames(), ['Personal', 'Wishes Ben']);

  await setFriend('ben', false);
  await syncAccount();
  assert.deepEqual(getNames(), ['Personal']);
  assert.deepEqual(changes, ['add_friend ben', 'remove_friend ben']);
});

test('adding a friend needs an account and a handle that exists', async () => {
  await assert.rejects(setFriend('nobody', true), /There is no @nobody/);

  setAccount(null);
  await assert.rejects(setFriend('ben', true), /Log in/);
  assert.deepEqual(changes, []);
});
