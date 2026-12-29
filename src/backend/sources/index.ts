// path: src/backend/sources/index.ts
// Where books are looked up that the catalogue doesn't have.
import type { FoundEntry } from '@/constants/work';
import { searchDnb } from './dnb.ts';
import { searchOpenLibrary } from './open-library.ts';

export type BookQuery = {
  /** Words of titles and names. */
  text: string;
  /** Without hyphens. If there is one, only the book with this ISBN is wanted. */
  isbn?: string;
};

/**
 * Calls onFound with the best books first, as often as there are new ones.
 * The same book always has to get the same ids, so that it isn't added twice.
 */
export type BookSource = (
  query: BookQuery,
  onFound: (entries: FoundEntry[]) => Promise<void>,
  signal?: AbortSignal,
) => Promise<void>;

/** In the order they are asked. */
export const SOURCES: BookSource[] = [searchDnb, searchOpenLibrary];
