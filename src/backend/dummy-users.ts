// path: src/backend/dummy-users.ts
// The other users, who wrote the dummy posts.
import type { User } from '@/constants/account';
import type { BookStatus } from '@/constants/book';
import { createWork } from '../constants/work.ts';

type DummyBook = { title: string; author: string; status?: BookStatus };

const DAY_MS = 24 * 60 * 60 * 1000;

/** The books of each library are given by its name, the reading days by how many days ago they were. */
function createUser(
  name: string,
  handle: string,
  books: Record<string, DummyBook[]>,
  daysAgo: number[],
  readingNow = false,
): User {
  const libraries = Object.entries(books).map(([library, books]) => {
    const id = `${handle}-${library}`;

    return {
      id,
      name: library,
      ownerId: handle,
      ownerName: name,
      editorIds: [],
      shelves: [{
        id,
        name: 'Shelf 1',
        open: true,
        books: books.map(({ title, author, status }, index) => ({
          id: `${id}-${index}`,
          work: createWork(title, author),
          status,
        })),
      }],
    };
  });

  return {
    name,
    handle,
    readingNow,
    libraries,
    readingDays: daysAgo.map(days => new Date(Date.now() - days * DAY_MS)),
    recentBooks: libraries.map(library => library.shelves[0].books[0]),
  };
}

export const dummyUsers: User[] = [
  createUser('Anna', 'anna_reads', {
    'Personal': [
      { title: 'Dune', author: 'Frank Herbert', status: 'reading' },
      { title: 'The Left Hand of Darkness', author: 'Ursula K. Le Guin', status: 'sharable' },
      { title: 'Frankenstein', author: 'Mary Shelley' },
    ],
    'Wishes': [
      { title: 'Hyperion', author: 'Dan Simmons', status: 'to-read' },
      { title: 'Middlemarch', author: 'George Eliot', status: 'to-read' },
    ],
    'Borrowed': [
      { title: 'Station Eleven', author: 'Emily St. John Mandel', status: 'reading' },
      { title: 'Kindred', author: 'Octavia E. Butler', status: 'to-read' },
    ],
    'Sold': [
      { title: 'The Martian', author: 'Andy Weir' },
      { title: 'Ready Player One', author: 'Ernest Cline' },
    ],
  }, [0, 1, 2, 4, 5, 8, 9, 10, 13, 15, 16, 20, 22, 23, 31, 33, 34, 38], true),

  createUser('Ben', 'ben_and_coffee', {
    'Personal': [
      { title: 'Before the Coffee Gets Cold', author: 'Toshikazu Kawaguchi', status: 'reading' },
      { title: 'The Hobbit', author: 'J. R. R. Tolkien', status: 'sharable' },
    ],
    'Wishes': [
      { title: 'Norwegian Wood', author: 'Haruki Murakami', status: 'to-read' },
      { title: 'The World Atlas of Coffee', author: 'James Hoffmann', status: 'to-read' },
    ],
    'Borrowed': [
      { title: 'Convenience Store Woman', author: 'Sayaka Murata', status: 'reading' },
    ],
    'Sold': [
      { title: 'The Alchemist', author: 'Paulo Coelho' },
      { title: 'Life of Pi', author: 'Yann Martel' },
    ],
  }, [3, 6, 7, 14, 21, 28, 35]),

  createUser('Clara', 'clara_b', {
    'Personal': [
      { title: 'And Then There Were None', author: 'Agatha Christie', status: 'reading' },
      { title: 'A Wizard of Earthsea', author: 'Ursula K. Le Guin', status: 'reading' },
      { title: 'Piranesi', author: 'Susanna Clarke', status: 'sharable' },
    ],
    'Wishes': [
      { title: 'Dune', author: 'Frank Herbert', status: 'to-read' },
      { title: 'The Thursday Murder Club', author: 'Richard Osman', status: 'to-read' },
    ],
    'Borrowed': [
      { title: 'The Name of the Rose', author: 'Umberto Eco', status: 'to-read' },
    ],
    'Sold': [
      { title: 'Gone Girl', author: 'Gillian Flynn' },
      { title: 'The Da Vinci Code', author: 'Dan Brown' },
    ],
  }, [1, 2, 3, 5, 9, 11, 12, 17, 18, 24, 26, 30, 32, 40]),
];
