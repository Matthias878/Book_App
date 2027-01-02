// path: src/utils/drag-edge.ts
/** How close the finger has to be to a side of the screen. */
const EDGE_WIDTH = 36;
/** How far it has to be pulled there. Otherwise, holding an item close to the side would be enough. */
const MIN_PULL = 20;

/** Where a finger is, and how far it has been to the left and right. */
export type Reach = { x: number; min: number; max: number };

export function continueReach(reach: Reach | null, x: number): Reach {
  return { x, min: Math.min(x, reach?.min ?? x), max: Math.max(x, reach?.max ?? x) };
}

/** The side of the screen that a finger was pulled to: left (-1), right (1) or none (0). */
export function getPulledEdge({ x, min, max }: Reach, width: number) {
  if (x < EDGE_WIDTH && max - x > MIN_PULL) return -1;
  if (x > width - EDGE_WIDTH && x - min > MIN_PULL) return 1;
  return 0;
}
