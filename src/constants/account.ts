// path: src/constants/account.ts
import type { Library } from '@/constants/library';
import { createStore } from '../utils/store.ts';

/** What everyone can see of a user. */
export type Profile = {
  name: string;
  /** Without the @. No two users have the same one. */
  handle: string;
};

/** Everything a profile shows. */
export type User = Profile & {
  /** Whether the user of this device added them as a friend. */
  friend: boolean;
  /** Whether they are in the reading mode. */
  readingNow: boolean;
  libraries: Library[];
  readingDays: Date[];
  /** The books of the newest activities, the newest one first. Some may be there twice or no longer exist. */
  recentBookIds: string[];
};

/** Stands for the user of this device, logged in or not. The id of their account is only used by the backend. */
export const OWN_ID = 'me';

/** The user who is logged in. */
export type Account = Profile & {
  id: string;
  email: string;
};

/** Before the greeting. */
export const DEFAULT_GUEST: Profile = { name: 'Me', handle: 'me' };

const store = createStore<{
  /** Who the user is while nobody is logged in, as told in the greeting. */
  guest: Profile;
  /** Only the backend changes it. */
  account: Account | null;
}>({
  guest: DEFAULT_GUEST,
  account: null,
});

export const subscribeAccount = store.subscribe;

/** Is null while nobody is logged in. */
export function getAccount() {
  return store.get().account;
}

export function getGuest() {
  return store.get().guest;
}

export function getProfile(): Profile {
  return getAccount() ?? getGuest();
}

export function setAccount(account: Account | null) {
  store.set({ ...store.get(), account });
}

export function setGuest(guest: Profile) {
  store.set({ ...store.get(), guest });
}

/** Turns what was typed into a handle: small letters without accents, numbers and underscores. */
export function toHandle(text: string) {
  return text.normalize('NFD').toLowerCase().replace(/ß/g, 'ss').replace(/[^a-z0-9_]/g, '');
}

/** The handles in a text, each after an @. An email address has none. */
export function findHandles(text: string) {
  return [...text.matchAll(/(?<!\w)@(\w+)/g)].map(([, handle]) => handle.toLowerCase());
}
