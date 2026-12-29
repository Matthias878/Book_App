// path: src/hooks/ISBN_hook.ts
import { useEffect, useState } from 'react';

import type { NewBook } from '@/constants/book';
import { searchCatalogue, searchSources } from '../utils/search-books.ts';

/** Asks the catalogue, then the other sources. The ISBN must not contain hyphens. Is null if nobody knows the book. */
export async function fetchBookByIsbn(isbn: string, signal?: AbortSignal): Promise<NewBook | null> {
  const { books: [known] } = await searchCatalogue(isbn);
  if (known) return known;

  // The first source that knows the book is enough. The others only add more to the catalogue.
  return new Promise((resolve, reject) => {
    searchSources(isbn, ([book]) => resolve(book), signal).then(() => resolve(null), reject);
  });
}

/** Looks up the book whenever the ISBN changes, unless it is null. */
export function useBookByIsbn(isbn: string | null) {
  /** What came out of the last finished lookup. */
  const [result, setResult] = useState<{ isbn: string; data?: NewBook; error?: string } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isbn) return;

    const controller = new AbortController();

    fetchBookByIsbn(isbn, controller.signal)
      .then(data => setResult(data ? { isbn, data } : { isbn, error: 'No book found for this ISBN.' }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setResult({ isbn, error: error instanceof Error ? error.message : 'Something went wrong.' });
      });

    return () => {
      controller.abort();
      // The next lookup starts without the old result.
      setResult(null);
    };
  }, [isbn, attempt]);

  // Without a result for the current ISBN, its lookup is still running.
  const current = result?.isbn === isbn ? result : null;

  return {
    data: current?.data,
    loading: !!isbn && !current,
    error: current?.error,
    /** Runs the same lookup again. */
    retry: () => setAttempt(attempt => attempt + 1),
  };
}
