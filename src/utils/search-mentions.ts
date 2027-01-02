// path: src/utils/search-mentions.ts
import type { Mentions } from '@/constants/post';
import { searchPeople, searchWorks } from '../backend/api.ts';
import { getTitle, toMention } from '../constants/book.ts';

/** Someone or something that could be meant by what was typed after an @. */
export type Suggestion = {
  id: string;
  /** The whole handle or title. */
  text: string;
  /** Tells apart those with a similar text. */
  detail: string;
  mentions: Mentions;
};

/** How many people and how many books are suggested. More would not fit above the keyboard. */
const MAX_OF_EACH = 3;

/** Finds people by the start of their handle and books of the catalogue by their title or author. */
export async function searchMentions(typed: string): Promise<Suggestion[]> {
  const [people, works] = await Promise.all([searchPeople(typed, MAX_OF_EACH), searchWorks(typed)]);

  return [
    ...people.map(person => ({
      id: person.handle,
      text: person.handle,
      detail: person.name,
      mentions: { people: [person] },
    })),
    ...works.slice(0, MAX_OF_EACH).map(work => ({
      id: work.id,
      text: getTitle({ work }),
      detail: work.author,
      mentions: { works: [toMention({ work })] },
    })),
  ];
}
