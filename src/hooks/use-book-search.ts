// path: src/hooks/use-book-search.ts
import { useEffect, useState } from 'react';

import type { NewBook } from '@/constants/book';
import { searchCatalogue, searchSources } from '@/utils/search-books';

/** How long the typing has to pause before the search starts. */
const TYPING_PAUSE_MS = 300;

/** How long it has to pause after that before other sources are asked, because all they find is added to the catalogue. */
const SOURCES_PAUSE_MS = 500;

/** With fewer letters, the other sources would find anything. */
const SOURCES_MIN_LENGTH = 3;

type Result = { text: string; books: NewBook[]; done?: boolean; failed?: boolean };

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/** Keeps the books in their order and adds those that are not among them. */
function addMissing(books: NewBook[], found: NewBook[]) {
  const ids = new Set(books.map(({ work }) => work.id));
  return [...books, ...found.filter(({ work }) => !ids.has(work.id))];
}

/** Searches the catalogue whenever the text changes, then the other sources, unless the catalogue has exactly this book. */
export function useBookSearch(text: string) {
  /** What the last search has found so far. */
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function search() {
      await wait(TYPING_PAUSE_MS);
      if (signal.aborted) return;

      const pause = wait(SOURCES_PAUSE_MS);
      const { books, exact } = await searchCatalogue(text);
      if (signal.aborted) return;

      const done = exact || text.trim().length < SOURCES_MIN_LENGTH;
      setResult({ text, books, done });
      if (done) return;

      await pause;
      if (signal.aborted) return;

      await searchSources(text, found => setResult({ text, books: addMissing(books, found) }), signal);
      if (!signal.aborted) setResult(result => result && { ...result, done: true });
    }

    search().catch(() => {
      if (!signal.aborted) {
        setResult(result => ({ text, books: result?.text === text ? result.books : [], done: true, failed: true }));
      }
    });

    return () => controller.abort();
  }, [text]);

  function getStatus() {
    if (result?.text !== text || !result.done) return 'Searching...';
    if (result.failed) return 'Could not load all books';
    return result.books.length ? null : 'No book found';
  }

  return { books: result?.books, /** What to tell the user below the books. */ status: getStatus() };
}
