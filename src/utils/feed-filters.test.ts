// path: src/utils/feed-filters.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Library } from '@/constants/library';
import { createPost, getPosts } from '../backend/api.ts';
import { createWork } from '../constants/work.ts';
import { createExampleLibrary } from './example-library.ts';
import { aboutLibrary } from './feed-filters.ts';

const ME = { name: 'Me', handle: 'me' };

/** Like a library of the example users in the database, with one book. */
function createDatabaseLibrary(ownerHandle: string, name: string, workId: string): Library {
  const books = [{ id: 'book', work: { ...createWork('Some title', 'Someone'), id: workId } }];
  const library = createExampleLibrary(ownerHandle, name);
  return { ...library, ownerHandle, shelves: [{ ...library.shelves[0], books }] };
}

async function getIds(library: Library) {
  return (await getPosts()).filter(aboutLibrary(library, ME).fits).map(({ id }) => id);
}

test('the feed of a library has the posts that mention it, its owner or its books', async () => {
  // Both books are in post 8, which mentions no library.
  assert.deepEqual(await getIds(createDatabaseLibrary('anna_reads', 'Wishes', 'work-8')), ['8', '7']);
  assert.deepEqual(await getIds(createDatabaseLibrary('ben_and_coffee', 'Wishes', 'work-5')), ['8', '7']);

  // Ben is mentioned for each of his libraries, but Anna only has one that is.
  assert.deepEqual(await getIds(createDatabaseLibrary('ben_and_coffee', 'Sold', 'work-17')), ['7']);
  assert.deepEqual(await getIds(createDatabaseLibrary('anna_reads', 'Sold', 'work-12')), []);
});

test('the feed of a library has the posts that mention its editors', () => {
  const library = { ...createExampleLibrary('Anna', 'Personal'), editors: [{ id: 'ben-id', handle: 'ben' }] };
  const { fits } = aboutLibrary(library, ME);

  const people = [{ name: 'Ben', handle: 'ben' }, { name: 'Benjamin', handle: 'benjamin' }];

  assert.equal(fits(createPost('Thanks, @Ben!', undefined, { people })), true);
  assert.equal(fits(createPost('Thanks, Ben and @benjamin!', undefined, { people })), false);
});

test('the feed of a library has the posts and answers that link one of its books', () => {
  const { fits } = aboutLibrary(createDatabaseLibrary('anna_reads', 'Wishes', 'work-8'), ME);
  const works = [{ id: 'work-8', title: 'Hyperion' }];

  assert.equal(fits(createPost('I love @Hyperion', undefined, { works })), true);
  assert.equal(fits(createPost('Then read @Hyperion', '1', { works })), true);
  // The link was deleted again before the post was sent.
  assert.equal(fits(createPost('I love Hyperion', undefined, { works })), false);
});

test('a post that is written in a feed appears there', () => {
  const { fits, mentions } = aboutLibrary(createExampleLibrary('Anna', 'Personal'), ME);

  assert.equal(fits(createPost('So many good books!', undefined, mentions)), true);
  assert.equal(fits(createPost('So many good books!')), false);
});
