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
function findKnown(entries: CatalogueEntry[]) {
  const texts = entries.flatMap(({ work }) => (
    [work.originalTitle, ...Object.values(work.translatedTitles)].flatMap(title => (
      getLastNames(work).map(name => `${title} ${name}`)
    ))
  ));
  const isbns = entries.flatMap(({ editions }) => editions.flatMap(({ isbn13 }) => isbn13 ?? []));

  return findWorks([...new Set(texts)], [...new Set(isbns)]);
}

/**
 * Asks one source after the other and adds what is missing to the catalogue.
 * Calls onFound with all books so far whenever there are more. If a source fails, the others are still asked.
 */
export async function searchSources(text: string, onFound: (books: NewBook[]) => void, signal?: AbortSignal) {
  const isbn = isIsbnShaped(text) ? normalizeIsbn(text) : undefined;

  const entries = new Map<string, CatalogueEntry>();
  /** Translations whose work is not known yet. The next source may know it. */
  let unmatched: FoundEntry[] = [];
  const errors: unknown[] = [];

  function show(entries: CatalogueEntry[]) {
    const books = entries.map(({ work, editions }) => (
      { work, edition: isbn ? editions.find(({ isbn10, isbn13 }) => isbn === isbn10 || isbn === isbn13) : undefined }
    ));
    const wanted = books.filter(({ edition }) => !isbn || edition);
    if (wanted.length) onFound(wanted);
  }

  async function add(found: FoundEntry[]) {
    const candidates = [...found, ...unmatched];
    if (!candidates.length) return;

    const known = await findKnown(candidates);
    if (signal?.aborted) return;

    const merged = mergeEntries([...known, ...entries.values()], candidates);
    unmatched = merged.unmatched;
    merged.entries.forEach(entry => entries.set(entry.work.id, entry));
    show([...entries.values()]);

    // Without an account, a book is only added to the catalogue once it is on a shelf that gets synced.
    if (getAccount()) {
      await addToCatalogue({
        works: merged.newWorks.map(toWorkRow),
        editions: merged.newEditions.map(({ work, edition }) => toEditionRow(work, edition)),
      });
    }
  }

  for (const search of SOURCES) {
    try {
      await search({ text, isbn }, add, signal);
    } catch (error) {
      errors.push(error);
    }
    if (signal?.aborted) return;
  }

  // Nobody can correct the catalogue, so these are only added to it if the user puts them on a shelf.
  const rest = mergeEntries([], unmatched.map(({ work, editions }) => ({ work, editions }))).entries;
  if (rest.length) show([...entries.values(), ...rest]);
  if (errors.length) throw errors[0];
}
