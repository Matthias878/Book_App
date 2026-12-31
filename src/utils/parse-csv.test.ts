// path: src/utils/parse-csv.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseCsv } from './parse-csv.ts';

test('quotes, commas and line breaks can be part of a text', () => {
  assert.deepEqual(parseCsv('\uFEFFTitle,Review,Pages\r\n"Dune, ""the"" book","first\nsecond",\r\n"",="1",2\n'), [
    { Title: 'Dune, "the" book', Review: 'first\nsecond', Pages: '' },
    { Title: '', Review: '=1', Pages: '2' },
  ]);
});

test('a text can begin and end with a quote, and the last line can end without a break', () => {
  assert.deepEqual(parseCsv('A,B\n"""x""",""'), [{ A: '"x"', B: '' }]);
  assert.deepEqual(parseCsv('A,B\ny,"""z"""'), [{ A: 'y', B: '"z"' }]);
  assert.deepEqual(parseCsv(''), []);
});
