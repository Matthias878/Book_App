// path: src/utils/friends.ts
// The friends of the user. Only the database knows them, because it also brings their libraries along.
import { sendFriend } from '../backend/api.ts';
import { getAccount } from '../constants/account.ts';
import { syncAccount } from './sync.ts';

/** Adds someone as a friend or removes them. Fails without an account, or if nobody has the handle. */
export async function setFriend(handle: string, friend: boolean) {
  if (!getAccount()) throw new Error('Log in to add friends');

  await sendFriend(handle, friend);
  // Nobody has to wait for the libraries of the friend. If they can't be loaded now, they are later.
  syncAccount().catch(() => {});
}
