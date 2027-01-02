// path: src/utils/example-library.ts
import type { Library } from '@/constants/library';
import { createWork } from '../constants/work.ts';

/** A library of someone else with one book, for the tests. */
export function createExampleLibrary(ownerName: string, name: string): Library {
  const id = `${ownerName}-${name}`;
  const books = [{ id: `${id}-book`, work: createWork('Dune', 'Frank Herbert') }];

  return { id, name, ownerId: `${ownerName}-id`, ownerName, ownerHandle: ownerName.toLowerCase(), editors: [], requests: [], shelves: [{ id, name: 'Shelf 1', open: true, books }] };
}
