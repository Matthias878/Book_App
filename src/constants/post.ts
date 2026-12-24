export type Post = {
  id: string;
  authorName: string;
  text: string;
  createdAt: string; // ISO date, e.g. "2026-12-24T14:00:00.000Z"
};

export const MAX_POST_LENGTH = 280;
