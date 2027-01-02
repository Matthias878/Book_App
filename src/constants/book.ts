// path: src/constants/book.ts
import type { MentionedWork } from '@/constants/post';
import type { Edition, Work } from '@/constants/work';

export type BookStatus = 'to-read' | 'reading' | 'sharable';

/** A work that stands on a shelf. */
export type Book = {
  id: string;
  work: Work;
  /** Is missing if nobody said which one it is. */
  edition?: Edition;
  /** Is missing until the user picks one, see getStatus. */
  status?: BookStatus;
};

/** A book that is not on a shelf yet. */
export type NewBook = Omit<Book, 'id'>;

/** The language of the app. */
const LANGUAGE = 'en';

/** A book that nobody picked a status for will be read. */
export function getStatus({ status }: Pick<Book, 'status'>): BookStatus {
  return status ?? 'to-read';
}

/** Keeps the first book of each work. */
export function toUniqueWorks<Item extends NewBook>(books: Item[]) {
  const ids = new Set<string>();
  return books.filter(({ work }) => !ids.has(work.id) && ids.add(work.id));
}

/** The title in the language of the edition, or else in that of the app. If it isn't known, the original one. */
export function getTitle({ work, edition }: Pick<Book, 'work' | 'edition'>) {
  return work.translatedTitles[edition?.language ?? LANGUAGE] ?? work.originalTitle;
}

/** What a post needs to link this book after an @ and its title. */
export function toMention(book: Pick<Book, 'work' | 'edition'>): MentionedWork {
  return { id: book.work.id, title: getTitle(book) };
}
