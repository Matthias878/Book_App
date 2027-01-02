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
function mentionsAny({ mentions }: Post, { handles, libraryIds, workIds }: Required<Mentions>) {
  const hasAny = (ids: string[], mentioned: string[] = []) => mentioned.some(id => ids.includes(id));

  return hasAny(handles, mentions?.handles)
    || hasAny(libraryIds, mentions?.libraryIds)
    || hasAny(workIds, mentions?.workIds);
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
