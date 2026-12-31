// path: src/utils/sectors.ts
import type { Point } from './honeycomb';

/** The parts of a circle, named after the direction they lie in. */
export type Sector = 'up' | 'right' | 'downRight' | 'down' | 'downLeft' | 'left';

/** The direction of the middle of each sector in degrees, clockwise from the right. */
export const SECTOR_ANGLES: Record<Sector, number> = {
  up: -90,
  right: 0,
  downRight: 45,
  down: 90,
  downLeft: 135,
  left: 180,
};

/** The point in this direction from (0, 0). */
export function getPointAt(angle: number, radius: number): Point {
  const radians = (angle * Math.PI) / 180;
  return { x: radius * Math.cos(radians), y: radius * Math.sin(radians) };
}

/** The sector whose middle is closest to the direction of a movement. */
export function getClosestSector<S extends Sector>(sectors: S[], { x, y }: Point): S {
  const angle = (Math.atan2(y, x) * 180) / Math.PI;

  function distanceTo(sector: S) {
    const difference = Math.abs(angle - SECTOR_ANGLES[sector]);
    return Math.min(difference, 360 - difference);
  }

  return sectors.reduce((closest, sector) => (distanceTo(sector) < distanceTo(closest) ? sector : closest));
}

/** The first and the last direction of a sector in degrees. It reaches halfway to the ones next to it. */
export type Span = { start: number; end: number };

export function getSectorSpan<S extends Sector>(sectors: S[], sector: S): Span {
  const middle = SECTOR_ANGLES[sector];
  const others = sectors.filter(other => other !== sector).map(other => SECTOR_ANGLES[other]);
  const clockwise = Math.min(...others.map(other => (other - middle + 360) % 360));
  const counterclockwise = Math.min(...others.map(other => (middle - other + 360) % 360));

  return { start: middle - counterclockwise / 2, end: middle + clockwise / 2 };
}

/** The outline of a sector between two radii as an SVG path. */
export function getSectorPath({ start, end }: Span, innerRadius: number, outerRadius: number) {
  const outerStart = getPointAt(start, outerRadius);
  const outerEnd = getPointAt(end, outerRadius);
  const innerEnd = getPointAt(end, innerRadius);
  const innerStart = getPointAt(start, innerRadius);

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerRadius} ${outerRadius} 0 0 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerRadius} ${innerRadius} 0 0 0 ${innerStart.x} ${innerStart.y}`,
    'Z',
  ].join(' ');
}
