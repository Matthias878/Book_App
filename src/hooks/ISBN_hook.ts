// path: src/hooks/ISBN_hook.ts
import { useEffect, useState } from 'react';

import type { Book } from '@/constants/book';
import { findBookByIsbn } from '../backend/api.ts';
import { createEdition } from '../constants/work.ts';
import { findOrCreateWork } from '../utils/find-work.ts';

type FoundBook = Omit<Book, 'id'>;

/** The answer of Open Library, only with the fields that are used here. */
type OpenLibraryResponse = Record<string, { title?: string; authors?: { name: string }[] }>;

/** Asks the catalogue, then Open Library. The ISBN must not contain hyphens. Is null if neither knows the book. */
export async function fetchBookByIsbn(isbn: string, signal?: AbortSignal): Promise<FoundBook | null> {
  const known = await findBookByIsbn(isbn);
  if (known) return known;

  const key = `ISBN:${isbn}`;
  const response = await fetch(
    `https://openlibrary.org/api/books?bibkeys=${key}&format=json&jscmd=data`,
    { signal },
  );
  if (!response.ok) throw new Error(`Lookup failed (${response.status})`);

  const { [key]: book } = (await response.json()) as OpenLibraryResponse;
  if (!book?.title) return null;

  const author = book.authors?.map(author => author.name).join(', ') ?? 'Unknown author';
  return { work: await findOrCreateWork(book.title, author), edition: createEdition(isbn) };
}

/** Looks up the book whenever the ISBN changes, unless it is null. */
export function useBookByIsbn(isbn: string | null) {
  /** What came out of the last finished lookup. */
  const [result, setResult] = useState<{ isbn: string; data?: FoundBook; error?: string } | null>(null);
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
