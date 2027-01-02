// path: src/backend/api.ts
// The only file that talks to the backend. Books that it doesn't have are looked up in sources/.
// Everything is in Supabase, except for the posts, which are still dummies.
import type { Book } from '@/constants/book';
import type { JournalEntry } from '@/constants/journal';
import type { Editor, Library, LibraryRights } from '@/constants/library';
import type { Mentions, Post } from '@/constants/post';
import type { CatalogueEntry, Work } from '@/constants/work';
import type { EditionRow, LibraryChanges, WorkRow } from '@/utils/library-rows';
import {
  getAccount,
  getProfile,
  OWN_ID,
  setAccount,
  setGuest,
  toHandle,
  type Profile,
  type User,
} from '../constants/account.ts';
import { createId } from '../utils/create-id.ts';
import { findUnknownHandles, keepLinked, mergeMentions } from '../utils/mentions.ts';
import { fromDayKey, toDayKey } from '../utils/month.ts';
import { changeMark, type PostMark } from '../utils/post-marks.ts';
import { changeReaction } from '../utils/reactions.ts';
import { dummyPosts } from './dummy-posts.ts';
import { supabase } from './supabase.ts';

/** Ends the name on everything that is published automatically. */
const ACTIVITY_SUFFIX = '-activity';

/** The code of Postgres for a value that has to be unique but already exists. */
const ALREADY_EXISTS = '23505';

/** Pretends that the internet takes a moment to answer. */
function wait() {
  return new Promise<void>(resolve => setTimeout(resolve, 500));
}

/** Fails if the backend answered with an error. */
function check(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

// --------------------------------------------------
// Account
// --------------------------------------------------

/** Fails if someone else has the handle. */
async function checkHandle(handle: string) {
  const { data, error } = await supabase.rpc('is_handle_free', { wanted: handle });
  check(error);
  if (!data) throw new Error(`@${handle} is already taken`);
}

/** Loads the profile of the user who just logged in. */
async function loadAccount(id: string, email: string) {
  const { data, error } = await supabase.from('profiles').select('name, handle').eq('id', id).single();
  if (error) throw new Error(error.message);

  setAccount({ id, name: data.name, handle: data.handle, email });
}

/** Logs the user in again after the app was closed. Has to be called once when the app starts. */
export async function restoreSession(): Promise<void> {
  const { data, error } = await supabase.auth.getSession();
  check(error);
  if (data.session) {
    await loadAccount(data.session.user.id, data.session.user.email ?? '');
  } else if (getAccount()) {
    setAccount(null);
  }
}

/** Creates an account and logs in. */
export async function signUp(email: string, password: string, profile: Profile): Promise<void> {
  await checkHandle(profile.handle);

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    // The database creates the profile from this.
    options: { data: { name: profile.name, handle: profile.handle } },
  });
  if (error?.code === 'user_already_exists') {
    throw new Error('There already is an account with this email');
  }
  check(error);
  // Only happens if "Confirm email" is turned on in Supabase.
  if (!data.session) throw new Error('Open the link in the email we sent you, then log in');

  setAccount({ ...profile, id: data.session.user.id, email });
}

export async function logIn(email: string, password: string): Promise<void> {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error?.code === 'invalid_credentials') throw new Error('Wrong email or password');
  if (error) throw new Error(error.message);

  await loadAccount(data.user.id, email);
}

/** Logs out on this device only. */
export async function logOut(): Promise<void> {
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  check(error);
  setAccount(null);
}

/** Without an account, the profile is only known on this device. */
export async function saveProfile(profile: Profile): Promise<void> {
  await checkHandle(profile.handle);

  const account = getAccount();
  if (!account) {
    setGuest(profile);
    return;
  }

  const { error } = await supabase
    .from('profiles')
    .update({ name: profile.name, handle: profile.handle })
    .eq('id', account.id);
  if (error?.code === ALREADY_EXISTS) throw new Error(`@${profile.handle} is already taken`);
  check(error);

  setAccount({ ...account, ...profile });
}

// --------------------------------------------------
// Libraries, journal and reading days
// --------------------------------------------------

/** A row needs the one it lies in, so the tables are saved in this order. The catalogue comes before them. */
const SAVED_TABLES = ['libraries', 'added_libraries', 'shelves', 'shelf_books', 'journal_entries'] as const;

const toOwnId = (id: string) => (id === getAccount()?.id ? OWN_ID : id);

