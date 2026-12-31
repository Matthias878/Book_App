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

/**
 * Each title together with the last name of each author. Works with one of them in common are the same.
 * Different books can have the same title, so the title alone is not enough.
 */
export function getWorkKeys(work: Work) {
  return [work.originalTitle, ...Object.values(work.translatedTitles)]
    .flatMap(title => getLastNames(work).map(name => `${toWords(title).join(' ')} ${name}`));
}

export function isSameWork(a: Work, b: Work) {
  const keys = getWorkKeys(b);
  return getWorkKeys(a).some(key => keys.includes(key));
}

/** Finds the work with this title, in any language, so that it is not in the catalogue twice. Without internet, it is a new one. */
export async function findOrCreateWork(title: string, author: string): Promise<Work> {
  const work = createWork(title, author);
  const works = await searchWorks(`${title} ${author}`).catch(() => []);

  return works.find(known => isSameWork(known, work)) ?? work;
}
