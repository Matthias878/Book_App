// path: src/utils/feed-filters.ts
// Every feed is the same one with another filter. Each place that shows one has its filter here.
import type { Profile } from '@/constants/account';
import type { Library } from '@/constants/library';
import type { Mentions, Post } from '@/constants/post';
import { getAllBooks, getEditors } from '../constants/library.ts';

export type FeedFilter = {
  fits: (post: Post) => boolean;
  /** What a new post mentions if it is written in this feed, so that it appears there, too. */
  mentions: Mentions;
};

/** Whether a post mentions at least one of these. */
function mentionsAny(
  { mentions: { people = [], libraryIds = [], works = [] } = {} }: Post,
  about: { handles: string[]; libraryIds: string[]; workIds: string[] },
) {
  return people.some(({ handle }) => about.handles.includes(handle))
    || libraryIds.some(id => about.libraryIds.includes(id))
    || works.some(({ id }) => about.workIds.includes(id));
}

/** Posts about a library, those who can edit it, or its books. */
export function aboutLibrary(library: Library, profile: Profile): FeedFilter {
  const about = {
    handles: getEditors(library, profile).map(({ handle }) => handle),
    libraryIds: [library.id],
    workIds: getAllBooks([library]).map(({ work }) => work.id),
  };

  return { fits: post => mentionsAny(post, about), mentions: { libraryIds: about.libraryIds } };
}
