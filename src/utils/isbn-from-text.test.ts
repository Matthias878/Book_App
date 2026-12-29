// path: src/utils/isbn-from-text.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { extractIsbnFromText, isBookEan, isIsbnShaped, normalizeIsbn, toBothIsbns } from './isbn-from-text.ts';

test('reads an ISBN-13 with dashes', () => {
  assert.equal(extractIsbnFromText('ISBN 978-0-7475-3269-9'), '9780747532699');
});

test('reads an ISBN-10, also one that ends with X', () => {
  assert.equal(extractIsbnFromText('ISBN 0-306-40615-2'), '0306406152');
  assert.equal(extractIsbnFromText('ISBN 0-8044-2957-X'), '080442957X');
});

test('corrects the letter O to a zero', () => {
  assert.equal(extractIsbnFromText('ISBN-13: 978-O-7475-3269-9'), '9780747532699');
});

test('ignores the text around the ISBN', () => {
  assert.equal(extractIsbnFromText('Printed in the UK\nISBN 0-306-40615-2 1299'), '0306406152');
});

test('finds nothing without the letters "ISBN"', () => {
  assert.equal(extractIsbnFromText('978-0-7475-3269-9'), null);
});

// The first ten digits of this one happen to be a valid ISBN-10.
test('rejects an ISBN-13 with a misread digit', () => {
  assert.equal(extractIsbnFromText('ISBN 978-0-7475-3269-8'), null);
});

test('a typed ISBN can have hyphens, spaces and a small x', () => {
  assert.equal(normalizeIsbn(' 0-8044 2957-x '), '080442957X');
  assert.ok(isIsbnShaped('0-8044-2957-x'));
  assert.ok(isIsbnShaped('978 0 7475 3269 9'));
  assert.equal(isIsbnShaped('978 0 7475 3269'), false);
  assert.equal(isIsbnShaped('X-8044-2957-0'), false);
});

test('accepts only the barcodes of books', () => {
  assert.equal(isBookEan('9780747532699'), true);
  assert.equal(isBookEan('4006381333931'), false);
});

test('an ISBN has two forms', () => {
  const hobbit = { isbn10: '054792822X', isbn13: '9780547928227' };
  assert.deepEqual(toBothIsbns(hobbit.isbn10), hobbit);
  assert.deepEqual(toBothIsbns(hobbit.isbn13), hobbit);

  assert.deepEqual(toBothIsbns('9791032305690'), { isbn13: '9791032305690' });
  // Both have a typing error.
  assert.deepEqual(toBothIsbns('0547928220'), { isbn10: '0547928220' });
  assert.deepEqual(toBothIsbns('9780547928220'), { isbn13: '9780547928220' });
});
