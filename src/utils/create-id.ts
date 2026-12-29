// path: src/utils/create-id.ts
let count = 0;

/** The time keeps ids unique after a restart, the count when several are created at once. */
export function createId(kind: 'library' | 'shelf' | 'book' | 'post') {
  return `${kind}-${Date.now()}-${count++}`;
}
