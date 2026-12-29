// path: src/backend/api.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getProfile, toHandle } from '../constants/account.ts';
import { isBookEan } from '../utils/isbn-from-text.ts';
import {
    getActivities,
    getEditions,
    getPosts,
    getUser,
    logIn,
    logOut,
    publishActivity,
    saveProfile,
    searchWorks,
    signUp,
} from './api.ts';

const ANNA = { name: 'Anna', handle: 'anna' };

test('an account can be created, left and used again', async () => {
    assert.equal(getProfile().name, 'Me');

    await signUp('anna@example.com', 'secret', ANNA);
    assert.equal(getProfile().name, 'Anna');

    await logOut();
    assert.equal(getProfile().name, 'Me');

    await assert.rejects(logIn('anna@example.com', 'wrong'), /Wrong email or password/);
    assert.equal(getProfile().name, 'Me');

    await logIn('anna@example.com', 'secret');
    assert.equal(getProfile().handle, 'anna');
});

test('no two accounts have the same email or handle', async () => {
    await assert.rejects(signUp('anna@example.com', 'secret', { name: 'Ben', handle: 'ben' }), /email/);
    await assert.rejects(signUp('ben@example.com', 'secret', { name: 'Ben', handle: 'anna' }), /@anna is already taken/);
    await assert.rejects(signUp('ben@example.com', 'secret', { name: 'Ben', handle: 'ben_and_coffee' }), /@ben_and_coffee/);
});

test('a changed profile is still there after logging in again, and so are the activities', async () => {
    publishActivity('has started to read Dune');
    await saveProfile({ name: 'Anna B', handle: 'anna' });
    await logOut();
    await logIn('anna@example.com', 'secret');

    assert.equal(getProfile().name, 'Anna B');
    assert.equal((await getActivities())[0].text, 'Anna has started to read Dune');
});

test('without an account, the profile can be changed too, but not to the handle of someone else', async () => {
    await logOut();
    await assert.rejects(saveProfile(ANNA), /@anna is already taken/);

    await saveProfile({ name: 'Ben', handle: 'ben' });
    assert.equal(getProfile().handle, 'ben');
});

test('everyone who wrote a post has a profile, except for the user', async () => {
    await Promise.all((await getPosts()).map(async ({ authorName, authorHandle }) => {
        if (authorHandle) assert.equal((await getUser(authorHandle)).name, authorName);
        else assert.equal(authorName, 'Anna-activity');
    }));

    await assert.rejects(getUser('nobody'), /@nobody/);
});

test('a handle only has small letters, numbers and underscores', () => {
    assert.equal(toHandle('@Anna B_42!'), 'annab_42');
    assert.equal(toHandle('Zoë Weiß'), 'zoeweiss');
});

test('a work is found by everything that is saved about it', async () => {
    const searches = [
        'dune', // title
        'wüstenplanet', // title in another language
        'herbert frank', // author
        'desert', // tag
        '1965', // year
        'nobleman', // description
    ];

    await Promise.all(searches.map(async search => {
        assert.deepEqual((await searchWorks(search)).map(work => work.title), ['Dune'], search);
    }));

    assert.equal((await searchWorks('J.R.R. Tolkien'))[0].title, 'The Hobbit');
    assert.deepEqual(await searchWorks('dune tolkien'), []);
});

test('every work has editions, each with its own ISBN', async () => {
    const works = await searchWorks('');
    const editions = await Promise.all(works.map(work => getEditions(work.id)));
    assert.ok(editions.every(editions => editions.length));

    const isbns = editions.flat().map(edition => edition.isbn);
    assert.ok(isbns.every(isBookEan));
    assert.equal(new Set(isbns).size, isbns.length);
});
