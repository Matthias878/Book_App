// path: src/backend/api.test.ts
import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';

import { findHandles, getAccount, getProfile, toHandle } from '../constants/account.ts';
import { createExampleLibrary } from '../utils/example-library.ts';
import {
  getAuthor,
  getUser,
  logIn,
  saveProfile,
} from './api.ts';

/** Answers the next request to the backend, and returns what was asked. */
function answerNext(t: TestContext, status: number, body: unknown) {
  return t.mock.method(globalThis, 'fetch', async () => Response.json(body, { status }), { times: 1 }).mock;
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

test('the profile of someone else shows their libraries and reading days', async t => {
  const user = { name: 'Anna', handle: 'anna', friend: false, readingNow: true, recentBookIds: ['Anna-Personal-book'] };
  const libraries = [createExampleLibrary('Anna', 'Personal')];
  answerNext(t, 200, { ...user, libraries, readingDays: ['2026-12-31'] });
  assert.deepEqual(await getUser('anna'), { ...user, libraries, readingDays: [new Date(2026, 11, 31)] });

  answerNext(t, 200, null);
  await assert.rejects(getUser('nobody'), /@nobody/);
});

test('an author who is not in the database has no profile', async t => {
  answerNext(t, 200, null);
  await assert.rejects(getAuthor('Frank Herbert'), /Frank Herbert has no profile yet/);
});

test('a handle only has small letters, numbers and underscores', () => {
  assert.equal(toHandle('@Anna B_42!'), 'annab_42');
  assert.equal(toHandle('Zoë Weiß'), 'zoeweiss');
});

test('a text mentions the handles after each @', () => {
  assert.deepEqual(findHandles('@ben_and_coffee, ask @Anna! Not me@home.'), ['ben_and_coffee', 'anna']);
});
