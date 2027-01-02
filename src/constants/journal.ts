// path: src/constants/journal.ts
import type { Edition, Work } from '@/constants/work';
import { createStore } from '../utils/store.ts';
import type { NewBook } from './book.ts';

/** What the user read in one book on one day. */
export type JournalEntry = {
  /** See toDayKey. */
  day: string;
  // Not the book itself, because it may leave the libraries.
  work: Work;
  edition?: Edition;
  /** Where the user stopped reading. */
  page: number;
  /** Is up to the user, because the edition is often not known. */
  pageCount: number;
  note: string;
};

/** For a book nobody knows the number of pages of. */
const DEFAULT_PAGE_COUNT = 250;

/** What the database takes. */
export const MAX_PAGE_COUNT = 99_999;
export const MAX_NOTE_LENGTH = 10_000;

/** Everything the user read. There is one entry for each book and day. Only the user sees it. */
const store = createStore<JournalEntry[]>([]);

export const getJournal = store.get;
export const setJournal = store.set;
export const subscribeJournal = store.subscribe;

/** Two entries with the same id are about the same book and day. */
export function getEntryId({ day, work }: Pick<JournalEntry, 'day' | 'work'>) {
  return `${day}-${work.id}`;
}

/** Puts the entries into the journal, in place of those for the same books and days. */
export function withEntries(journal: JournalEntry[], entries: JournalEntry[]) {
  return [...new Map([...journal, ...entries].map(entry => [getEntryId(entry), entry])).values()];
}

export function removeEntry(entry: JournalEntry) {
  store.set(store.get().filter(other => getEntryId(other) !== getEntryId(entry)));
}

/** The entry of a book for a day. A new one starts on the current page, which is where the user last stopped. */
export function openEntry(journal: JournalEntry[], { work, edition }: NewBook, day: string): JournalEntry {
  const entries = journal.filter(entry => entry.work.id === work.id).sort((a, b) => a.day.localeCompare(b.day));
  const last = entries.findLast(entry => entry.day <= day);
  if (last?.day === day) return last;

  return {
    day,
    work,
    edition,
    // Whoever reads a finished book again starts from the beginning.
    page: last && !isFinished(last) ? last.page : 0,
    pageCount: (last ?? entries[0])?.pageCount ?? edition?.pageCount ?? DEFAULT_PAGE_COUNT,
    note: '',
  };
}

export function isFinished({ page, pageCount }: JournalEntry) {
  return page >= pageCount;
}

/** Only a finished book has 100 %. */
export function getPercent({ page, pageCount }: JournalEntry) {
  return Math.floor((page * 100) / pageCount);
}

/** The first page with this percentage. */
export function getPageAt(percent: number, pageCount: number) {
  return Math.ceil((Math.min(percent, 100) * pageCount) / 100);
}
