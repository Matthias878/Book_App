// path: src/utils/drag-edge.ts
/** How far a finger has to be pulled to an edge. Otherwise, holding an item close to it would be enough. */
const MIN_PULL = 20;

/** Where a finger is in one direction, and the lowest and highest place where it has been. */
export type Reach = { at: number; min: number; max: number };

export function continueReach(reach: Reach | null, at: number): Reach {
  return { at, min: Math.min(at, reach?.min ?? at), max: Math.max(at, reach?.max ?? at) };
}

/** Whether a finger was pulled before the start (-1), past the end (1) or neither (0). */
export function getPulledEdge({ at, min, max }: Reach, start: number, end: number) {
  if (at < start && max - at > MIN_PULL) return -1;
  if (at > end && at - min > MIN_PULL) return 1;
  return 0;
}
