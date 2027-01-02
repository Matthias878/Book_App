// path: src/utils/record-reading.ts
import { getEntryId, getJournal, isFinished, setJournal, withEntries, type JournalEntry } from '../constants/journal.ts';
import { findOwnBook, setBookStatus } from '../constants/library.ts';
import { addReadingDays } from '../constants/reading-days.ts';
import { fromDayKey } from './month.ts';

/** Saves what the user read, and returns the entries that finish their book. Those books can be shared from now on. */
export function recordReading(entries: JournalEntry[]) {
  const before = new Map(getJournal().map(entry => [getEntryId(entry), entry]));
  const finished = entries.filter(entry => {
    const known = before.get(getEntryId(entry));
    return isFinished(entry) && !(known && isFinished(known));
  });

  setJournal(withEntries(getJournal(), entries));
  addReadingDays(entries.map(({ day }) => fromDayKey(day)));

  for (const { work } of finished) {
    // It may have left the libraries in the meantime.
    const book = findOwnBook(work);
    if (book) setBookStatus(book.id, 'sharable');
  }

  return finished;
}
