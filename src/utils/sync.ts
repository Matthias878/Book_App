// path: src/utils/sync.ts
// Keeps the libraries, the journal and the reading days of this device and those of the account the same.
// Everything works on the device first, also without internet, and is sent as soon as possible.
import type { Library } from '@/constants/library';
import {
  loadJournal,
  loadLibraries,
  logOut,
  restoreSession,
  saveLibraryChanges,
  syncReadingDays,
} from '../backend/api.ts';
import { DEFAULT_GUEST, getAccount, OWN_ID, setGuest } from '../constants/account.ts';
import { getJournal, setJournal, subscribeJournal, withEntries } from '../constants/journal.ts';
import {
  countBooks,
  createFirstLibraries,
  getKeptLibraries,
  getLibraryState,
  removeLibrary,
  replaceLibraries,
  subscribeLibraries,
} from '../constants/library.ts';
import { addReadingDays, getReadingDays, setReadingDays, subscribeReadingDays } from '../constants/reading-days.ts';
import { getChanges, getRepair, hasChanges, toRows, type LibraryRows } from './library-rows.ts';
import { createStore } from './store.ts';

/** How long to wait for more changes before they are sent. */
const SEND_DELAY_MS = 1500;

export type Synced = { accountId: string; rows: LibraryRows };

/** What the account and this device agreed on last. Is null as long as what is on this device belongs to no account. */
const store = createStore<Synced | null>(null);

export const getSynced = store.get;
export const setSynced = store.set;
export const subscribeSynced = store.subscribe;

// --------------------------------------------------
// One after another
// --------------------------------------------------

let last: Promise<unknown> = Promise.resolve();

/** Waits for the tasks before, no matter if they failed. */
function enqueue(task: () => Promise<void>): Promise<void> {
  const run = last.then(task);
  last = run.catch(() => {});
  return run;
}

// --------------------------------------------------
// Libraries and journal
// --------------------------------------------------

/** Everything on this device that belongs into the account. */
function getLocalRows() {
  return toRows(getKeptLibraries(), getJournal());
}

async function loadRemote() {
  const [libraries, journal] = await Promise.all([loadLibraries(), loadJournal()]);
  return { libraries, journal };
}

/** Sends what changed on this device. */
async function push({ accountId, rows }: Synced) {
  let local = getLocalRows();
  const changes = getChanges(rows, local);
  if (!hasChanges(changes)) return;

  try {
    await saveLibraryChanges(changes);
  } catch {
    // Without internet, this fails, too, and the changes stay for the next time.
    const { libraries, journal } = await loadRemote();
    const remote = toRows(libraries, journal);

    // The owner of an added library may have deleted it. Then nothing in it can be saved anymore.
    const lost = rows.added_libraries.filter(({ id }) => !remote.added_libraries.some(row => row.id === id));
    lost.forEach(({ id }) => removeLibrary(id));
    local = getLocalRows();

    // Another device may have removed the shelf of a changed book, so it has to come back first.
    await saveLibraryChanges(getRepair(getChanges(rows, local), local, remote));
  }
  setSynced({ accountId, rows: local });
}

/** Shows the libraries of the account, and behind them the visited one. */
function show(kept: Library[]) {
  const { libraries, visitedId } = getLibraryState();
  const shelves = new Map(libraries.flatMap(library => library.shelves).map(shelf => [shelf.id, shelf]));
  const merged = kept.map(library => ({
    ...library,
    // Which shelves are open is up to each device.
    shelves: library.shelves.map(shelf => ({ ...shelf, open: shelves.get(shelf.id)?.open ?? true })),
  }));

  // Another device may have added it in the meantime.
  const added = kept.some(({ id }) => id === visitedId);
  replaceLibraries(merged, added ? undefined : libraries.find(({ id }) => id === visitedId));
}

/** The first time with an account on this device: what is already here joins what is in the account. */
async function join(accountId: string) {
  const { libraries: remote, journal } = await loadRemote();

  // Those of another account stay with it. Empty ones only come from the greeting, so an account that has some needs no more.
  const added = getSynced() ? [] : getKeptLibraries().filter(library => (
    !remote.some(({ id }) => id === library.id) && (!remote.length || countBooks(library) > 0)
  )).map(library => (
    // There is only one library for each purpose, and the account already has it.
    remote.some(({ purpose }) => purpose === library.purpose) ? { ...library, purpose: undefined } : library
  ));
  if (getSynced()) setReadingDays([]);

  setJournal(getSynced() ? journal : withEntries(getJournal(), journal));
  setSynced({ accountId, rows: toRows(remote, journal) });
  show([...remote, ...added]);
  if (!getKeptLibraries().some(library => library.ownerId === OWN_ID)) createFirstLibraries();
}

/** Takes over what other devices changed. */
async function pull() {
  const { libraries, journal } = await loadRemote();
  const synced = getSynced();
  // What was changed in the meantime has to be sent first, which happens on its own.
  if (!synced || hasChanges(getChanges(synced.rows, getLocalRows()))) return;

  show(libraries);
  setJournal(journal);
  setSynced({ ...synced, rows: getLocalRows() });
}

// --------------------------------------------------
// Account
// --------------------------------------------------

async function send() {
  const account = getAccount();
  if (!account) return;

  let synced = getSynced();
  if (synced?.accountId !== account.id) {
    await join(account.id);
    synced = getSynced();
  }
  if (synced) await push(synced);
}

/** The days of all devices are added up, none is ever removed. */
async function sendReadingDays() {
  if (getAccount()) addReadingDays(await syncReadingDays(getReadingDays()));
}

/** Sends the changes of this device, then loads those of the others. Does nothing without an account. */
export function syncAccount() {
  return enqueue(async () => {
    await send();
    await sendReadingDays();
    if (getAccount()) await pull();
  });
}

/** Logs out. Everything stays in the account and leaves this device. Fails if they can't be saved before. */
export function leaveAccount() {
  return enqueue(async () => {
    await send();
    await sendReadingDays();
    await logOut();

    setSynced(null);
    setGuest(DEFAULT_GUEST);
    setReadingDays([]);
    setJournal([]);
    replaceLibraries([]);
  });
}

/** Logs in again after the app was closed, and sends every change from now on. Returns a function that ends it. */
export function startSync() {
  let timer: ReturnType<typeof setTimeout>;

  // What can't be sent now stays on this device until the next time.
  function sendSoon() {
    clearTimeout(timer);
    timer = setTimeout(() => enqueue(send).catch(() => {}), SEND_DELAY_MS);
  }

  // Without internet, the account of the last time is still known.
  restoreSession().then(syncAccount).catch(() => {});

  const subscriptions = [
    subscribeLibraries(sendSoon),
    subscribeJournal(sendSoon),
    subscribeReadingDays(() => enqueue(sendReadingDays).catch(() => {})),
  ];

  return () => {
    clearTimeout(timer);
    subscriptions.forEach(end => end());
  };
}
