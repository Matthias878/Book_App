// path: src/utils/find-translated-titles.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { findTranslatedTitles } from './find-translated-titles.ts';

test('each language gets its most common title, except for the original one', () => {
  const titles = findTranslatedTitles('The Lord of the Rings', [
    { title: 'Lord of the Rings', language: 'en' },
    { title: 'Lord of the Rings', language: 'en' },
    { title: 'The Lord of the Rings', language: 'en' },
    { title: 'Herr der Ringe 3 - MP3', language: 'de' },
    { title: 'Der Herr der Ringe', language: 'de' },
    { title: 'Der Herr Der Ringe', language: 'de' },
    { title: 'El Señor de los Anillos 2, las dos torres', language: 'es' },
    { title: 'El Señor de los Anillos', language: 'es' },
    { title: 'Władca Pierścieni' },
  ]);

  assert.deepEqual(titles, { de: 'Der Herr der Ringe', es: 'El Señor de los Anillos' });
});
