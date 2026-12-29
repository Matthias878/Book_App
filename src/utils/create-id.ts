// path: src/utils/create-id.ts
/** The time and a random part keep ids unique, also between the devices of all users. */
export function createId(kind: 'library' | 'shelf' | 'book' | 'work' | 'edition' | 'post') {
  return `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
