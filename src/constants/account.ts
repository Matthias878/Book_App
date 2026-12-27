// path: src/constants/account.ts
import type { Book } from '@/constants/book';
import type { Library } from '@/constants/library';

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

/** Who the user is while nobody is logged in, as told in the greeting. */
let guest: Profile = { name: 'Me', handle: 'me' };

// Only the backend changes it. This resets when the app reloads.
let account: Account | null = null;

const listeners = new Set<() => void>();

export function subscribeAccount(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

/** Is null while nobody is logged in. */
export function getAccount() {
    return account;
}

export function getGuest() {
    return guest;
}

export function getProfile(): Profile {
    return account ?? guest;
}

function notifyAccount() {
    listeners.forEach(listener => listener());
}

export function setAccount(next: Account | null) {
    account = next;
    notifyAccount();
}

export function setGuest(next: Profile) {
    guest = next;
    notifyAccount();
}

/** Turns what was typed into a handle: small letters without accents, numbers and underscores. */
export function toHandle(text: string) {
    return text.normalize('NFD').toLowerCase().replace(/ß/g, 'ss').replace(/[^a-z0-9_]/g, '');
}
