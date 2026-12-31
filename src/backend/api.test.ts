// path: src/backend/api.test.ts
import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';

import { getAccount, getProfile, toHandle } from '../constants/account.ts';
import {
  getPosts,
  getUser,
  logIn,
  saveProfile,
} from './api.ts';

/** Answers the next request to the backend, and returns what was asked. */
function answerNext(t: TestContext, status: number, body: unknown) {
  return t.mock.method(globalThis, 'fetch', async () => Response.json(body, { status }), { times: 1 }).mock.calls;
}

test('without an account, the profile can be changed too, but not to the handle of someone else', async t => {
  answerNext(t, 200, false);
  await assert.rejects(saveProfile({ name: 'Anna', handle: 'anna' }), /@anna is already taken/);
  assert.equal(getProfile().name, 'Me');

  answerNext(t, 200, true);
  await saveProfile({ name: 'Ben', handle: 'ben' });
  assert.equal(getProfile().handle, 'ben');
});

test('a wrong password does not log in', async t => {
  answerNext(t, 400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });

  await assert.rejects(logIn('anna@example.com', 'wrong'), /Wrong email or password/);
  assert.equal(getAccount(), null);
});

test('everyone who wrote a post has a profile, except for the user', async () => {
  await Promise.all((await getPosts()).map(async ({ authorName, authorHandle, authorReadingNow = false }) => {
    if (!authorHandle) return;

    const { name, readingNow } = await getUser(authorHandle);
    assert.deepEqual({ name, readingNow }, { name: authorName, readingNow: authorReadingNow });
  }));

  await assert.rejects(getUser('nobody'), /@nobody/);
});

test('a handle only has small letters, numbers and underscores', () => {
  assert.equal(toHandle('@Anna B_42!'), 'annab_42');
  assert.equal(toHandle('Zoë Weiß'), 'zoeweiss');
});
