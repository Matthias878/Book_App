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
import { createId } from '../utils/create-id.ts';
import { changeLike } from '../utils/likes.ts';
import { changeReaction } from '../utils/reactions.ts';
import { createSearch } from '../utils/search.ts';
import { dummyPosts } from './dummy-posts.ts';
import { dummyUsers } from './dummy-users.ts';
import { dummyEditions, dummyWorks } from './dummy-works.ts';

/** Ends the name on everything that is published automatically. */
const ACTIVITY_SUFFIX = '-activity';

/** Pretends that the internet takes a moment to answer. */
function wait() {
  return new Promise<void>(resolve => setTimeout(resolve, 500));
}

// --------------------------------------------------
// Account
// --------------------------------------------------

let accounts: (Account & { password: string })[] = [];

/** Fails if someone else has the handle. */
function checkHandle(handle: string, email?: string) {
  const others = [...dummyUsers, ...accounts.filter(account => account.email !== email)];
  if (others.some(other => other.handle === handle)) {
    throw new Error(`@${handle} is already taken`);
  }
}

/** Creates an account and logs in. */
export async function signUp(email: string, password: string, profile: Profile): Promise<void> {
  await wait();
  if (accounts.some(account => account.email === email)) {
    throw new Error('There already is an account with this email');
  }
  checkHandle(profile.handle, email);

  accounts = [...accounts, { ...profile, email, password }];
  setAccount({ ...profile, email });
}

export async function logIn(email: string, password: string): Promise<void> {
  await wait();
  const account = accounts.find(account => account.email === email && account.password === password);
  if (!account) throw new Error('Wrong email or password');

  setAccount({ name: account.name, handle: account.handle, email });
}

export async function logOut(): Promise<void> {
  await wait();
  setAccount(null);
}

/** Without an account, the profile is only known on this device. */
export async function saveProfile(profile: Profile): Promise<void> {
  await wait();
  const email = getAccount()?.email;
  checkHandle(profile.handle, email);

  if (!email) {
    setGuest(profile);
    return;
  }

  accounts = accounts.map(account => (account.email === email ? { ...account, ...profile } : account));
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

/** Returns the works that fit the text, the best one first, or all of them if there is no text. */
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

let posts = dummyPosts;

/** Returns all posts and answers, newest first. */
export async function getPosts(): Promise<Post[]> {
  await wait();
  return posts;
}

/** Returns everything the user did, newest first. The dummy posts have no activities of others. */
export async function getActivities(): Promise<Post[]> {
  return (await getPosts()).filter(post => post.authorName.endsWith(ACTIVITY_SUFFIX));
}

/** Creates a post, or an answer to the post with the id answerTo. It still has to be sent. */
export function createPost(text: string, answerTo?: string): Post {
  return {
    id: createId('post'),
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
  posts = [post, ...posts];
}

/** Likes a post for the user, or takes the like back. */
export async function sendLike(id: string, liked: boolean): Promise<void> {
  await wait();
  posts = changeLike(posts, id, liked);
}

/** Reacts to a post for the user, or takes the reaction with this emoji back. */
export async function sendReaction(id: string, emoji: string, reacted: boolean): Promise<void> {
  await wait();
  posts = changeReaction(posts, id, emoji, reacted);
}

/** Publishes a post about something the user did, e.g. "has started to read Dune by Frank Herbert". */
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
