// path: src/utils/library-rows.ts
// Turns libraries into the rows of the database, to find out what has to be saved.
import type { BookStatus } from '@/constants/book';
import type { Library } from '@/constants/library';
import { OWN_ID } from '../constants/account.ts';

type LibraryRow = { id: string; name: string; position: number };
type ShelfRow = { id: string; library_id: string; name: string; icon: string | null; position: number };
type BookRow = {
  id: string;
  shelf_id: string;
  work_id: string | null;
  title: string;
  author: string;
  status: BookStatus | null;
  isbn: string | null;
  position: number;
};

export type LibraryRows = { libraries: LibraryRow[]; shelves: ShelfRow[]; books: BookRow[] };

export type LibraryChanges = {
  /** New rows and those that are different. */
  changed: LibraryRows;
  /** Their ids. What lies in a removed row is removed with it and not listed. */
  removed: Record<keyof LibraryRows, string[]>;
};

/** The rows of the libraries. Their owner and whether a shelf is open are not in them. */
export function toRows(libraries: Library[]): LibraryRows {
  return {
    // Only the owner can change the library itself.
    libraries: libraries.flatMap(({ id, name, ownerId }, position) => (
      ownerId === OWN_ID ? { id, name, position } : []
    )),
    shelves: libraries.flatMap(library => library.shelves.map((shelf, position) => ({
      id: shelf.id,
      library_id: library.id,
      name: shelf.name,
      icon: shelf.icon ?? null,
      position,
    }))),
    books: libraries.flatMap(library => library.shelves).flatMap(shelf => shelf.books.map((book, position) => ({
      id: book.id,
      shelf_id: shelf.id,
      work_id: book.workId ?? null,
      title: book.title,
      author: book.author,
      status: book.status ?? null,
      isbn: book.isbn ?? null,
      position,
    }))),
  };
}

function findChanged<Row extends { id: string }>(before: Row[], after: Row[]) {
  const known = new Map(before.map(row => [row.id, JSON.stringify(row)]));
  return after.filter(row => known.get(row.id) !== JSON.stringify(row));
}

function findRemoved<Row extends { id: string }>(before: Row[], after: Row[]) {
  const kept = new Set(after.map(row => row.id));
  return before.filter(row => !kept.has(row.id));
}

const getIds = (rows: { id: string }[]) => rows.map(row => row.id);

export function getChanges(before: LibraryRows, after: LibraryRows): LibraryChanges {
  const libraries = getIds(findRemoved(before.libraries, after.libraries));
  const shelves = getIds(findRemoved(before.shelves, after.shelves));

  return {
    changed: {
      libraries: findChanged(before.libraries, after.libraries),
      shelves: findChanged(before.shelves, after.shelves),
      books: findChanged(before.books, after.books),
    },
    removed: {
      libraries,
      shelves: getIds(findRemoved(before.shelves, after.shelves).filter(row => !libraries.includes(row.library_id))),
      books: getIds(findRemoved(before.books, after.books).filter(row => !shelves.includes(row.shelf_id))),
    },
  };
}

/** The changed rows, and those the account no longer has, because another device removed them. Removes nothing. */
export function getRepair({ changed }: LibraryChanges, local: LibraryRows, remote: LibraryRows): LibraryChanges {
  function findNeeded<Row extends { id: string }>(changed: Row[], local: Row[], remote: Row[]) {
    const needed = new Set(getIds([...changed, ...findRemoved(local, remote)]));
    return local.filter(row => needed.has(row.id));
  }

  return {
    changed: {
      libraries: findNeeded(changed.libraries, local.libraries, remote.libraries),
      shelves: findNeeded(changed.shelves, local.shelves, remote.shelves),
      books: findNeeded(changed.books, local.books, remote.books),
    },
    removed: { libraries: [], shelves: [], books: [] },
  };
}

export function hasChanges({ changed, removed }: LibraryChanges) {
  return [...Object.values(changed), ...Object.values(removed)].some(list => list.length > 0);
}
