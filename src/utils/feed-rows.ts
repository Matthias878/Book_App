import type { Post } from '@/constants/post';

export type FeedRow = {
  post: Post;
  /** The post this one answers. */
  answered?: Post;
  answerCount: number;
};

/** The posts in the order they are shown: below each open post its answers, and below those theirs. */
export function getFeedRows(posts: Post[], openIds: string[]): FeedRow[] {
  function getRows(answered?: Post): FeedRow[] {
    return posts
      .filter(post => post.answerTo === answered?.id)
      .flatMap(post => [
        { post, answered, answerCount: posts.filter(other => other.answerTo === post.id).length },
        ...(openIds.includes(post.id) ? getRows(post) : []),
      ]);
  }

  return getRows();
}
