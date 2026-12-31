// path: src/utils/import-books.ts
// Puts books from another app into a library. How to read them is up to a file for each app, e.g. goodreads.ts.
import type { ShelvedBook } from '@/constants/library';
import type { CatalogueEntry, Edition } from '@/constants/work';
import { addBooks, findOwnLibrary, getAllBooks } from '../constants/library.ts';
import { getWorkKeys } from './find-work.ts';
import { findKnown } from './search-books.ts';

export type ImportedBook = ShelvedBook & { edition: Edition };

/** How many books are looked up in the catalogue with one request. */
const BATCH_SIZE = 100;

/** What books are compared by. The titles come first, because a volume can have the ISBN of its set. */
function getKeys({ work, editions }: CatalogueEntry) {
  return [...getWorkKeys(work), ...editions.flatMap(({ isbn13 }) => isbn13 ?? [])];
}

const toEntry = ({ work, edition }: ImportedBook): CatalogueEntry => ({ work, editions: [edition] });

/** Replaces the works and editions that the catalogue already has, because nobody can remove them from it later. */
async function matchCatalogue(books: ImportedBook[]) {
  const known = new Map<string, CatalogueEntry>();
  function add(entry: CatalogueEntry) {
    for (const key of getKeys(entry)) {
      if (!known.has(key)) known.set(key, entry);
    }
  }

  for (let start = 0; start < books.length; start += BATCH_SIZE) {
    (await findKnown(books.slice(start, start + BATCH_SIZE).map(toEntry))).forEach(add);
  }

  return books.map(book => {
    const entry = toEntry(book);
    const match = getKeys(entry).map(key => known.get(key)).find(Boolean);
    if (!match) {
      // The next book can be another edition of it.
      add(entry);
      return book;
    }

    const { work, editions } = match;
    const { edition } = book;
    return {
      ...book,
      work,
      edition: editions.find(({ isbn13 }) => isbn13 && isbn13 === edition.isbn13)
        // An edition can only belong to one work, so it needs another id than the one with its own work.
        ?? { ...edition, id: `${edition.id}-${work.id}` },
    };
  });
}

/** Adds the books to the library with this name. Those that are already in it are left out, so this can be repeated. */
export async function importBooks(libraryName: string, books: ImportedBook[]) {
  const library = findOwnLibrary(libraryName);
  const shelved = new Set(getAllBooks(library ? [library] : []).flatMap(({ work, edition }) => (
    getKeys({ work, editions: edition ? [edition] : [] })
  )));
  const added = books.filter(book => !getKeys(toEntry(book)).some(key => shelved.has(key)));

  addBooks(libraryName, await matchCatalogue(added));
}
