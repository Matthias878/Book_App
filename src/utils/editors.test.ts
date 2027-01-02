// path: src/utils/editors.test.ts
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import type { Library } from '@/constants/library';
import { setAccount } from '../constants/account.ts';
import { canEdit, findLibrary, replaceLibraries, visitLibrary } from '../constants/library.ts';
import { addEditor, declineRequest, requestEditing } from './editors.ts';
import { createExampleLibrary } from './example-library.ts';
import { setSynced } from './sync.ts';

const ANNA = { id: 'anna-id', handle: 'anna' };
const BEN = { id: 'ben-id', handle: 'ben' };
const ID = 'Clara-Personal';

/** The libraries of the account. */
let remote: Library[];
/** What was asked, e.g. "add_editor Clara-Personal ben". */
let requests: string[];
/** What the database answers to a change of the rights. */
let answer: { body: object; status?: number };

globalThis.fetch = async (input, init) => {
  const name = new URL(String(input)).pathname.split('/').pop()!;
  if (name === 'get_libraries') return Response.json(remote);
  if (!['request_editing', 'add_editor', 'decline_request'].includes(name)) return Response.json([]);

  const { library, ...args } = JSON.parse(String(init?.body));
  requests.push([name, library, ...Object.values(args)].join(' '));
  return Response.json(answer.body, { status: answer.status ?? 200 });
};

function getRights() {
  const { editors, requests } = findLibrary(ID)!;
  return { editors, requests };
}

beforeEach(() => {
  remote = [];
  requests = [];
  setSynced(null);
  replaceLibraries([]);
  setAccount({ ...ANNA, name: 'Anna', email: 'anna@example.com' });
  visitLibrary(createExampleLibrary('Clara', 'Personal'));
});

test('a request is sent once, and the user is always told what happened', async () => {
  answer = { body: { message: 'No internet' }, status: 500 };
  assert.match(await requestEditing(ID), /could not be sent/);

  answer = { body: { editors: [], requests: [ANNA] } };
  assert.match(await requestEditing(ID), /has been sent/);
  assert.deepEqual(getRights(), { editors: [], requests: [{ id: 'me', handle: 'anna' }] });
  assert.equal(canEdit(findLibrary(ID)!), false);

  assert.match(await requestEditing(ID), /has already been sent/);
  assert.deepEqual(requests, [`request_editing ${ID}`, `request_editing ${ID}`]);
});

test('without an account, nothing is asked', async () => {
  setAccount(null);

  assert.match(await requestEditing(ID), /Log in/);
  await assert.rejects(addEditor(ID, 'ben'), /Log in/);
  assert.deepEqual(requests, []);
});

test('an editor answers requests and adds others', async () => {
  remote = [{ ...createExampleLibrary('Clara', 'Personal'), editors: [ANNA], requests: [BEN] }];
  answer = { body: { editors: [ANNA, BEN], requests: [] } };
  await addEditor(ID, 'ben');
  assert.deepEqual(getRights().editors, [{ id: 'me', handle: 'anna' }, BEN]);

  answer = { body: { editors: [ANNA], requests: [] } };
  await declineRequest(ID, 'ben-id');
  assert.deepEqual(requests, [`add_editor ${ID} ben`, `decline_request ${ID} ben-id`]);

  answer = { body: { message: 'There is no @nobody' }, status: 400 };
  await assert.rejects(addEditor(ID, 'nobody'), /There is no @nobody/);
  assert.deepEqual(getRights().editors, [{ id: 'me', handle: 'anna' }]);
});
