// path: src/utils/likes.ts
import type { Post } from '@/constants/post';

/** The most likes for each step but the last one, which has no end. */
const STEP_ENDS = [1, 2, 3, 10, 74, 250];

/** How far a post has come with its likes, from 0 to 6. */
export function getLikeStep(count: number) {
  return STEP_ENDS.filter(end => count > end).length;
}

/** The same posts, but the user likes the one with the id, or no longer does. */
export function changeLike(posts: Post[], id: string, liked: boolean): Post[] {
  return posts.map(post => {
    if (post.id !== id || post.liked === liked) return post;
    return { ...post, liked, likeCount: post.likeCount + (liked ? 1 : -1) };
  });
}
