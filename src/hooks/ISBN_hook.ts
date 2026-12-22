// path: src/hooks/ISBN_hook.ts
import { useCallback, useEffect, useState } from 'react';

// --------------------------------------------------
// Types
// --------------------------------------------------

export type BookLookupResult = {
    title: string;
    author: string;
};

type LookupState = {
    data: BookLookupResult | null;
    loading: boolean;
    error: string | null;
};

// Shape of the Open Library response (only the fields we use)
type OpenLibraryBook = {
    title?: string;
    authors?: { name: string }[];
};

type OpenLibraryResponse = Record<string, OpenLibraryBook>;

// --------------------------------------------------
// API call
// --------------------------------------------------

const OPEN_LIBRARY_URL = 'https://openlibrary.org/api/books';

/** Removes hyphens/spaces so "978-0-7475-3269-9" becomes "9780747532699". */
export function normalizeIsbn(isbn: string) {
    return isbn.replace(/[\s-]/g, '').toUpperCase();
}

/** True if the input (hyphens/spaces allowed) is shaped like an ISBN-10 or ISBN-13. */
export function isValidIsbn(isbn: string) {
    return /^(\d{9}[\dX]|\d{13})$/.test(normalizeIsbn(isbn));
}

/**
 * Looks up a book's title and author by ISBN (10 or 13).
 * Returns null if the ISBN isn't in the database.
 * Throws on network errors or invalid input.
 */
export async function fetchBookByIsbn(
    isbn: string,
    signal?: AbortSignal,
): Promise<BookLookupResult | null> {
    const clean = normalizeIsbn(isbn);

    if (!isValidIsbn(clean)) {
        throw new Error('Invalid ISBN. Expected 10 or 13 characters.');
    }

    const key = `ISBN:${clean}`;
    const url = `${OPEN_LIBRARY_URL}?bibkeys=${key}&format=json&jscmd=data`;

    const response = await fetch(url, { signal });

    if (!response.ok) {
        throw new Error(`Lookup failed (${response.status})`);
    }

    const json = (await response.json()) as OpenLibraryResponse;
    const book = json[key];

    // Open Library returns {} when nothing is found
    if (!book?.title) return null;

    return {
        title: book.title,
        author: book.authors?.map(a => a.name).join(', ') ?? 'Unknown author',
    };
}

// --------------------------------------------------
// Hook
// --------------------------------------------------

/**
 * Fetches title + author for the given ISBN whenever it changes.
 * Pass null/undefined/'' to skip the request.
 * Call `retry()` to run the same lookup again (e.g. after a network error).
 *
 * const { data, loading, error, retry } = useBookByIsbn(isbn);
 */
export function useBookByIsbn(isbn?: string | null): LookupState & { retry: () => void } {
    const [state, setState] = useState<LookupState>({
        data: null,
        loading: false,
        error: null,
    });
    const [attempt, setAttempt] = useState(0);

    const retry = useCallback(() => setAttempt(n => n + 1), []);

    useEffect(() => {
        if (!isbn) {
            setState({ data: null, loading: false, error: null });
            return;
        }

        const controller = new AbortController();
        setState({ data: null, loading: true, error: null });

        fetchBookByIsbn(isbn, controller.signal)
            .then(data => {
                setState({
                    data,
                    loading: false,
                    error: data ? null : 'No book found for this ISBN.',
                });
            })
            .catch((err: unknown) => {
                if (err instanceof Error && err.name === 'AbortError') return;
                setState({
                    data: null,
                    loading: false,
                    error: err instanceof Error ? err.message : 'Something went wrong.',
                });
            });

        return () => controller.abort();
    }, [isbn, attempt]);

    return { ...state, retry };
}