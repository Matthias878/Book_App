// path: src/utils/goodreads.ts
// Reads the file that Goodreads creates at https://www.goodreads.com/review/import
import type { BookStatus } from '@/constants/book';
import type { ImportedBook } from '@/utils/import-books';
import { createWork, UNKNOWN_AUTHOR } from '../constants/work.ts';
import { toFormat } from './book-format.ts';
import { isIsbnShaped, normalizeIsbn, toBothIsbns } from './isbn-from-text.ts';
import { parseCsv } from './parse-csv.ts';

/** Every book is on exactly one of the exclusive shelves. Users can add more of them, which have no status. */
const STATUSES: Record<string, BookStatus> = {
  'to-read': 'to-read',
  'currently-reading': 'reading',
  'read': 'sharable',
};

/** Turns "currently-reading" into "Currently reading". Only "to-read" has another name in the app. */
function toShelfName(shelf: string) {
  if (shelf === 'to-read') return 'Will-read';
  return (shelf.charAt(0).toUpperCase() + shelf.slice(1)).replace(/-/g, ' ');
}

/** Years before Christ are negative and can't be saved. */
function toYear(text: string) {
  return /^\d{1,4}$/.test(text) ? text.padStart(4, '0') : undefined;
}

function toBook(record: Record<string, string>): ImportedBook {
  // Names can have several spaces in a row.
  const get = (column: string) => (record[column] ?? '').replace(/\s+/g, ' ').trim();

  // The same book always has to get the same ids, so that it isn't in the catalogue twice.
  const id = `goodreads-${get('Book Id')}`;
  // They look like ="9780441172719", so that Excel doesn't take them for numbers.
  const isbn = [get('ISBN13'), get('ISBN')].map(text => normalizeIsbn(text.replace(/[="]/g, ''))).find(isIsbnShaped);
  const shelf = get('Exclusive Shelf') || 'read';

  return {
    shelf: toShelfName(shelf),
    status: STATUSES[shelf],
    work: {
      // The series is a part of the title, e.g. "Dune (Dune Chronicles, #1)".
      ...createWork(get('Title').replace(/ \([^()]*#[^()]*\)$/, ''), get('Author') || UNKNOWN_AUTHOR),
      id,
      firstPublished: toYear(get('Original Publication Year')),
    },
    edition: {
      id,
      ...(isbn && toBothIsbns(isbn)),
      format: toFormat(get('Binding')),
      publisher: get('Publisher') || undefined,
      published: toYear(get('Year Published')),
      pageCount: Number(get('Number of Pages')) || undefined,
    },
  };
}

export function parseGoodreads(text: string): ImportedBook[] {
  const records = parseCsv(text).filter(record => record['Book Id'] && record.Title);
  if (!records.length) {
    throw new Error('This is not the library that Goodreads exports');
  }

  return records.map(toBook);
}
