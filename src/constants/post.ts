export type Comment = {
  id: string;
  authorName: string;
  text: string;
  createdAt: string; // ISO date, e.g. "2026-12-24T14:00:00.000Z"
};

/** Holds its comments like a shelf holds its books. */
export type Post = Comment & {
  comments: Comment[]; // oldest first
};

/** Also the limit for comments. */
export const MAX_POST_LENGTH = 280;
