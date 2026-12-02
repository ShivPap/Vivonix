import { city, landmarks } from "./city";
import { rng } from "./random";

/**
 * Point-cloud diagrams that rise out of the zone landmarks (client request) and shapeshift
 * from one zone to the next. Each shape is what the zone does (CLAUDE.md 6.3 interiors):
 *   IdeaForge   sparks clustering into bright seeds
 *   AI Studio   stacked layers of nodes and links (a neural network)
 *   AI Foundry  a faceted crystalline core
 *   NeuralOrg   a branching network, like nerves
 *   Platform    the four zones joined into one pipeline over the city map
 * Zone shapes are about 1.2 units across, centred on the origin; the platform shape is in
 * city coordinates. Generated from fixed seeds, so they are identical on every visit.
 */
export const DIAGRAM_POINTS = 2600;

export type V = [number, number, number];

export function gauss(r: () => number) {
  return Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());
}

function inSphere(r: () => number, radius: number): V {
  for (;;) {
    const p: V = [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1];
    if (p[0] ** 2 + p[1] ** 2 + p[2] ** 2 <= 1) return [p[0] * radius, p[1] * radius, p[2] * radius];
  }
}

const lerp3 = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Fill `n` points along segments, proportional to their length. */
export function alongSegments(r: () => number, segs: [V, V][], n: number, jitter = 0.006) {
  const lens = segs.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  const total = lens.reduce((s, l) => s + l, 0);
  const out: V[] = [];
  for (let i = 0; i < n; i++) {
    let x = r() * total;
    let k = 0;
    while (k < segs.length - 1 && x > lens[k]) x -= lens[k++];
    const p = lerp3(segs[k][0], segs[k][1], Math.min(1, x / (lens[k] || 1)));
    out.push([p[0] + gauss(r) * jitter, p[1] + gauss(r) * jitter, p[2] + gauss(r) * jitter]);
  }
  return out;
}

export function ideaForge(n: number): V[] {
  const r = rng(101);
  const seeds = Array.from({ length: 7 }, () => inSphere(r, 0.48));
  const out: V[] = [];
  for (let i = 0; i < n; i++) {
    if (i < n * 0.58) {
      const s = seeds[i % seeds.length];
      const sig = 0.035 + (i % 3) * 0.012;
      out.push([s[0] + gauss(r) * sig, s[1] + gauss(r) * sig, s[2] + gauss(r) * sig]);
    } else out.push(inSphere(r, 0.68));
  }
  return out;
}

export function aiStudio(n: number): V[] {
  const r = rng(202);
  const counts = [5, 7, 7, 3];
  const layers = counts.map((c, li) =>
    Array.from({ length: c }, (_, k): V => [
      -0.6 + li * 0.4,
      (c === 1 ? 0 : k / (c - 1) - 0.5) * (0.5 + c * 0.06),
      (r() - 0.5) * 0.18,
    ]),
  );
  const links: [V, V][] = [];
  for (let li = 0; li < layers.length - 1; li++)
    for (const a of layers[li]) for (const b of layers[li + 1]) links.push([a, b]);
  const nodes = layers.flat();
  const out: V[] = [];
  const nNodes = Math.floor(n * 0.36);
  for (let i = 0; i < nNodes; i++) {
    const c = nodes[i % nodes.length];
    out.push([c[0] + gauss(r) * 0.022, c[1] + gauss(r) * 0.022, c[2] + gauss(r) * 0.022]);
  }
  return out.concat(alongSegments(r, links, n - nNodes, 0.003));
}

