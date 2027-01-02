// path: src/utils/search-mentions.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createWork } from '../constants/work.ts';
import { searchMentions } from './search-mentions.ts';

test('people are suggested before books, which have the title in the language of the app', async t => {
  const anna = { name: 'Anna', handle: 'anna_reads' };
  const work = { ...createWork('Анна Каренина', 'Leo Tolstoy'), translatedTitles: { en: 'Anna Karenina' } };
  const others = [1, 2, 3].map(number => createWork(`Anna ${number}`, 'Someone'));

  t.mock.method(globalThis, 'fetch', async (url: unknown) => (
    Response.json(String(url).includes('/profiles') ? [anna] : [work, ...others])
  ));

  const suggestions = await searchMentions('Anna');
  assert.deepEqual(suggestions.map(({ text }) => text), ['anna_reads', 'Anna Karenina', 'Anna 1', 'Anna 2']);
  assert.deepEqual(suggestions[0].mentions, { people: [anna] });
  assert.deepEqual(suggestions[1].mentions, { works: [{ id: work.id, title: 'Anna Karenina' }] });
});
