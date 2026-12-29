// path: src/backend/sources/dnb.ts
// The catalogue of the German National Library, see https://www.dnb.de/EN/sru
import { DOMParser, type Element } from '@xmldom/xmldom';

import type { Edition, FoundEntry, Work } from '@/constants/work';
import type { BookQuery, BookSource } from '@/backend/sources';
import { UNKNOWN_AUTHOR } from '../../constants/work.ts';
import { isIsbnShaped, normalizeIsbn, toBothIsbns } from '../../utils/isbn-from-text.ts';
import { toLanguageCode } from '../../utils/language-code.ts';
import { splitWords, toWords } from '../../utils/words.ts';

const API_URL = 'https://services.dnb.de/sru/dnb?version=1.1&operation=searchRetrieve&recordSchema=MARC21-xml';
const MAX_RECORDS = 50;

/** The namespace of the format of the records, see https://www.loc.gov/marc/bibliographic/ */
const MARC = 'http://www.loc.gov/MARC21/slim';

/** A field of a record: the texts of its parts, by their letter. */
type Field = Record<string, string[]>;

/** Every word has to be in a title or in the name of a person. */
function toCql({ text, isbn }: BookQuery) {
  const terms = isbn ? [`num="${isbn}"`] : splitWords(text.normalize('NFC')).map(word => `(tit="${word}" or per="${word}")`);
  return [...terms, 'mat=books'].join(' and ');
}

/** Reads the fields of a record by their number. */
function readFields(record: Element) {
  const fields = new Map<string, Field[]>();

  for (const element of record.getElementsByTagNameNS(MARC, 'datafield')) {
    const field: Field = {};
    for (const part of element.getElementsByTagNameNS(MARC, 'subfield')) {
      // Marks around an article like "Der" say that it doesn't count for sorting. Accents are separate characters.
      const text = (part.textContent ?? '').replace(/[\u0098\u009c]/g, '').normalize('NFC').trim();
      (field[part.getAttribute('code') ?? ''] ??= []).push(text);
    }
    const tag = element.getAttribute('tag') ?? '';
    fields.set(tag, [...fields.get(tag) ?? [], field]);
  }

  return (tag: string) => fields.get(tag) ?? [];
}

/** Turns "Tolkien, J. R. R." into "J. R. R. Tolkien". */
function turnName(name: string) {
  return name.split(', ').reverse().join(' ');
}

/** Cuts off what older records have in the same place, e.g. "Der Kreuzzug : Roman / [dt. Übers. von ...]". */
function cutTitle(title?: string) {
  return title?.split(/ [:/] /)[0];
}

/** Reads "Broschur : EUR 16.00 (DE)", "kart. : DM 19.90" and so on. */
function toFormat(text = ''): Edition['format'] {
  if (/brosch|kart|taschenb|paperback/i.test(text)) return 'paperback';
  if (/festeinb|geb|gb\.|pp\.|leinen|lw\.|hardcover/i.test(text)) return 'hardcover';
}

/** Turns "11/2024" into "2024-11". Of everything else, e.g. "[2022]" or "September 2022", only the year is used. */
function toDate(text = '') {
  const [, month, year] = /^(\d{2})\/(\d{4})$/.exec(text) ?? [];
  return year ? `${year}-${month}` : /\d{4}/.exec(text)?.[0];
}

/** Is empty if the record is not a book. */
function toEntry(record: Element): FoundEntry[] {
  const leader = record.getElementsByTagNameNS(MARC, 'leader')[0]?.textContent ?? '';
  const id = [...record.getElementsByTagNameNS(MARC, 'controlfield')]
    .find(field => field.getAttribute('tag') === '001')?.textContent;
  const get = readFields(record);
  const [{ a: [mainTitle] = [], n: [part] = [], p: [partTitle] = [] } = {}] = get('245');

  // "m" at 7 is something that was published on its own, "a" at 19 a set of several books.
  const isBook = leader[7] === 'm' && leader[19] !== 'a'
    // Calendars, puzzles and games have no text.
    && get('336').some(field => field.b?.includes('txt'));
  if (!isBook || !id || !mainTitle) return [];

  /** The names of the people who had this role. */
  const getPeople = (role: string) => [...get('100'), ...get('700')]
    .filter(person => person.a && person['4']?.includes(role))
    .map(person => turnName(person.a[0]))
    .join(', ') || undefined;

  const languages = get('041').flatMap(field => field.a ?? []);
  const language = languages.length === 1 ? toLanguageCode(languages[0]) : undefined;
  const translator = getPeople('trl');
  const isTranslation = !!translator || get('041').some(field => field.h);

  const title = cutTitle(partTitle ?? (part ? `${mainTitle}, ${part}` : mainTitle))!;
  const originalTitle = cutTitle(get('240')[0]?.a?.[0]);

  const work: Work = {
    id: `dnb-work-${id}`,
    originalTitle: originalTitle ?? title,
    translatedTitles: language && (isTranslation || originalTitle) ? { [language]: title } : {},
    author: getPeople('aut') ?? UNKNOWN_AUTHOR,
    tags: [],
  };
  // One with a note, e.g. "Teil 1-3", belongs to the set that the book is a part of.
  const isbn = get('020').filter(field => !field.q).flatMap(field => field.a ?? []).map(normalizeIsbn).find(isIsbnShaped);
  const edition: Edition = {
    id: `dnb-${id}`,
    ...(isbn && toBothIsbns(isbn)),
    format: toFormat(get('020')[0]?.c?.[0]),
    name: get('250')[0]?.a?.[0],
    language,
    translator,
    editor: getPeople('edt'),
    publisher: get('264')[0]?.b?.[0],
    published: toDate(get('264')[0]?.c?.[0]),
    pageCount: Number(/(\d+) (?:S\.|Seiten)/.exec(get('300')[0]?.a?.[0] ?? '')?.[1]) || undefined,
  };

  return [{ work, editions: [edition], originalUnknown: isTranslation && !originalTitle }];
}

/** The better a book fits the search, the lower. */
function rate({ work }: FoundEntry, words: string[]) {
  return Math.min(...[work.originalTitle, ...Object.values(work.translatedTitles)].map(title => {
    const titleWords = toWords(title);
    const known = [...titleWords, ...toWords(work.author)];
    // A missing word may be in the subtitle. It counts more than any number of words that nobody searched for.
    return titleWords.length + 1000 * words.filter(word => !known.includes(word)).length;
  }));
}

export const searchDnb: BookSource = async (query, onFound, signal) => {
  const response = await fetch(
    `${API_URL}&maximumRecords=${MAX_RECORDS}&query=${encodeURIComponent(toCql(query))}`,
    { signal },
  );
  if (!response.ok) throw new Error(`The German National Library failed (${response.status})`);

  const document = new DOMParser().parseFromString(await response.text(), 'text/xml');
  const words = toWords(query.text);
  // The newest record comes first.
  await onFound([...document.getElementsByTagNameNS(MARC, 'record')]
    .flatMap(toEntry)
    .sort((a, b) => rate(a, words) - rate(b, words)));
};
