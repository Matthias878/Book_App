// path: src/utils/library-rows.ts
// Turns the libraries and the journal into the rows of the database, to find out what has to be saved.
import type { BookStatus } from '@/constants/book';
import type { JournalEntry } from '@/constants/journal';
import type { Library, LibraryPurpose } from '@/constants/library';
import type { Edition, Work } from '@/constants/work';
import { getEntryId } from '../constants/journal.ts';
import { canEdit, getAllBooks, isOwn } from '../constants/library.ts';

export type WorkRow = {
  id: string;
  original_title: string;
  author: string;
  translated_titles: Work['translatedTitles'];
  description: string | null;
  tags: string[];
  first_published: string | null;
};
export type EditionRow = {
  id: string;
  work_id: string;
  isbn_10: string | null;
  isbn_13: string | null;
  format: string | null;
  name: string | null;
  language: string | null;
  translator: string | null;
  editor: string | null;
  publisher: string | null;
  published: string | null;
  page_count: number | null;
  word_count: number | null;
};
type LibraryRow = { id: string; name: string; position: number; purpose: LibraryPurpose | null };
/** A library of someone else. Has the same id as the library itself. */
type AddedLibraryRow = Omit<LibraryRow, 'name'>;
type ShelfRow = { id: string; library_id: string; name: string; icon: string | null; position: number };
type ShelfBookRow = {
  id: string;
  shelf_id: string;
  work_id: string;
  edition_id: string | null;
  status: BookStatus | null;
  position: number;
};

type JournalRow = {
  id: string;
  day: string;
  work_id: string;
  edition_id: string | null;
  page: number;
  page_count: number;
  note: string;
};

/** By the name of their table. */
export type LibraryRows = {
  /** Only those that stand on a shelf or are in the journal, the same goes for the editions. */
  works: WorkRow[];
  editions: EditionRow[];
  libraries: LibraryRow[];
  added_libraries: AddedLibraryRow[];
  shelves: ShelfRow[];
  shelf_books: ShelfBookRow[];
  journal_entries: JournalRow[];
};

export type LibraryChanges = {
  /** New rows and those that are different. */
  changed: LibraryRows;
  /** Their ids. What lies in a removed row is removed with it and not listed. Works and editions always stay. */
  removed: Record<Exclude<keyof LibraryRows, 'works' | 'editions'>, string[]>;
};

/** Keeps one row for each id. */
function toUnique<Row extends { id: string }>(rows: Row[]) {
  return [...new Map(rows.map(row => [row.id, row])).values()];
}

export function toWorkRow(work: Work): WorkRow {
  return {
    id: work.id,
    original_title: work.originalTitle,
    author: work.author,
    translated_titles: work.translatedTitles,
    description: work.description ?? null,
    tags: work.tags,
    first_published: work.firstPublished ?? null,
  };
}

export function toEditionRow(work: Work, edition: Edition): EditionRow {
  return {
    id: edition.id,
    work_id: work.id,
    isbn_10: edition.isbn10 ?? null,
    isbn_13: edition.isbn13 ?? null,
    format: edition.format ?? null,
    name: edition.name ?? null,
    language: edition.language ?? null,
    translator: edition.translator ?? null,
    editor: edition.editor ?? null,
    publisher: edition.publisher ?? null,
    published: edition.published ?? null,
    page_count: edition.pageCount ?? null,
    word_count: edition.wordCount ?? null,
  };
}

/** The owners of the libraries and whether a shelf is open are not in the rows. */
export function toRows(libraries: Library[], journal: JournalEntry[]): LibraryRows {
  // What is in the others is up to their owners.
  const editable = libraries.filter(canEdit);
  const books = [...journal, ...getAllBooks(editable)];

  const places = libraries.map((library, position) => ({
    library,
    row: { id: library.id, position, purpose: library.purpose ?? null },
  }));

  return {
    works: toUnique(books.map(({ work }) => toWorkRow(work))),
    editions: toUnique(books.flatMap(({ work, edition }) => (edition ? toEditionRow(work, edition) : []))),
    // Only the owner can change the library itself.
    libraries: places.flatMap(({ library, row }) => (isOwn(library) ? { ...row, name: library.name } : [])),
    added_libraries: places.flatMap(({ library, row }) => (isOwn(library) ? [] : row)),
    shelves: editable.flatMap(library => library.shelves.map((shelf, position) => ({
      id: shelf.id,
      library_id: library.id,
      name: shelf.name,
      icon: shelf.icon ?? null,
      position,
    }))),
    shelf_books: editable.flatMap(library => library.shelves).flatMap(shelf => shelf.books.map((book, position) => ({
      id: book.id,
      shelf_id: shelf.id,
      work_id: book.work.id,
      edition_id: book.edition?.id ?? null,
      status: book.status ?? null,
      position,
    }))),
    journal_entries: journal.map(entry => ({
      id: getEntryId(entry),
      day: entry.day,
      work_id: entry.work.id,
      edition_id: entry.edition?.id ?? null,
      page: entry.page,
      page_count: entry.pageCount,
      note: entry.note,
    })),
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
  const addedLibraries = getIds(findRemoved(before.added_libraries, after.added_libraries));
  const shelves = getIds(findRemoved(before.shelves, after.shelves));

  return {
    changed: {
      works: findChanged(before.works, after.works),
      editions: findChanged(before.editions, after.editions),
      libraries: findChanged(before.libraries, after.libraries),
      added_libraries: findChanged(before.added_libraries, after.added_libraries),
      shelves: findChanged(before.shelves, after.shelves),
      shelf_books: findChanged(before.shelf_books, after.shelf_books),
      journal_entries: findChanged(before.journal_entries, after.journal_entries),
    },
    removed: {
      libraries,
      added_libraries: addedLibraries,
      // An editor who takes a library out of theirs doesn't empty it for everyone else.
      shelves: getIds(findRemoved(before.shelves, after.shelves).filter(({ library_id: library }) => (
        !libraries.includes(library) && !addedLibraries.includes(library)
      ))),
      shelf_books: getIds(findRemoved(before.shelf_books, after.shelf_books).filter(row => !shelves.includes(row.shelf_id))),
      journal_entries: getIds(findRemoved(before.journal_entries, after.journal_entries)),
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
      works: findNeeded(changed.works, local.works, remote.works),
      editions: findNeeded(changed.editions, local.editions, remote.editions),
      libraries: findNeeded(changed.libraries, local.libraries, remote.libraries),
      added_libraries: findNeeded(changed.added_libraries, local.added_libraries, remote.added_libraries),
      shelves: findNeeded(changed.shelves, local.shelves, remote.shelves),
      shelf_books: findNeeded(changed.shelf_books, local.shelf_books, remote.shelf_books),
      journal_entries: findNeeded(changed.journal_entries, local.journal_entries, remote.journal_entries),
    },
    removed: { libraries: [], added_libraries: [], shelves: [], shelf_books: [], journal_entries: [] },
  };
}

export function hasChanges({ changed, removed }: LibraryChanges) {
  return [...Object.values(changed), ...Object.values(removed)].some(list => list.length > 0);
}
