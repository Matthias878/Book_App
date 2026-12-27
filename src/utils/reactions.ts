import type { Post } from '@/constants/post';

/** The same posts, but the user reacts to the one with the id with this emoji, too, or no longer does. */
export function changeReaction(posts: Post[], id: string, emoji: string, reacted: boolean): Post[] {
  return posts.map(post => {
    if (post.id !== id || post.ownReactions.includes(emoji) === reacted) return post;

    const { [emoji]: count = 0, ...others } = post.reactions;
    const ownOthers = post.ownReactions.filter(own => own !== emoji);

    // Only an emoji nobody used before comes first, where it is seen. The others keep their place.
    if (reacted && count === 0) {
      return { ...post, reactions: { [emoji]: 1, ...others }, ownReactions: [...ownOthers, emoji] };
    }

    return {
      ...post,
      reactions: !reacted && count === 1 ? others : { ...post.reactions, [emoji]: count + (reacted ? 1 : -1) },
      ownReactions: reacted ? [...ownOthers, emoji] : ownOthers,
    };
  });
}
