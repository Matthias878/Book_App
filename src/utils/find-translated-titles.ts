// path: src/utils/find-translated-titles.ts
import { toWords } from './words.ts';

/** The most common one, and of those the shortest, because the others often name a volume or a publisher too. */
function pickTitle(titles: string[]) {
  const keys = titles.map(title => toWords(title).join(' '));
  const count = (title: string) => keys.filter(key => key === toWords(title).join(' ')).length;

  return titles.reduce((best, title) => (
    count(title) > count(best) || (count(title) === count(best) && title.length < best.length) ? title : best
  ));
}

/** Finds the title of a work in each language, by the titles of its editions. */
export function findTranslatedTitles(originalTitle: string, editions: { title?: string; language?: string }[]) {
  const titles = new Map<string, string[]>();
  for (const { title, language } of editions) {
    if (title && language) titles.set(language, [...titles.get(language) ?? [], title]);
  }

  // The original language is the one that has the original title most often.
  const countOriginal = (titles: string[]) => titles.filter(title => title === originalTitle).length;
  const [original] = [...titles].sort(([, a], [, b]) => countOriginal(b) - countOriginal(a));
  if (original && countOriginal(original[1])) titles.delete(original[0]);

  return Object.fromEntries([...titles].map(([language, titles]) => [language, pickTitle(titles)]));
}
