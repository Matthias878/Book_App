// path: src/constants/account.ts

/** What everyone can see of a user. */
export type Profile = {
    name: string;
    /** Without the @. No two users have the same one. */
    handle: string;
};

/** The user who is logged in. */
export type Account = Profile & {
    email: string;
};

/** Stands in for the user while nobody is logged in. */
const GUEST: Profile = { name: 'Me', handle: 'me' };

// Only the backend changes it. Like the libraries, this resets when the app reloads.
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

export function getProfile(): Profile {
    return account ?? GUEST;
}

export function setAccount(next: Account | null) {
    account = next;
    listeners.forEach(listener => listener());
}

/** Turns what was typed into a handle: small letters, numbers and underscores. */
export function toHandle(text: string) {
    return text.toLowerCase().replace(/[^a-z0-9_]/g, '');
}
