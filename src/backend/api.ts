// path: src/backend/api.ts
// The only file that will talk to the backend.
// For now it returns dummy posts and books and keeps dummy accounts, which reset when the app reloads.
import type { Post } from '@/constants/post';
import type { Edition, Work } from '@/constants/work';
import {
  getAccount,
  getProfile,
  setAccount,
  setGuest,
  type Account,
  type Profile,
  type User,
} from '../constants/account.ts';
import { changeLike } from '../utils/likes.ts';
import { changeReaction } from '../utils/reactions.ts';
import { createSearch } from '../utils/search.ts';
import { dummyUsers } from './dummy-users.ts';
import { dummyEditions, dummyWorks } from './dummy-works.ts';

// Ends the name on everything that is published automatically.
const ACTIVITY_SUFFIX = '-activity';

// Newest first, answers included.
let dummyPosts: Post[] = [
  {
    id: '6',
    authorName: 'Ben',
    authorHandle: 'ben_and_coffee',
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
    authorHandle: 'clara_b',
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
    authorHandle: 'anna_reads',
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
    authorHandle: 'clara_b',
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
    authorHandle: 'ben_and_coffee',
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
    authorHandle: 'anna_reads',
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

// --------------------------------------------------
// Account
// --------------------------------------------------

let dummyAccounts: (Account & { password: string })[] = [];

// Fails if someone else has the handle.
function checkHandle(handle: string, email?: string) {
  const others = [...dummyUsers, ...dummyAccounts.filter(account => account.email !== email)];
  if (others.some(other => other.handle === handle)) {
    throw new Error(`@${handle} is already taken`);
  }
}

// Creates an account and logs in.
export async function signUp(email: string, password: string, profile: Profile): Promise<void> {
  await wait();
  if (dummyAccounts.some(account => account.email === email)) {
    throw new Error('There already is an account with this email');
  }
  checkHandle(profile.handle, email);

  dummyAccounts = [...dummyAccounts, { ...profile, email, password }];
  setAccount({ ...profile, email });
}

export async function logIn(email: string, password: string): Promise<void> {
  await wait();
  const account = dummyAccounts.find(account => account.email === email && account.password === password);
  if (!account) throw new Error('Wrong email or password');

  setAccount({ name: account.name, handle: account.handle, email });
}

export async function logOut(): Promise<void> {
  await wait();
  setAccount(null);
}

// Without an account, the profile is only known on this device.
export async function saveProfile(profile: Profile): Promise<void> {
  await wait();
  const email = getAccount()?.email;
  checkHandle(profile.handle, email);

  if (!email) {
    setGuest(profile);
    return;
  }

  dummyAccounts = dummyAccounts.map(account => (account.email === email ? { ...account, ...profile } : account));
  setAccount({ ...profile, email });
}

// --------------------------------------------------
// Other users
// --------------------------------------------------

export async function getUser(handle: string): Promise<User> {
  await wait();
  const user = dummyUsers.find(user => user.handle === handle);
  if (!user) throw new Error(`There is no @${handle}`);

  return user;
}

// --------------------------------------------------
// Works and their editions
// --------------------------------------------------

const searchDummyWorks = createSearch(dummyWorks, work => [
  work.title,
  ...Object.values(work.titlesInOtherLanguages),
  work.author,
  ...work.tags,
  work.firstPublished,
  work.description,
]);

// Returns the works that fit the text, the best one first, or all of them if there is no text.
export async function searchWorks(text: string): Promise<Work[]> {
  await wait();
  return searchDummyWorks(text);
}

export async function getEditions(workId: string): Promise<Edition[]> {
  await wait();
  return dummyEditions.filter(edition => edition.workId === workId);
}

// --------------------------------------------------
// Posts
// --------------------------------------------------

// Returns all posts and answers, newest first.
export async function getPosts(): Promise<Post[]> {
  await wait();
  return dummyPosts;
}

// Returns everything the user did, newest first. The dummy posts have no activities of others.
export async function getActivities(): Promise<Post[]> {
  const posts = await getPosts();
  return posts.filter(post => post.authorName.endsWith(ACTIVITY_SUFFIX));
}

// Creates a post, or an answer to the post with the id answerTo. It still has to be sent.
export function createPost(text: string, answerTo?: string): Post {
  return {
    id: String(Date.now()),
    authorName: getProfile().name,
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
  const { name } = getProfile();
  const activity = {
    ...createPost(`${name} ${action}`),
    authorName: name + ACTIVITY_SUFFIX,
    bookId,
  };

  // Nobody waits for an activity, so one that can't be sent is dropped.
  sendPost(activity).catch(() => {});
}
