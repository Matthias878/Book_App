// path: src/utils/post-marks.ts
import type { Post } from '@/constants/post';

/** What a user can do once with each post, and where the number of people who did it is. */
const COUNTS = {
  liked: 'likeCount',
  hidden: 'hiddenCount',
} as const;

export type PostMark = keyof typeof COUNTS;

/** The same posts, but the user sets the mark on the one with the id, or takes it back. */
export function changeMark(posts: Post[], id: string, mark: PostMark, marked: boolean): Post[] {
  const count = COUNTS[mark];

  return posts.map(post => {
    if (post.id !== id || post[mark] === marked) return post;
    return { ...post, [mark]: marked, [count]: post[count] + (marked ? 1 : -1) };
  });
}
