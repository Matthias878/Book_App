// path: src/utils/search-books.ts
import type { NewBook } from '@/constants/book';
import type { CatalogueEntry, FoundEntry } from '@/constants/work';
import { addToCatalogue, findBookByIsbn, findWorks, searchWorks } from '../backend/api.ts';
import { SOURCES } from '../backend/sources/index.ts';
import { getAccount } from '../constants/account.ts';
import { getLastNames, hasTitle } from './find-work.ts';
import { isIsbnShaped, normalizeIsbn } from './isbn-from-text.ts';
import { toEditionRow, toWorkRow } from './library-rows.ts';
import { mergeEntries } from './merge-entries.ts';

/** Searches the catalogue for a title, an author or an ISBN. It is exact if it is the whole title or the ISBN. */
export async function searchCatalogue(text: string): Promise<{ books: NewBook[]; exact: boolean }> {
  if (isIsbnShaped(text)) {
    const book = await findBookByIsbn(normalizeIsbn(text));
    return { books: book ? [book] : [], exact: !!book };
  }

  const works = await searchWorks(text);
  return { books: works.map(work => ({ work })), exact: works.some(work => hasTitle(work, text)) };
}

/** Finds the entries of the catalogue that could be the same books. */
export function findKnown(entries: CatalogueEntry[]) {
  const texts = entries.flatMap(({ work }) => (
    [work.originalTitle, ...Object.values(work.translatedTitles)].flatMap(title => (
      getLastNames(work).map(name => `${title} ${name}`)
    ))
  ));
  const isbns = entries.flatMap(({ editions }) => editions.flatMap(({ isbn13 }) => isbn13 ?? []));

  return findWorks([...new Set(texts)], [...new Set(isbns)]);
}

/**
 * Asks all sources at once and adds what is missing to the catalogue.
 * Calls onFound with all books so far whenever there are more. If a source fails, the others go on.
 */
export async function searchSources(text: string, onFound: (books: NewBook[]) => void, signal?: AbortSignal) {
  const isbn = isIsbnShaped(text) ? normalizeIsbn(text) : undefined;

  /** What this search has found, and what the catalogue has that could be the same. */
  const known = new Map<string, CatalogueEntry>();
  /** They are shown already, but only added to the catalogue once they are complete. */
  const incomplete = new Map<string, FoundEntry>();
  /** Translations whose work is not known yet. Another source may know it. */
  let unmatched: FoundEntry[] = [];
  /** The ids of the works in the order they were found, so that the books don't move while the user reads them. */
  const order = new Set<string>();
  const errors: unknown[] = [];

  function show(more: CatalogueEntry[] = []) {
    const entries = [...mergeEntries([...known.values()], [...incomplete.values()]).entries, ...more];
    entries.forEach(({ work }) => order.add(work.id));

    const all = new Map([...entries.map(entry => [entry.work.id, entry] as const), ...known]);
    const books = [...order].flatMap(id => all.get(id) ?? []).map(({ work, editions }) => (
      { work, edition: isbn ? editions.find(({ isbn10, isbn13 }) => isbn === isbn10 || isbn === isbn13) : undefined }
    ));
    const wanted = books.filter(({ edition }) => !isbn || edition);
    if (wanted.length) onFound(wanted);
  }

  async function add(found: FoundEntry[]) {
    if (!found.length || signal?.aborted) return;

    const inCatalogue = await findKnown(found);
    if (signal?.aborted) return;

    for (const entry of inCatalogue) {
      if (!known.has(entry.work.id)) known.set(entry.work.id, entry);
    }
    for (const entry of found) {
      if (entry.incomplete) incomplete.set(entry.work.id, entry);
      else incomplete.delete(entry.work.id);
    }

    const merged = mergeEntries([...known.values()], [...found.filter(entry => !entry.incomplete), ...unmatched]);
    unmatched = merged.unmatched;
    for (const entry of merged.entries) {
      known.set(entry.work.id, entry);
      order.add(entry.work.id);
    }
    show();

    // Without an account, a book is only added to the catalogue once it is on a shelf that gets synced.
    if (getAccount()) {
      await addToCatalogue({
        works: merged.newWorks.map(toWorkRow),
        editions: merged.newEditions.map(({ work, edition }) => toEditionRow(work, edition)),
      });
    }
  }

  /** Two sources can find the same book at the same time, so only one adds something at a time. */
  let lastAdd = Promise.resolve();
  function addNext(found: FoundEntry[]) {
    const next = lastAdd.then(() => add(found));
    lastAdd = next.catch(() => {});
    return next;
  }

  await Promise.all(SOURCES.map(search => (
    search({ text, isbn }, addNext, signal).catch((error: unknown) => errors.push(error))
  )));
  if (signal?.aborted) return;

  // Nobody can correct the catalogue, so these are only added to it if the user puts them on a shelf.
  const rest = mergeEntries([], unmatched.map(({ work, editions }) => ({ work, editions }))).entries;
  if (rest.length) show(rest);
  if (errors.length) throw errors[0];
}
