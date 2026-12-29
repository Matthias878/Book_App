// path: src/utils/honeycomb.ts
export type Point = { x: number; y: number };

/** The height of a row, compared to the distance of the points in it. */
const ROW = Math.sqrt(3) / 2;

/** The points of a hexagonal pattern around (0, 0), ring by ring from the middle. Each ring is in reading order. */
export function getHoneycomb(rings: number, distance: number): Point[] {
  const cells: { ring: number; row: number; column: number }[] = [];

  for (let row = -rings; row <= rings; row += 1) {
    const end = rings - Math.abs(row) / 2;

    for (let column = -end; column <= end; column += 1) {
      cells.push({ ring: Math.max(Math.abs(row), Math.abs(column) + Math.abs(row) / 2), row, column });
    }
  }

  return cells
    .sort((a, b) => a.ring - b.ring)
    .map(({ row, column }) => ({ x: column * distance, y: row * distance * ROW }));
}

/** The six corners of the outer ring, one after the other. */
export function getHexagon(rings: number, distance: number): Point[] {
  return [0, 1, 2, 3, 4, 5].map(corner => ({
    x: rings * distance * Math.cos(corner * Math.PI / 3),
    y: rings * distance * Math.sin(corner * Math.PI / 3),
  }));
}

/** The index of the point that is closest to (x, y), or -1 if none is within reach. */
export function getClosest(points: Point[], x: number, y: number, reach: number) {
  'worklet';
  const distances = points.map(point => Math.hypot(point.x - x, point.y - y));
  const closest = Math.min(...distances);
  return closest <= reach ? distances.indexOf(closest) : -1;
}
