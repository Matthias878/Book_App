// path: src/backend/sources/open-library.ts
// See https://openlibrary.org/developers/api
import type { Edition, Work } from '@/constants/work';
import type { BookSource } from '@/backend/sources';
import { UNKNOWN_AUTHOR } from '../../constants/work.ts';
import { findTranslatedTitles } from '../../utils/find-translated-titles.ts';
import { isIsbnShaped, normalizeIsbn, toBothIsbns } from '../../utils/isbn-from-text.ts';
import { toLanguageCode } from '../../utils/language-code.ts';

const API_URL = 'https://openlibrary.org';
const MAX_WORKS = 10;
const MAX_EDITIONS = 100;

// Only the fields that are used here.
type FoundWork = {
  key: string;
  title: string;
  author_name?: string[];
  first_publish_year?: number;
  /** Only the one that fits the search best. */
  editions?: { docs: { key: string; title?: string; language?: string[] }[] };
};
type FoundEdition = {
  key: string;
  title?: string;
  isbn_10?: string[];
  isbn_13?: string[];
  physical_format?: string;
  edition_name?: string;
  languages?: { key: string }[];
  publishers?: string[];
  publish_date?: string;
  number_of_pages?: number;
  contributors?: { role: string; name: string }[];
};

async function load<Answer>(path: string, signal?: AbortSignal): Promise<Answer> {
  const response = await fetch(API_URL + path, { signal });
  if (!response.ok) throw new Error(`Open Library failed (${response.status})`);
  return response.json();
}

/** Turns "/works/OL27448W" into "OL27448W". */
const getId = (key: string) => key.slice(key.lastIndexOf('/') + 1);

function toFormat(text = ''): Edition['format'] {
  if (/audio|\bcd\b/i.test(text)) return 'audiobook';
  if (/e-?book|kindle|electronic/i.test(text)) return 'ebook';
  if (/hard/i.test(text)) return 'hardcover';
  if (/paper|soft/i.test(text)) return 'paperback';
}

/** Is only known if there is exactly one. */
function getLanguage(languages: string[] = []) {
  return languages.length === 1 ? toLanguageCode(languages[0]) : undefined;
}

const getEditionLanguage = ({ languages }: FoundEdition) => getLanguage(languages?.map(({ key }) => getId(key)));

function toWork({ key, title, author_name, first_publish_year }: FoundWork, editions: { title?: string; language?: string }[]): Work {
  return {
    id: `openlibrary-${getId(key)}`,
    originalTitle: title,
    translatedTitles: findTranslatedTitles(title, editions),
    author: author_name?.join(', ') ?? UNKNOWN_AUTHOR,
    tags: [],
    firstPublished: first_publish_year?.toString().padStart(4, '0'),
  };
}

function toEdition(edition: FoundEdition): Edition {
  const isbn = [...edition.isbn_13 ?? [], ...edition.isbn_10 ?? []].map(normalizeIsbn).find(isIsbnShaped);

  return {
    id: `openlibrary-${getId(edition.key)}`,
    ...(isbn && toBothIsbns(isbn)),
    format: toFormat(edition.physical_format),
    name: edition.edition_name,
    language: getEditionLanguage(edition),
    translator: edition.contributors?.filter(({ role }) => role === 'Translator').map(({ name }) => name).join(', ') || undefined,
    publisher: edition.publishers?.[0],
    published: /^\d{4}-\d{2}-\d{2}$|\d{4}/.exec(edition.publish_date ?? '')?.[0],
    pageCount: edition.number_of_pages || undefined,
  };
}

export const searchOpenLibrary: BookSource = async ({ text, isbn }, onFound, signal) => {
  const search = isbn ? `isbn=${isbn}` : `q=${encodeURIComponent(text)}`;
  const { docs } = await load<{ docs: FoundWork[] }>(
    `/search.json?${search}&limit=${MAX_WORKS}&fields=key,title,author_name,first_publish_year,editions,editions.key,editions.title,editions.language`,
    signal,
  );

  await onFound(docs.map(doc => ({
    work: toWork(doc, (doc.editions?.docs ?? []).map(({ title, language }) => ({ title, language: getLanguage(language) }))),
    editions: [],
    incomplete: true,
  })));

  // One after the other, because Open Library only allows about one request per second.
  for (const doc of docs) {
    const { entries } = await load<{ entries: FoundEdition[] }>(`${doc.key}/editions.json?limit=${MAX_EDITIONS}`, signal);

    // A work can have more editions than that, but the one with the ISBN must not be missing.
    const wanted = isbn && doc.editions?.docs[0]?.key;
    if (wanted && !entries.some(edition => edition.key === wanted)) entries.push(await load(`${wanted}.json`, signal));

    const work = toWork(doc, entries.map(edition => ({ title: edition.title, language: getEditionLanguage(edition) })));
    await onFound([{ work, editions: entries.map(toEdition) }]);
  }
};
