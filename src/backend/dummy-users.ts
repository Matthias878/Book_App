// path: src/backend/dummy-users.ts
// The other users, who wrote the dummy posts.
import type { User } from '@/constants/account';
import type { Book } from '@/constants/book';

const DAY_MS = 24 * 60 * 60 * 1000;

/** The books of each library are given by its name, the reading days by how many days ago they were. */
function createUser(name: string, handle: string, books: Record<string, Book[]>, daysAgo: number[]): User {
  return {
    name,
    handle,
    libraries: Object.entries(books).map(([library, books]) => ({
      id: library,
      name: library,
      shelves: [{ id: library, name: 'Shelf 1', open: true, books }],
    })),
    readingDays: daysAgo.map(days => new Date(Date.now() - days * DAY_MS)),
    recentBooks: Object.values(books).map(([book]) => book),
  };
}

export const dummyUsers: User[] = [
  createUser('Anna', 'anna_reads', {
    'Science fiction': [
      { id: '1', title: 'Dune', author: 'Frank Herbert', status: 'reading' },
      { id: '2', title: 'The Left Hand of Darkness', author: 'Ursula K. Le Guin', status: 'sharable' },
      { id: '3', title: 'Hyperion', author: 'Dan Simmons', status: 'to-read' },
    ],
    'Classics': [
      { id: '4', title: 'Frankenstein', author: 'Mary Shelley' },
      { id: '5', title: 'Middlemarch', author: 'George Eliot', status: 'to-read' },
    ],
  }, [0, 1, 2, 4, 5, 8, 9, 10, 13, 15, 16, 20, 22, 23, 31, 33, 34, 38]),

  createUser('Ben', 'ben_and_coffee', {
    'At home': [
      { id: '1', title: 'Before the Coffee Gets Cold', author: 'Toshikazu Kawaguchi', status: 'reading' },
      { id: '2', title: 'Norwegian Wood', author: 'Haruki Murakami', status: 'to-read' },
      { id: '3', title: 'The Hobbit', author: 'J. R. R. Tolkien', status: 'sharable' },
    ],
  }, [3, 6, 7, 14, 21, 28, 35]),

  createUser('Clara', 'clara_b', {
    'Crime': [
      { id: '1', title: 'And Then There Were None', author: 'Agatha Christie', status: 'reading' },
      { id: '2', title: 'The Name of the Rose', author: 'Umberto Eco' },
    ],
    'Fantasy': [
      { id: '3', title: 'A Wizard of Earthsea', author: 'Ursula K. Le Guin', status: 'reading' },
      { id: '4', title: 'Piranesi', author: 'Susanna Clarke', status: 'sharable' },
    ],
    'Next up': [
      { id: '5', title: 'Dune', author: 'Frank Herbert', status: 'to-read' },
    ],
  }, [1, 2, 3, 5, 9, 11, 12, 17, 18, 24, 26, 30, 32, 40]),
];
