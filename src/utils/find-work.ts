// path: src/utils/find-work.ts
import type { Work } from '@/constants/work';
import { searchWorks } from '../backend/api.ts';
import { createWork } from '../constants/work.ts';

function isSame(a: string, b: string) {
  return a.toLowerCase() === b.toLowerCase();
}

/** Finds the work with this title, in any language, so that it is not in the catalogue twice. Without internet, it is a new one. */
export async function findOrCreateWork(title: string, author: string): Promise<Work> {
  const works = await searchWorks(`${title} ${author}`).catch(() => []);
  const known = works.find(work => (
    isSame(work.author, author)
    && [work.originalTitle, ...Object.values(work.translatedTitles)].some(other => isSame(other, title))
  ));

  return known ?? createWork(title, author);
}
