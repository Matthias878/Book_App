// The only file that will talk to the backend.
// For now it returns dummy posts, which reset when the app reloads.
import type { Post } from '@/constants/post';
import { changeLike } from '../utils/likes.ts';
import { changeReaction } from '../utils/reactions.ts';

// The user, until there are accounts.
export const USER = { name: 'Me', handle: 'me' };

// The name on everything that is published automatically.
const ACTIVITY_NAME = `${USER.name}-activity`;

// Newest first, answers included.
let dummyPosts: Post[] = [
  {
    id: '6',
    authorName: 'Ben',
    text: 'Does anyone know a good place for coffee?',
    createdAt: '2026-12-24T12:30:00.000Z',
    likeCount: 3,
    liked: false,
    reactions: { '👍': 2, '😂': 1 },
    ownReactions: [],
  },
  {
    id: '5',
    authorName: 'Clara',
    text: 'Then I should finally start it.',
    createdAt: '2026-12-24T11:50:00.000Z',
    answerTo: '4',
    likeCount: 0,
    liked: false,
    reactions: {},
    ownReactions: [],
  },
  {
    id: '4',
    authorName: 'Anna',
    text: 'Dune, for the third time.',
    createdAt: '2026-12-24T11:45:00.000Z',
    answerTo: '3',
    likeCount: 12,
    liked: true,
    reactions: { '🔥': 4, '📚': 2 },
    ownReactions: ['🔥'],
  },
  {
    id: '3',
    authorName: 'Clara',
    text: 'Nice to see you here. What are you reading at the moment?',
    createdAt: '2026-12-24T11:20:00.000Z',
    answerTo: '1',
    likeCount: 1,
    liked: false,
    reactions: { '👀': 1 },
    ownReactions: [],
  },
  {
    id: '2',
    authorName: 'Ben',
    text: 'Welcome, Anna!',
    createdAt: '2026-12-24T10:05:00.000Z',
    answerTo: '1',
    likeCount: 0,
    liked: false,
    reactions: {},
    ownReactions: [],
  },
  {
    id: '1',
    authorName: 'Anna',
    text: 'Hello world, this is the first post!',
    createdAt: '2026-12-24T10:00:00.000Z',
    likeCount: 240,
    liked: false,
    reactions: { '🎉': 31, '❤️': 24, '👏': 12, '🙏': 2, '🔥': 9 },
    ownReactions: [],
  },
];

// Pretends that the internet takes a moment to answer.
function wait(ms = 500) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

// Returns all posts and answers, newest first.
export async function getPosts(): Promise<Post[]> {
  await wait();
  return dummyPosts;
}

// Returns everything the user did, newest first.
export async function getActivities(): Promise<Post[]> {
  const posts = await getPosts();
  return posts.filter(post => post.authorName === ACTIVITY_NAME);
}

// Creates a post, or an answer to the post with the id answerTo. It still has to be sent.
export function createPost(text: string, answerTo?: string): Post {
  return {
    id: String(Date.now()),
    authorName: USER.name,
    text,
    createdAt: new Date().toISOString(),
    answerTo,
    likeCount: 0,
    liked: false,
    reactions: {},
    ownReactions: [],
  };
}

export async function sendPost(post: Post): Promise<void> {
  await wait();
  dummyPosts = [post, ...dummyPosts];
}

// Likes a post for the user, or takes the like back.
export async function sendLike(id: string, liked: boolean): Promise<void> {
  await wait();
  dummyPosts = changeLike(dummyPosts, id, liked);
}

// Reacts to a post for the user, or takes the reaction with this emoji back.
export async function sendReaction(id: string, emoji: string, reacted: boolean): Promise<void> {
  await wait();
  dummyPosts = changeReaction(dummyPosts, id, emoji, reacted);
}

// Publishes a post about something the user did, e.g. "has started to read Dune by Frank Herbert".
export function publishActivity(action: string, bookId?: string) {
  const activity = {
    ...createPost(`${USER.name} ${action}`),
    authorName: ACTIVITY_NAME,
    bookId,
  };

  // Nobody waits for an activity, so one that can't be sent is dropped.
  sendPost(activity).catch(() => {});
}
