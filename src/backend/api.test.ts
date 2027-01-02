// path: src/backend/api.test.ts
import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';

import { getAccount, getProfile, toHandle } from '../constants/account.ts';
import { createExampleLibrary } from '../utils/example-library.ts';
import {
  createPost,
  getAuthor,
  getUser,
  logIn,
  saveProfile,
  searchPeople,
  sendPost,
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

test('people are searched by the start of their handle', async t => {
  const anna = { name: 'Anna', handle: 'anna_reads' };
  const request = answerNext(t, 200, [anna]);

  assert.deepEqual(await searchPeople('Anna_R', 3), [anna]);
  const { searchParams } = new URL(String(request.calls[0].arguments[0]));
  assert.equal(searchParams.get('handle'), 'like.anna\\_r%');
  assert.equal(searchParams.get('limit'), '3');

  // Nothing of it can be in a handle, so nobody is asked for.
  assert.deepEqual(await searchPeople('!', 3), []);
});

test('a post mentions everyone whose handle was typed, if someone has it', async t => {
  const anna = { name: 'Anna', handle: 'anna' };
  const ben = { name: 'Ben', handle: 'ben' };
  const request = answerNext(t, 200, [ben]);

  const post = createPost('@anna, ask @Ben or @nobody!', undefined, { people: [anna] });
  assert.deepEqual(post.mentions?.people, [anna]);
  assert.deepEqual((await sendPost(post)).mentions?.people, [anna, ben]);
  assert.equal(new URL(String(request.calls[0].arguments[0])).searchParams.get('handle'), 'in.(ben,nobody)');
});
