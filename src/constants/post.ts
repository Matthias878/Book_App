// path: src/constants/post.ts
import type { Profile } from '@/constants/account';

/** A work with the title that follows the @ in the text, as it can have several ones. */
export type MentionedWork = { id: string; title: string };

/** What a post is about. People and works are linked in its text, each after an @. */
export type Mentions = {
  people?: Profile[];
  libraryIds?: string[];
  works?: MentionedWork[];
};

export type Post = {
  id: string;
  authorName: string;
  /** Is missing on the user's own posts, because they can still change their handle. */
  authorHandle?: string;
  /** Whether the author is in the reading mode. Is missing on the user's own posts, as they never see them in it. */
  authorReadingNow?: boolean;
  /** With the handles of people, see src/utils/mentions.ts. */
  text: string;
  createdAt: string; // ISO date, e.g. "2026-12-24T14:00:00.000Z"
  /** The id of the post this one answers. Without it, the post stands in the feed by itself. */
  answerTo?: string;
  /** The book an activity is about. */
  bookId?: string;
  mentions?: Mentions;
  /** How many people like the post, the user included. */
  likeCount: number;
  /** Whether the user likes the post. */
  liked: boolean;
  /** How many people swiped the post away, the user included. */
  hiddenCount: number;
  /** Whether the user swiped the post away and no longer sees it. */
  hidden: boolean;
  /** How many people reacted with each emoji, the user included. */
  reactions: Record<string, number>;
  /** The emojis the user reacted with. */
  ownReactions: string[];
};

export const MAX_POST_LENGTH = 280;

export const LIKE = '🥰';

/** The emojis around the search: six next to it, then twelve around those. */
export const REACTIONS = [
  '❤️', '🤗', '😊', '😂', '👏', '🎉',
  '😍', '🤩', '🥺', '😌', '👍', '🙌', '🙏', '💪', '✨', '🌻', '☕', '📚',
];