function toRights({ editors, requests }: LibraryRights): LibraryRights {
  const toEditor = ({ id, handle }: Editor) => ({ id: toOwnId(id), handle });
  return { editors: editors.map(toEditor), requests: requests.map(toEditor) };
}

/** Adds what only the app knows to a library of the database. */
function toLibrary(library: Library): Library {
  const ownerId = toOwnId(library.ownerId);
  const own = ownerId === OWN_ID;

  return {
    ...library,
    ...toRights(library),
    ownerId,
    ownerName: own ? undefined : library.ownerName,
    ownerHandle: own ? undefined : library.ownerHandle,
    shelves: library.shelves.map(shelf => ({ ...shelf, open: true })),
  };
}

/** Returns the libraries of the user and those they added, in the order they are shown. */
export async function loadLibraries(): Promise<Library[]> {
  const { data, error } = await supabase.rpc('get_libraries');
  check(error);
  return (data as Library[]).map(toLibrary);
}

/** Returns everything the user wrote into their journal. */
export async function loadJournal(): Promise<JournalEntry[]> {
  const { data, error } = await supabase.rpc('get_journal');
  check(error);
  return data;
}

/** If it fails, a part may be saved already. Saving the same changes again is fine. */
export async function saveLibraryChanges({ changed, removed }: LibraryChanges): Promise<void> {
  await addToCatalogue(changed);
  // A book may leave a shelf that is about to be removed.
  for (const table of SAVED_TABLES) {
    const rows: object[] = changed[table];
    if (rows.length) check((await supabase.from(table).upsert(rows)).error);
  }
  for (const table of SAVED_TABLES) {
    if (removed[table].length) check((await supabase.from(table).delete().in('id', removed[table])).error);
  }
}

/** Saves the days of this device and returns those of the account. Supabase returns at most 1000, the newest ones. */
export async function syncReadingDays(days: Date[]): Promise<Date[]> {
  if (days.length) {
    const rows = days.map(day => ({ day: toDayKey(day) }));
    check((await supabase.from('reading_days').upsert(rows, { onConflict: 'user_id,day', ignoreDuplicates: true })).error);
  }

  const { data, error } = await supabase.from('reading_days').select('day').order('day', { ascending: false });
  if (error) throw new Error(error.message);

  return data.map(({ day }) => fromDayKey(day));
}

// --------------------------------------------------
// Who can edit a library
// --------------------------------------------------

/** Calls one of the functions that return the new rights. */
async function changeRights(change: string, library: string, args?: object): Promise<LibraryRights> {
  const { data, error } = await supabase.rpc(change, { library, ...args });
  check(error);
  return toRights(data);
}

/** Asking again changes nothing. */
export function sendEditingRequest(libraryId: string) {
  return changeRights('request_editing', libraryId);
}

/** Fails if nobody has the handle. If they asked to edit the library, this also answers their request. */
export function sendEditor(libraryId: string, handle: string) {
  return changeRights('add_editor', libraryId, { wanted: handle });
}

export function sendDecline(libraryId: string, userId: string) {
  return changeRights('decline_request', libraryId, { asker: userId });
}

// --------------------------------------------------
// Other users
// --------------------------------------------------

/** Turns a profile of the database into what the app keeps. */
function toUser(data: Omit<User, 'readingDays'> & { readingDays: string[] }): User {
  return { ...data, libraries: data.libraries.map(toLibrary), readingDays: data.readingDays.map(fromDayKey) };
}

/** Of a real user, others only see the libraries they marked as personal and wishlist, and only with an account. */
export async function getUser(handle: string): Promise<User> {
  const { data, error } = await supabase.rpc('get_user', { wanted: handle });
  check(error);
  if (!data) throw new Error(`There is no @${handle}`);
  return toUser(data);
}

/** Returns the profile of an author by their name on a work. The database creates it together with their first work. */
export async function getAuthor(name: string): Promise<User> {
  const { data, error } = await supabase.rpc('get_author', { wanted: name });
  check(error);
  if (!data) throw new Error(`${name} has no profile yet`);
  return toUser(data);
}

/** Returns the first people whose handles start with the text, in alphabetical order. */
export async function searchPeople(text: string, limit: number): Promise<Profile[]> {
  const start = toHandle(text);
  if (!start) return [];

  const { data, error } = await supabase
    .from('profiles')
    .select('name, handle')
    // Alone, an underscore would stand for any letter.
    .like('handle', `${start.replaceAll('_', '\\_')}%`)
    .order('handle')
    .limit(limit);
  if (error) throw new Error(error.message);
  return data;
}

