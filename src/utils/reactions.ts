// path: src/utils/reactions.ts
import type { Post } from '@/constants/post';

/** The same posts, but the user reacts to the one with the id with this emoji, too, or no longer does. */
export function changeReaction(posts: Post[], id: string, emoji: string, reacted: boolean): Post[] {
  return posts.map(post => {
    if (post.id !== id || post.ownReactions.includes(emoji) === reacted) return post;

    const { [emoji]: count = 0, ...others } = post.reactions;
    const ownOthers = post.ownReactions.filter(own => own !== emoji);

    return {
      ...post,
      reactions: !reacted && count === 1 ? others : { ...post.reactions, [emoji]: count + (reacted ? 1 : -1) },
      ownReactions: reacted ? [...ownOthers, emoji] : ownOthers,
    };
  });
}

/** Each emoji with its number, the most frequent ones first. Among equal ones, those of the user come first. */
export function sortReactions({ reactions, ownReactions }: Post) {
  const own = (emoji: string) => Number(ownReactions.includes(emoji));
  return Object.entries(reactions).sort(([a, countA], [b, countB]) => countB - countA || own(b) - own(a));
}
