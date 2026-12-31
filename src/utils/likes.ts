// path: src/utils/likes.ts
/** The most likes for each step but the last one, which has no end. */
const STEP_ENDS = [1, 2, 3, 10, 74, 250];

/** How far a post has come with its likes, from 0 to 6. */
export function getLikeStep(count: number) {
  return STEP_ENDS.filter(end => count > end).length;
}
