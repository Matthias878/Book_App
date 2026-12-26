import type { Post } from '@/constants/post';

/** The same posts, but the user reacts to the one with the id with this emoji only, or no longer does. */
export function changeReaction(posts: Post[], id: string, reaction?: string): Post[] {
  return posts.map(post => {
    if (post.id !== id || post.reaction === reaction) return post;

    const reactions = { ...post.reactions };
    if (reaction) reactions[reaction] = (reactions[reaction] ?? 0) + 1;
    if (post.reaction) reactions[post.reaction] -= 1;
    if (post.reaction && reactions[post.reaction] === 0) delete reactions[post.reaction];

    return { ...post, reactions, reaction };
  });
}

/** The most frequent emojis, and always the one of the user. They keep their order, so that none moves when tapped. */
export function getShownReactions({ reactions, reaction }: Post, max: number) {
  const emojis = Object.keys(reactions);
  const rank = (emoji: string) => (emoji === reaction ? Infinity : reactions[emoji]);
  const shown = [...emojis].sort((a, b) => rank(b) - rank(a)).slice(0, max);

  return emojis.filter(emoji => shown.includes(emoji));
}