/** Returns everyone who has one of the handles. */
async function findPeople(handles: string[]): Promise<Profile[]> {
  if (!handles.length) return [];

  const { data, error } = await supabase.from('profiles').select('name, handle').in('handle', handles);
  if (error) throw new Error(error.message);
  return data;
}

/** Adds someone as a friend or removes them. The libraries they marked join those of the user, or leave them. */
export async function sendFriend(handle: string, friend: boolean): Promise<void> {
  const { error } = await supabase.rpc(friend ? 'add_friend' : 'remove_friend', { wanted: handle });
  check(error);
}

// --------------------------------------------------
// Works and their editions
// --------------------------------------------------

/** Everyone shares the catalogue, so what is already in it stays as it is. Only works with an account. */
export async function addToCatalogue(rows: { works: WorkRow[]; editions: EditionRow[] }): Promise<void> {
  // An edition needs its work.
  for (const table of ['works', 'editions'] as const) {
    if (rows[table].length) {
      check((await supabase.from(table).upsert(rows[table] as object[], { ignoreDuplicates: true })).error);
    }
  }
}

/** Returns the works whose titles and author fit the text, the best one first, or any if there is no text. At most 50. */
export async function searchWorks(text: string): Promise<Work[]> {
  const { data, error } = await supabase.rpc('search_works', { search: text });
  check(error);
  return data;
}

/** Returns the edition with this ISBN and its work, or null if the catalogue doesn't have it. */
export async function findBookByIsbn(isbn: string): Promise<Required<Pick<Book, 'work' | 'edition'>> | null> {
  const { data, error } = await supabase.rpc('find_book_by_isbn', { isbn });
  check(error);
  return data;
}

/** Returns the works that have all words of one of the texts, or an edition with one of the ISBN-13s. */
export async function findWorks(texts: string[], isbns: string[]): Promise<CatalogueEntry[]> {
  const { data, error } = await supabase.rpc('find_works', { texts, isbns });
  check(error);
  return data;
}

// --------------------------------------------------
// Posts
// --------------------------------------------------

let posts = dummyPosts;

/** Returns all posts and answers the user has not hidden, newest first. */
export async function getPosts(): Promise<Post[]> {
  await wait();
  return posts.filter(post => !post.hidden);
}

/** Returns everything the user did, newest first. The dummy posts have no activities of others. */
export async function getActivities(): Promise<Post[]> {
  await wait();
  return posts.filter(post => post.authorName.endsWith(ACTIVITY_SUFFIX));
}

/** Creates a post, or an answer to the post with the id answerTo. It still has to be sent. */
export function createPost(text: string, answerTo?: string, mentions?: Mentions): Post {
  return {
    id: createId('post'),
    authorName: getProfile().name,
    text,
    createdAt: new Date().toISOString(),
    answerTo,
    mentions: keepLinked({ text, mentions }),
    likeCount: 0,
    liked: false,
    hiddenCount: 0,
    hidden: false,
    reactions: {},
    ownReactions: [],
  };
}

/** Returns the post as others see it. Only now, it mentions those whose handles were typed without a suggestion. */
export async function sendPost(post: Post): Promise<Post> {
  await wait();
  const people = await findPeople(findUnknownHandles(post));
  const sent = { ...post, mentions: mergeMentions(post.mentions, { people }) };
  posts = [sent, ...posts];
  return sent;
}

/** Likes or hides a post for the user, or takes it back. */
export async function sendMark(id: string, mark: PostMark, marked: boolean): Promise<void> {
  await wait();
  posts = changeMark(posts, id, mark, marked);
}

/** Reacts to a post for the user, or takes the reaction with this emoji back. */
export async function sendReaction(id: string, emoji: string, reacted: boolean): Promise<void> {
  await wait();
  posts = changeReaction(posts, id, emoji, reacted);
}

/** Publishes a post about something the user did, e.g. "has started to read @Dune by Frank Herbert". */
export function publishActivity(action: string, mentions?: Mentions, bookId?: string) {
  const { name } = getProfile();
  const activity = {
    ...createPost(`${name} ${action}`, undefined, mentions),
    authorName: name + ACTIVITY_SUFFIX,
    bookId,
  };

  // Nobody waits for an activity, so one that can't be sent is dropped.
  sendPost(activity).catch(() => {});
}
