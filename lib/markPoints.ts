import { MARK_BOX, markPolygons, type Point2 } from "@/content/brand";
import { rng } from "./random";

/** World height of the mark during the loader. */
export const MARK_WORLD_SIZE = 2.6;
/** The mark floats in front of the city; the camera dives through it into the hero. */
export const MARK_Z = 18;

const S = MARK_WORLD_SIZE / MARK_BOX;
export const toWorld = ([x, y]: Point2): [number, number] => [(x - MARK_BOX / 2) * S, -(y - MARK_BOX / 2) * S];

function sampleTriangle(a: Point2, b: Point2, c: Point2, r: () => number): Point2 {
  let u = r();
  let v = r();
  if (u + v > 1) {
    u = 1 - u;
    v = 1 - v;
  }
  return [a[0] + u * (b[0] - a[0]) + v * (c[0] - a[0]), a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1])];
}

const triArea = (a: Point2, b: Point2, c: Point2) =>
  Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;

/** Points that fill the mark as loading progresses. */
export function buildMarkPoints(count: number, seed = 3) {
  const r = rng(seed);
  const mark = new Float32Array(count * 3);
  const rand = new Float32Array(count);
  const size = new Float32Array(count);

  const tris: [Point2, Point2, Point2][] = [];
  for (const poly of markPolygons) {
    for (let i = 1; i < poly.length - 1; i++) tris.push([poly[0], poly[i], poly[i + 1]]);
  }
  const areas = tris.map((t) => triArea(...t));
  const total = areas.reduce((a, b) => a + b, 0);

  for (let i = 0; i < count; i++) {
    let x = r() * total;
    let k = 0;
    for (; k < areas.length - 1; k++) {
      x -= areas[k];
      if (x <= 0) break;
    }
    const [wx, wy] = toWorld(sampleTriangle(...tris[k], r));
    mark[i * 3] = wx;
    mark[i * 3 + 1] = wy;
    mark[i * 3 + 2] = (r() - 0.5) * 0.06;
    rand[i] = r();
    size[i] = 0.5 + r() * 0.9;
  }
  return { mark, rand, size };
}

/**
 * Outline of the mark as line segments, with each vertex's normalized distance along
 * the stroke, so a shader can draw it progressively.
 */
export function buildMarkOutline() {
  const pos: number[] = [];
  const dist: number[] = [];
  const segs: [Point2, Point2][] = [];
  for (const poly of markPolygons) {
    for (let i = 0; i < poly.length; i++) segs.push([poly[i], poly[(i + 1) % poly.length]]);
  }
  const lens = segs.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]));
  const total = lens.reduce((a, b) => a + b, 0);
  let acc = 0;
  segs.forEach(([a, b], i) => {
    const [ax, ay] = toWorld(a);
    const [bx, by] = toWorld(b);
    pos.push(ax, ay, 0, bx, by, 0);
    dist.push(acc / total, (acc + lens[i]) / total);
    acc += lens[i];
  });
  return { pos: new Float32Array(pos), dist: new Float32Array(dist) };
}

/** Construction guides and corner brackets around the mark. */
export function buildMarkGuides() {
  const [x0, yTop] = toWorld([3, 6]);
  const [x1, yBot] = toWorld([45, 42]);
  const pad = 0.32;
  const L = 9;
  const guide: number[] = [];
  // Horizontal guides at the top edge and the vertex; vertical guide through the seam.
  guide.push(-L, yTop, 0, L, yTop, 0, -L, yBot, 0, L, yBot, 0, 0, -5, 0, 0, 5, 0);

  const bracket: number[] = [];
  const bx0 = x0 - pad;
  const bx1 = x1 + pad;
  const by0 = yBot - pad;
  const by1 = yTop + pad;
  const arm = 0.28;
  const corners: [number, number, number, number][] = [
    [bx0, by1, 1, -1],
    [bx1, by1, -1, -1],
    [bx0, by0, 1, 1],
    [bx1, by0, -1, 1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    bracket.push(cx, cy, 0, cx + dx * arm, cy, 0, cx, cy, 0, cx, cy + dy * arm, 0);
  }
  return { guide: new Float32Array(guide), bracket: new Float32Array(bracket) };
}
