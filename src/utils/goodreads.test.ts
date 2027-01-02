// path: src/utils/goodreads.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseGoodreads } from './goodreads.ts';

const COLUMNS = 'Book Id,Title,Author,Author l-f,Additional Authors,ISBN,ISBN13,My Rating,Average Rating,Publisher,Binding,'
  + 'Number of Pages,Year Published,Original Publication Year,Date Read,Date Added,Bookshelves,Bookshelves with positions,'
  + 'Exclusive Shelf,My Review,Spoiler,Private Notes,Read Count,Owned Copies';

test('a book gets its work, its edition, its shelf and its status', () => {
  const [book] = parseGoodreads(`${COLUMNS}
44767458,"Dune (Dune Chronicles, #1)",Frank  Herbert,"Herbert, Frank",,"=""0441172717""","=""9780441172719""",5,4.27,Ace,Mass Market Paperback,896,2019,1965,,2024/01/05,currently-reading,currently-reading (#1),currently-reading,"Sand, <br/>""spice""",,,1,0
`);

  assert.deepEqual(book, {
    shelf: 'Currently reading',
    status: 'reading',
    work: {
      id: 'goodreads-44767458',
      originalTitle: 'Dune',
      translatedTitles: {},
      author: 'Frank Herbert',
      tags: [],
      firstPublished: '1965',
    },
    edition: {
      id: 'goodreads-44767458',
      isbn10: '0441172717',
      isbn13: '9780441172719',
      format: 'paperback',
      publisher: 'Ace',
      published: '2019',
      pageCount: 896,
    },
  });
});

test('what is missing or can not be saved is left out', () => {
  const [book] = parseGoodreads(`${COLUMNS}
1381,The Odyssey (Penguin Classics),Homer,"Homer, Homer",,"=""""","=""""",0,3.8,,Kindle Edition,,,-700,,2024/01/05,,,read,,,,1,0
`);

  assert.deepEqual([book.shelf, book.status], ['Read', 'sharable']);
  assert.deepEqual([book.work.originalTitle, book.work.firstPublished], ['The Odyssey (Penguin Classics)', undefined]);
  assert.deepEqual(Object.entries(book.edition).filter(([, value]) => value), [['id', 'goodreads-1381'], ['format', 'ebook']]);
});

test('the shelf "to-read" gets the name that the app has for it', () => {
  const [book] = parseGoodreads(`${COLUMNS}
1381,The Odyssey,Homer,"Homer, Homer",,"=""""","=""""",0,3.8,,Kindle Edition,,,-700,,2024/01/05,,,to-read,,,,0,0
`);

  assert.deepEqual([book.shelf, book.status], ['Will-read', 'to-read']);
});

test('a file that is not from Goodreads is not imported', () => {
  assert.throws(() => parseGoodreads('Name,Price\nBread,2\n'), /not the library/);
  assert.throws(() => parseGoodreads(COLUMNS), /not the library/);
});
