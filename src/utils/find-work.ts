// path: src/utils/find-work.ts
import type { Work } from '@/constants/work';
import { searchWorks } from '../backend/api.ts';
import { createWork, getAuthors } from '../constants/work.ts';
import { isSameText, toWords } from './words.ts';

/** Whether this is a title of the work, in any language. */
export function hasTitle(work: Work, title: string) {
  return [work.originalTitle, ...Object.values(work.translatedTitles)].some(other => isSameText(other, title));
}

/** Without the first names, because they are written in many ways, e.g. "J. R. R." or "John Ronald Reuel". */
export function getLastNames(work: Work) {
  return getAuthors(work).map(name => toWords(name).at(-1) ?? '');
}

/** Different books can have the same title, so they also need to have an author in common. */
export function isSameWork(a: Work, b: Work) {
  const lastNames = getLastNames(b);

  return [a.originalTitle, ...Object.values(a.translatedTitles)].some(title => hasTitle(b, title))
    && getLastNames(a).some(name => lastNames.includes(name));
}

/** Finds the work with this title, in any language, so that it is not in the catalogue twice. Without internet, it is a new one. */
export async function findOrCreateWork(title: string, author: string): Promise<Work> {
  const work = createWork(title, author);
  const works = await searchWorks(`${title} ${author}`).catch(() => []);

  return works.find(known => isSameWork(known, work)) ?? work;
}
