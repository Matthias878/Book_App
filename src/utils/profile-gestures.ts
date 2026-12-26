// path: src/utils/profile-gestures.ts

// How far two fingers have to pull down, in points.
const PULL_DOWN = 80;

// A thumb starts in this share of the width, at the side of the screen.
const SIDE_SHARE = 1 / 4;
// How far it then has to go down and away from the side, in points.
const SWEEP_DOWN = 120;
const SWEEP_INWARDS = 80;
// How much its way has to bend: 0 is a straight line, 0.05 an arc of about 35 degrees, 0.14 a quarter circle.
const SWEEP_BEND = 0.05;

/** The way of a finger, or of any other part of the hand, since it touched the screen. */
export type Trail = {
  startX: number;
  startY: number;
  /** Distance from the start. */
  dx: number;
  dy: number;
  /** Between the way and the straight line back to its start. Positive where the way bends clockwise. */
  area: number;
};

export function startTrail(x: number, y: number): Trail {
  'worklet';
  return { startX: x, startY: y, dx: 0, dy: 0, area: 0 };
}

export function continueTrail(trail: Trail, x: number, y: number): Trail {
  'worklet';
  const dx = x - trail.startX;
  const dy = y - trail.startY;

  return { ...trail, dx, dy, area: trail.area + (trail.dx * dy - trail.dy * dx) / 2 };
}

function isPulledDown({ dx, dy }: Trail) {
  'worklet';
  return dy >= PULL_DOWN && dy > Math.abs(dx);
}

/** Whether a thumb moved like the hand of a clock: away from the side at first, then more and more down. */
function isThumbSweep({ startX, dx, dy, area }: Trail, width: number) {
  'worklet';
  const fromLeft = startX <= width * SIDE_SHARE;
  const fromRight = startX >= width * (1 - SIDE_SHARE);
  if (!fromLeft && !fromRight) return false;

  // The right thumb does the same as the left one, only mirrored.
  const mirror = fromLeft ? 1 : -1;
  const bend = (area * mirror) / (dx * dx + dy * dy);

  return dy >= SWEEP_DOWN && dx * mirror >= SWEEP_INWARDS && bend >= SWEEP_BEND;
}

/** Whether two fingers were pulled down or a thumb swept down from the side. Everything else on the screen is ignored. */
export function opensProfile(trails: Trail[], width: number) {
  'worklet';
  return trails.filter(isPulledDown).length >= 2 || trails.some(trail => isThumbSweep(trail, width));
}
