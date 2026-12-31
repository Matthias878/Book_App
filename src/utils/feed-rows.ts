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
};

/** The posts in the order they are shown: below each open post its answers, and below those theirs. Leaves out hidden ones. */
export function getFeedRows(posts: Post[], openIds: string[]): FeedRow[] {
  function getAnswers(id?: string) {
    return posts.filter(post => post.answerTo === id && !post.hidden);
  }

  function countAnswers(id: string): number {
    return getAnswers(id).reduce((count, answer) => count + 1 + countAnswers(answer.id), 0);
  }

  function getRows(answered?: Post): FeedRow[] {
    return getAnswers(answered?.id).flatMap(post => {
      const answerCount = countAnswers(post.id);
      const open = answerCount > 0 && openIds.includes(post.id);

      return [{ post, answered, answerCount, open }, ...(open ? getRows(post) : [])];
    });
  }

  return getRows();
}
