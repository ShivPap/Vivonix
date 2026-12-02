/**
 * The Vixonix mark: a V made of two precise arms, split by a seam.
 * The seam is the join where separate systems meet, the same idea the hero monolith tells.
 *
 * Coordinates are in a 48 x 48 box, y pointing down. The SVG logo and the preloader's
 * point cloud both read these polygons, so the mark is defined once.
 */
export type Point2 = readonly [number, number];

export const MARK_BOX = 48;

export const markPolygons: readonly (readonly Point2[])[] = [
  // Left arm
  [
    [3, 6],
    [13, 6],
    [23, 32],
    [23, 42],
  ],
  // Right arm
  [
    [45, 6],
    [35, 6],
    [25, 32],
    [25, 42],
  ],
];

export const markPath = markPolygons
  .map((poly) => "M" + poly.map(([x, y]) => `${x} ${y}`).join(" L") + " Z")
  .join(" ");
