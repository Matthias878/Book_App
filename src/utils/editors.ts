// path: src/utils/editors.ts
// Who can edit a library. Unlike what is in it, this is not decided on the device first, as it is up to several people.
import { sendDecline, sendEditingRequest, sendEditor } from '../backend/api.ts';
import { getAccount, OWN_ID } from '../constants/account.ts';
import { findLibrary, setLibraryRights } from '../constants/library.ts';
import { syncAccount } from './sync.ts';

/** Asks to edit a library of someone else. Never fails, but returns what to tell the user about it. */
export async function requestEditing(libraryId: string): Promise<string> {
  if (!getAccount()) return 'Log in to ask for editing permission';
  if (findLibrary(libraryId)?.requests.some(({ id }) => id === OWN_ID)) {
    return 'A request for editing permission has already been sent';
  }

  try {
    setLibraryRights(libraryId, await sendEditingRequest(libraryId));
    return 'A request for editing permission has been sent';
  } catch {
    return 'The request for editing permission could not be sent';
  }
}

/** Lets someone edit a library, no matter if they asked for it. Fails if nobody has the handle. */
export async function addEditor(libraryId: string, handle: string) {
  if (!getAccount()) throw new Error('Log in to share your libraries');

  // A new library may not be in the account yet.
  await syncAccount();
  setLibraryRights(libraryId, await sendEditor(libraryId, handle));
}

export async function declineRequest(libraryId: string, userId: string) {
  setLibraryRights(libraryId, await sendDecline(libraryId, userId));
}