export function aiFoundry(n: number): V[] {
  const r = rng(303);
  const t = (1 + Math.sqrt(5)) / 2;
  const raw: V[] = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
    [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
    [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
  ];
  const ico = (radius: number, rot: number): V[] =>
    raw.map(([x, y, z]) => {
      const l = Math.hypot(x, y, z);
      const c = Math.cos(rot);
      const s = Math.sin(rot);
      const px = (x / l) * radius;
      const pz = (z / l) * radius;
      // Elongated a little, like a crystal.
      return [px * c - pz * s, (y / l) * radius * 1.3, px * s + pz * c];
    });
  // Icosahedron edges are 1.05x the circumradius long; compare before the stretch.
  const edgesOf = (v: V[], radius: number) => {
    const segs: [V, V][] = [];
    for (let i = 0; i < v.length; i++)
      for (let j = i + 1; j < v.length; j++) {
        const d = Math.hypot(v[i][0] - v[j][0], (v[i][1] - v[j][1]) / 1.3, v[i][2] - v[j][2]);
        if (d < radius * 1.1) segs.push([v[i], v[j]]);
      }
    return segs;
  };
  const outer = ico(0.5, 0);
  const inner = ico(0.24, 0.6);
  const outerEdges = edgesOf(outer, 0.5);
  const out = alongSegments(r, outerEdges, Math.floor(n * 0.55), 0.004);
  out.push(...alongSegments(r, edgesOf(inner, 0.24), Math.floor(n * 0.2), 0.004));
  // Faint facets: points scattered on the outer faces.
  while (out.length < n) {
    const [a, b] = outerEdges[Math.floor(r() * outerEdges.length)];
    const c = outer[Math.floor(r() * outer.length)];
    const u = r();
    const v = r() * (1 - u);
    out.push([
      a[0] * (1 - u - v) + b[0] * u + c[0] * v,
      a[1] * (1 - u - v) + b[1] * u + c[1] * v,
      a[2] * (1 - u - v) + b[2] * u + c[2] * v,
    ].map((x) => x * 0.97) as V);
  }
  return out;
}

export function neuralOrg(n: number): V[] {
  const r = rng(404);
  const segs: [V, V][] = [];
  const joints: V[] = [];
  const grow = (start: V, dir: V, len: number, depth: number) => {
    const end: V = [start[0] + dir[0] * len, start[1] + dir[1] * len, start[2] + dir[2] * len];
    segs.push([start, end]);
    joints.push(end);
    if (depth === 0) return;
    const kids = depth > 3 ? 2 : 2 + (r() < 0.5 ? 1 : 0);
    for (let k = 0; k < kids; k++) {
      const a = r() * Math.PI * 2;
      const tilt = 0.45 + r() * 0.35;
      const d: V = [dir[0] + Math.cos(a) * tilt, dir[1] * (0.85 + r() * 0.2), dir[2] + Math.sin(a) * tilt];
      const l = Math.hypot(...d);
      grow(end, [d[0] / l, d[1] / l, d[2] / l], len * (0.68 + r() * 0.12), depth - 1);
    }
  };
  grow([0, -0.62, 0], [0, 1, 0], 0.34, 5);
  const out = alongSegments(r, segs, Math.floor(n * 0.8), 0.005);
  for (let i = out.length; i < n; i++) {
    const j = joints[i % joints.length];
    out.push([j[0] + gauss(r) * 0.018, j[1] + gauss(r) * 0.018, j[2] + gauss(r) * 0.018]);
  }
  return out;
}

/** Over the city map: rings round each landmark's roof, joined by arcs in zone order. */
function platform(n: number): V[] {
  const r = rng(505);
  const tops: V[] = landmarks.map((li) => {
    const t = city.towers[li];
    return [t.x, t.height + 0.45, t.z];
  });
  const arcs: [V, V][] = [];
  for (let k = 0; k < tops.length - 1; k++) {
    const a = tops[k];
    const b = tops[k + 1];
    const mid: V = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + 0.9, (a[2] + b[2]) / 2];
    let prev = a;
    for (let s = 1; s <= 24; s++) {
      const t = s / 24;
      const u = 1 - t;
      const p: V = [
        u * u * a[0] + 2 * u * t * mid[0] + t * t * b[0],
        u * u * a[1] + 2 * u * t * mid[1] + t * t * b[1],
        u * u * a[2] + 2 * u * t * mid[2] + t * t * b[2],
      ];
      arcs.push([prev, p]);
      prev = p;
    }
  }
  const out = alongSegments(r, arcs, Math.floor(n * 0.62), 0.008);
  while (out.length < n) {
    const c = tops[out.length % tops.length];
    const a = r() * Math.PI * 2;
    const rad = 0.38 + gauss(r) * 0.01;
    out.push([c[0] + Math.cos(a) * rad, c[1] + gauss(r) * 0.01, c[2] + Math.sin(a) * rad]);
  }
  return out;
}

/** Shuffle so every shape's points are spread evenly through the buffer (fair morphs). */
export function shuffled(points: V[], seed: number) {
  const r = rng(seed);
  for (let i = points.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [points[i], points[j]] = [points[j], points[i]];
  }
  const out = new Float32Array(points.length * 3);
  points.forEach((p, i) => out.set(p, i * 3));
  return out;
}

export function buildDiagrams() {
  const n = DIAGRAM_POINTS;
  return {
    /** Zone shapes in zone order, then the platform pipeline. */
    targets: [ideaForge(n), aiStudio(n), aiFoundry(n), neuralOrg(n), platform(n)].map((p, i) => shuffled(p, 900 + i)),
    /** Per point: emergence delay, size, live share, phase. */
    rand: (() => {
      const r = rng(999);
      const a = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) a.set([r(), r(), r(), r() * Math.PI * 2], i * 4);
      return a;
    })(),
  };
}
