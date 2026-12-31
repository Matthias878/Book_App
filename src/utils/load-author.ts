// path: src/utils/load-author.ts
import { getWorksByAuthor } from '../backend/api.ts';
import type { Profile, User } from '../constants/account.ts';
import { FIRST_LIBRARIES, getAllBooks, getLibraryState, newLibrary } from '../constants/library.ts';
import { isWrittenBy } from '../constants/work.ts';
import { isSameWork } from './find-work.ts';
import { toWords } from './words.ts';

/** What the profile of an author has in addition to that of a user. */
const WRITTEN = 'Written';

/** Loads the profile of an author. Nobody has to create it, because it consists of what is known about their books. */
export async function loadAuthor({ name, handle }: Profile): Promise<User> {
  const works = await getWorksByAuthor(name);

  // The catalogue doesn't have the books that someone without an account has added.
  for (const { work } of getAllBooks(getLibraryState().libraries)) {
    if (isWrittenBy(work, name) && !works.some(known => isSameWork(known, work))) works.push(work);
  }

  // Not the handle, because a user can have the same one.
  const owner = { id: `author-${toWords(name).join('-')}`, name };
  const books = works.map(work => ({ id: `${owner.id}-${work.id}`, work }));

  return {
    name,
    handle,
    readingNow: false,
    libraries: [newLibrary(WRITTEN, owner, books), ...FIRST_LIBRARIES.map(library => newLibrary(library, owner))],
    readingDays: [],
    recentBooks: books,
  };
}
