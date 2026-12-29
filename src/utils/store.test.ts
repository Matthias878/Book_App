// path: src/utils/store.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createStore } from './store.ts';

test('every listener hears about a change until it stops listening', () => {
  const store = createStore(1);
  const heard: string[] = [];
  const stop = store.subscribe(() => heard.push(`a${store.get()}`));
  store.subscribe(() => heard.push(`b${store.get()}`));

  store.set(2);
  stop();
  store.set(3);

  assert.deepEqual(heard, ['a2', 'b2', 'b3']);
});
