// path: src/utils/feed-rows.ts
import type { Post } from '@/constants/post';

export type FeedRow = {
  post: Post;
  /** The post this one answers. */
  answered?: Post;
  /** Counts the answers to its answers too. */
  answerCount: number;
  /** Whether its answers are shown below. */
  open: boolean;
  /** Whether it can't be seen yet, because it is below the prepared post. */
  prepared: boolean;
};

/**
 * The posts in the order they are shown: below each open post its answers, and below those theirs. Leaves out hidden ones.
 * The answers to the prepared post are also there while it is closed.
 */
export function getFeedRows(posts: Post[], openIds: string[], preparedId?: string): FeedRow[] {
  function getAnswers(id?: string) {
    return posts.filter(post => post.answerTo === id && !post.hidden);
  }

  function countAnswers(id: string): number {
    return getAnswers(id).reduce((count, answer) => count + 1 + countAnswers(answer.id), 0);
  }

  function getRows(answered?: Post, prepared = false): FeedRow[] {
    return getAnswers(answered?.id).flatMap(post => {
      const answerCount = countAnswers(post.id);
      const open = answerCount > 0 && openIds.includes(post.id);
      const row = { post, answered, answerCount, open, prepared };

      return [row, ...(open || post.id === preparedId ? getRows(post, prepared || !open) : [])];
    });
  }

  return getRows();
}
