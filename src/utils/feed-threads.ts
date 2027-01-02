// path: src/utils/feed-threads.ts
import type { Post } from '@/constants/post';

/** A post with everything below it. */
export type FeedThread = {
  post: Post;
  /** The post this one answers. */
  answered?: Post;
  /** Is empty for a hidden post. */
  answers: FeedThread[];
  /** Counts the answers to its answers too, but no hidden ones. */
  answerCount: number;
};

/** The answers to a post, or the posts that stand in the feed by themselves, in the order of the posts. */
export function getThreads(posts: Post[], answered?: Post): FeedThread[] {
  return posts.filter(({ answerTo }) => answerTo === answered?.id).map(post => {
    const answers = post.hidden ? [] : getThreads(posts, post);
    const shown = answers.filter(answer => !answer.post.hidden);

    return {
      post,
      answered,
      answers,
      answerCount: shown.reduce((count, answer) => count + 1 + answer.answerCount, 0),
    };
  });
}

/** Whether the post or any answer below it fits. */
export function threadFits({ post, answers }: FeedThread, fits: (post: Post) => boolean): boolean {
  return fits(post) || answers.some(answer => threadFits(answer, fits));
}
