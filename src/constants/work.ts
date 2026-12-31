// path: src/constants/work.ts
// Not with '@/', because the tests run without the alias.
import { createId } from '../utils/create-id.ts';
import { toBothIsbns } from '../utils/isbn-from-text.ts';
import { isSameText } from '../utils/words.ts';

/** A book, no matter which edition of it. Everyone shares the same ones. */
export type Work = {
  id: string;
  originalTitle: string;
  /** By the code of the language, e.g. "de". */
  translatedTitles: Record<string, string>;
  author: string;
  description?: string;
  tags: string[];
  /** As exact as it is known: "1937-09-21", "1965-08" or "1980". */
  firstPublished?: string;
};

/** One of the versions in which a work was published. A work can have any number of them, also none. */
export type Edition = {
  id: string;
  isbn10?: string;
  isbn13?: string;
  format?: 'hardcover' | 'paperback' | 'ebook' | 'audiobook';
  /** What the publisher calls it, e.g. "75th Anniversary Edition" or "2. Auflage". */
  name?: string;
  /** The code of the language, e.g. "de". */
  language?: string;
  translator?: string;
  editor?: string;
  publisher?: string;
  /** As exact as it is known, like for the work. */
  published?: string;
  pageCount?: number;
  wordCount?: number;
};

/** The author of a work without one, also of those that several people contributed to. */
export const UNKNOWN_AUTHOR = 'Unknown author';

/** A work together with its editions, or with those of them that are known. */
export type CatalogueEntry = { work: Work; editions: Edition[] };

/** An entry from outside of the catalogue. */
export type FoundEntry = CatalogueEntry & {
  /** Is set for a translation without its original title. The work has the title of the edition instead. */
  originalUnknown?: boolean;
  /** Is set while the source still loads the editions. Only the original title and the one that was searched for are known. */
  incomplete?: boolean;
};

export function createWork(title: string, author: string): Work {
  return { id: createId('work'), originalTitle: title, translatedTitles: {}, author, tags: [] };
}

/** The names of everyone who wrote the work. */
export function getAuthors(work: Work) {
  return work.author.split(',').map(name => name.trim());
}

export function isWrittenBy(work: Work, name: string) {
  return getAuthors(work).some(author => isSameText(author, name));
}

/** The ISBN must not contain hyphens. */
export function createEdition(isbn: string): Edition {
  return { id: createId('edition'), ...toBothIsbns(isbn) };
}
