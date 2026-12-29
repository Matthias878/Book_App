// path: src/constants/account.ts
import type { Book } from '@/constants/book';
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
  libraries: Library[];
  readingDays: Date[];
  /** Newest first. */
  recentBooks: Book[];
};

/** The id of the user of this device, logged in or not, until the backend gives everyone their own. */
export const OWN_ID = 'me';

/** The user who is logged in. */
export type Account = Profile & {
  email: string;
};

const store = createStore<{
  /** Who the user is while nobody is logged in, as told in the greeting. */
  guest: Profile;
  /** Only the backend changes it. This resets when the app reloads. */
  account: Account | null;
}>({
  guest: { name: 'Me', handle: 'me' },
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
