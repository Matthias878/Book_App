// path: src/utils/merge-entries.ts
import type { CatalogueEntry, Edition, FoundEntry, Work } from '@/constants/work';
import { isSameWork } from './find-work.ts';

function isSameEdition(a: Edition, b: Edition) {
  return a.id === b.id || (!!a.isbn13 && a.isbn13 === b.isbn13);
}

function shareEdition(a: CatalogueEntry, b: CatalogueEntry) {
  return a.editions.some(edition => b.editions.some(other => isSameEdition(edition, other)));
}

/** Adds what was found to the known entries that it belongs to. */
export function mergeEntries(known: CatalogueEntry[], found: FoundEntry[]) {
  const all = new Map(known.map(entry => [entry.work.id, entry]));
  /** Everything that was compared so far, because one work can have several titles in the same language. */
  const seen = known.map(entry => ({ entry, workId: entry.work.id }));

  const foundIds = new Set<string>();
  const newWorks = new Map<string, Work>();
  const newEditions: { work: Work; edition: Edition }[] = [];
  /** Translations whose work is not known. */
  const unmatched: FoundEntry[] = [];

  // Those without an original title come last, when the most works are known.
  for (const entry of [...found.filter(entry => !entry.originalUnknown), ...found.filter(entry => entry.originalUnknown)]) {
    // Sources often give a volume the ISBN of its set, so an ISBN is only used if the original title is missing.
    const match = (entry.originalUnknown && seen.find(other => shareEdition(other.entry, entry)))
      || seen.find(other => isSameWork(other.entry.work, entry.work));
    if (!match && entry.originalUnknown) {
      unmatched.push(entry);
      continue;
    }

    const { work: oldWork, editions } = match ? all.get(match.workId)! : { work: entry.work, editions: [] };
    // Works of the catalogue stay as they are. A new one gets the titles from everything that belongs to it.
    const isNew = !match || newWorks.has(oldWork.id);
    const work = isNew
      ? { ...oldWork, translatedTitles: { ...entry.work.translatedTitles, ...oldWork.translatedTitles } }
      : oldWork;
    if (isNew) newWorks.set(work.id, work);

    const allEditions = [...editions];
    for (const edition of entry.editions) {
      if (allEditions.some(other => isSameEdition(other, edition))) continue;
      allEditions.push(edition);
      newEditions.push({ work, edition });
    }

    all.set(work.id, { work, editions: allEditions });
    seen.push({ entry, workId: work.id });
    foundIds.add(work.id);
  }

  return {
    /** The works that something was found for, with all their editions. */
    entries: [...foundIds].map(id => all.get(id)!),
    newWorks: [...newWorks.values()],
    newEditions,
    unmatched,
  };
}
