// path: src/utils/mentions.ts
// In the text of a post, a handle or a title follows each @. Whom or what it stands for is in the mentions of the post.
import type { Mentions, Post } from '@/constants/post';

type PostText = Pick<Post, 'text' | 'mentions'>;

/** A piece of a post. It is a link if it has a handle or the id of a work. */
export type PostPart = { text: string; handle?: string; workId?: string };

const isLink = ({ handle, workId }: PostPart) => !!(handle ?? workId);

/** Whether the word or title starts at this place and also ends as a whole word. */
function standsAt(text: string, index: number, typed: string) {
  const end = index + typed.length;
  return text.slice(index, end).toLowerCase() === typed.toLowerCase() && !/^[\p{L}\p{N}_]/u.test(text.slice(end));
}

/** Splits a post into its links and the text between them. People are shown with their name instead of their handle. */
export function splitPost({ text, mentions }: PostText): PostPart[] {
  const links = [
    ...(mentions?.works ?? []).map(({ id, title }) => ({ typed: title, shown: title, workId: id })),
    ...(mentions?.people ?? []).map(({ handle, name }) => ({ typed: handle, shown: name, handle })),
    // The longest one first, because "@Dune Messiah" also starts with "@Dune".
  ].sort((a, b) => b.typed.length - a.typed.length);

  const parts: PostPart[] = [];
  /** Where the text after the last link starts. */
  let start = 0;

  for (const { index } of text.matchAll(/(?<![\p{L}\p{N}_])@/gu)) {
    const link = index >= start && links.find(({ typed }) => standsAt(text, index + 1, typed));
    if (!link) continue;

    const { typed, shown, ...target } = link;
    if (index > start) parts.push({ text: text.slice(start, index) });
    parts.push({ text: `@${shown}`, ...target });
    start = index + 1 + typed.length;
  }

  if (start < text.length) parts.push({ text: text.slice(start) });
  return parts;
}

/** The handles in a text, each after an @. An email address has none. */
export function findHandles(text: string) {
  return [...text.matchAll(/(?<!\w)@(\w+)/g)].map(([, handle]) => handle.toLowerCase());
}

/** The handles that were typed without choosing a suggestion. Maybe nobody has them. */
export function findUnknownHandles(post: PostText) {
  return splitPost(post).filter(part => !isLink(part)).flatMap(({ text }) => findHandles(text));
}

/** What is being typed after an @ at the end of the text. Is empty if there is none, or if it already is a link. */
export function findTyped(post: PostText) {
  const last = splitPost(post).at(-1);
  if (!last || isLink(last)) return '';

  return last.text.match(/(?<![\p{L}\p{N}_])@([^\s@][^@\n]*)$/u)?.[1] ?? '';
}

/** Leaves out the people and books that the text doesn't link to, e.g. because they were deleted from it again. */
export function keepLinked({ text, mentions }: PostText): Mentions {
  const parts = splitPost({ text, mentions });

  return {
    ...mentions,
    people: mentions?.people?.filter(({ handle }) => parts.some(part => part.handle === handle)),
    works: mentions?.works?.filter(({ id }) => parts.some(part => part.workId === id)),
  };
}

export function mergeMentions(...all: (Mentions | undefined)[]): Mentions {
  return {
    people: all.flatMap(mentions => mentions?.people ?? []),
    libraryIds: all.flatMap(mentions => mentions?.libraryIds ?? []),
    works: all.flatMap(mentions => mentions?.works ?? []),
  };
}
