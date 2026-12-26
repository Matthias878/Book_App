import type { Post } from '@/constants/post';

/** The same posts, but the user likes the one with the id, or no longer does. */
export function changeLike(posts: Post[], id: string, liked: boolean): Post[] {
  return posts.map(post => {
    if (post.id !== id || post.liked === liked) return post;
    return { ...post, liked, likeCount: post.likeCount + (liked ? 1 : -1) };
  });
}
