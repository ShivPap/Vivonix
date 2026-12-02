import { rng } from "./random";

/**
 * The hero city (client direction, replaces the section 5 monolith).
 * Separate systems float as tower fragments, land on one platform, and are linked by
 * light bridges: a connected organization. Generated from a fixed seed, so it is
 * identical on every visit.
 */
export type V3 = [number, number, number];
export type TowerMaterial = "metal" | "stone" | "glass";

export type Tier = { y: number; h: number; w: number; d: number };

export type Tower = {
  x: number;
  z: number;
  height: number;
  tiers: Tier[];
  material: TowerMaterial;
  /** Floating position and tumble before assembly. */
  scatter: V3;
  spinAxis: V3;
  spinSpeed: number;
  phase: number;
  /** Assembly stagger, 0..1. */
  delay: number;
  /** Zone landmark index (0..3) or -1. */
  landmark: number;
  /** Which zone district this tower belongs to. */
  district: number;
};

export type Bridge = {
  a: number;
  b: number;
  points: V3[];
  delay: number;
  district: number;
};

export type City = {
  towers: Tower[];
  bridges: Bridge[];
  /** Bridges the completion route travels, in order, and their direction. */
  route: { bridge: number; reverse: boolean }[];
  /** Tower the completed work arrives at. */
  destination: number;
  radius: number;
};

export const CITY_RADIUS = 3.35;
export const SPACING = 1.08;

export function buildCity(seed = 29): City {
  const r = rng(seed);
  const towers: Tower[] = [];

  // Cells on a grid inside the platform disc, with a few left empty as plazas.
  for (let gx = -3; gx <= 3; gx++) {
    for (let gz = -3; gz <= 3; gz++) {
      const x = gx * SPACING + (r() - 0.5) * 0.18;
      const z = gz * SPACING + (r() - 0.5) * 0.18;
      const dist = Math.hypot(x, z);
      if (dist > CITY_RADIUS - 0.55) continue;
      if (r() < 0.14 && dist > 0.8) continue;

      const w = 0.42 + r() * 0.3;
      const d = 0.42 + r() * 0.3;
      const centrality = 1 - dist / CITY_RADIUS;
      const height = 0.45 + centrality * centrality * 2.6 * (0.55 + r() * 0.6) + r() * 0.35;

      const tiers: Tier[] = [];
      if (height > 1.5 && r() < 0.8) {
        // Setbacks, like real towers.
        const n = height > 2.4 ? 3 : 2;
        let y = 0;
        let tw = w;
        let td = d;
        for (let i = 0; i < n; i++) {
          const h = i === n - 1 ? height - y : height * (i === 0 ? 0.5 + r() * 0.15 : 0.28);
          tiers.push({ y, h, w: tw, d: td });
          y += h;
          tw *= 0.68 + r() * 0.12;
          td *= 0.68 + r() * 0.12;
        }
      } else {
        tiers.push({ y: 0, h: height, w, d });
      }

      towers.push({
        x,
        z,
        height,
        tiers,
        material: "metal",
        scatter: [0, 0, 0],
        spinAxis: [0, 1, 0],
        spinSpeed: 0,
        phase: 0,
        delay: 0,
        landmark: -1,
        district: 0,
      });
    }
  }

  // Districts by quadrant (clockwise from back-left); the tallest in each is its landmark.
  const quadrant = (t: Tower) => {
    const a = Math.atan2(t.z, t.x); // -PI..PI
    return Math.floor(((a + Math.PI) / (Math.PI * 2)) * 4) % 4;
  };
  for (const t of towers) t.district = quadrant(t);
  for (let q = 0; q < 4; q++) {
    const inQ = towers.filter((t) => t.district === q && Math.hypot(t.x, t.z) > 0.9);
    const tallest = inQ.sort((p, s) => s.height - p.height)[0];
    if (tallest) {
      tallest.landmark = q;
      // Landmarks stand out: taller, crisper.
      const boost = 0.55;
      tallest.height += boost;
      tallest.tiers[tallest.tiers.length - 1].h += boost;
    }
  }

  // Materials: mismatched legacy systems, evenly mixed but shuffled.
  const mats: TowerMaterial[] = towers.map((_, i) => (["metal", "stone", "glass"] as const)[i % 3]);
  for (let i = mats.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [mats[i], mats[j]] = [mats[j], mats[i]];
  }
  towers.forEach((t, i) => {
    t.material = t.landmark >= 0 ? "glass" : mats[i];
  });

  // Floating positions, spread wide, with minimum spacing.
  const placed: V3[] = [];
  for (const t of towers) {
    let p: V3 = [0, 0, 0];
    for (let tries = 0; tries < 80; tries++) {
      p = [(r() * 2 - 1) * 7, (r() * 2 - 1) * 3.6 + 0.6, -5 + r() * 7];
      if (placed.every((s) => Math.hypot(s[0] - p[0], s[1] - p[1], s[2] - p[2]) > 1.6)) break;
    }
    placed.push(p);
    t.scatter = p;
    const ax: V3 = [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1];
    const len = Math.hypot(...ax) || 1;
    t.spinAxis = [ax[0] / len, ax[1] / len, ax[2] / len];
    t.spinSpeed = 0.15 + r() * 0.3;
    t.phase = r() * Math.PI * 2;
  }

  // Land from the centre outward, like a city being built.
  const maxDist = Math.max(...towers.map((t) => Math.hypot(t.x, t.z)));
  towers.forEach((t) => (t.delay = Math.min(1, Math.hypot(t.x, t.z) / maxDist + (r() - 0.5) * 0.12)));

  // Bridges: each tower links to its two nearest neighbours.
  const key = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const seen = new Set<string>();
  const bridges: Bridge[] = [];
  towers.forEach((t, i) => {
    const near = towers
      .map((o, j) => ({ j, d: Math.hypot(o.x - t.x, o.z - t.z) }))
      .filter((n) => n.j !== i)
      .sort((p, s) => p.d - s.d)
      .slice(0, 2);
    for (const { j } of near) {
      const k = key(i, j);
      if (seen.has(k)) continue;
      seen.add(k);
      bridges.push(makeBridge(towers, i, j, r));
    }
  });

  // Light ignites from the centre outward, like data spreading through the network.
  const centreDist = (b: Bridge) => {
    const m = b.points[Math.floor(b.points.length / 2)];
    return Math.hypot(m[0], m[2]);
  };
  const maxB = Math.max(...bridges.map(centreDist));
  bridges.forEach((b) => (b.delay = centreDist(b) / maxB));

  // Completion route: from an outer tower to the tallest tower, along bridges (BFS).
  const destination = towers.reduce((best, t, i) => (t.height > towers[best].height ? i : best), 0);
  const outer = towers
    .map((t, i) => ({ i, d: Math.hypot(t.x, t.z) }))
    .sort((p, s) => s.d - p.d)
    .find((o) => Math.hypot(towers[o.i].x - towers[destination].x, towers[o.i].z - towers[destination].z) > 2)!.i;
  const route = findRoute(bridges, outer, destination);

  return { towers, bridges, route, destination, radius: CITY_RADIUS };
}

function makeBridge(towers: Tower[], i: number, j: number, r: () => number): Bridge {
  const A = towers[i];
  const B = towers[j];
  const low = Math.min(A.height, B.height);
  const y = Math.max(0.12, low * (0.35 + r() * 0.5));
  const a: V3 = [A.x, y, A.z];
  const b: V3 = [B.x, y, B.z];
  const span = Math.hypot(B.x - A.x, B.z - A.z);
  const lift = 0.18 + span * 0.22;
  const mid: V3 = [(a[0] + b[0]) / 2, y + lift, (a[2] + b[2]) / 2];
  const points: V3[] = [];
  const n = 24;
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    const u = 1 - t;
    points.push([
      u * u * a[0] + 2 * u * t * mid[0] + t * t * b[0],
      u * u * a[1] + 2 * u * t * mid[1] + t * t * b[1],
      u * u * a[2] + 2 * u * t * mid[2] + t * t * b[2],
    ]);
  }
  return { a: i, b: j, points, delay: 0, district: A.district };
}

function findRoute(bridges: Bridge[], from: number, to: number) {
  const prev = new Map<number, { node: number; bridge: number }>();
  const queue = [from];
  const visited = new Set([from]);
  while (queue.length) {
    const n = queue.shift()!;
    if (n === to) break;
    bridges.forEach((b, bi) => {
      const next = b.a === n ? b.b : b.b === n ? b.a : -1;
      if (next < 0 || visited.has(next)) return;
      visited.add(next);
      prev.set(next, { node: n, bridge: bi });
      queue.push(next);
    });
  }
  const route: { bridge: number; reverse: boolean }[] = [];
  let cur = to;
  while (cur !== from && prev.has(cur)) {
    const p = prev.get(cur)!;
    route.unshift({ bridge: p.bridge, reverse: bridges[p.bridge].a !== p.node });
    cur = p.node;
  }
  return route;
}

/** Shared instance: the loader and the hero read the same city. */
export const city = buildCity();

/** Landmark tower index for each zone district. */
export const landmarks = [0, 1, 2, 3].map((q) => city.towers.findIndex((t) => t.landmark === q));

/**
 * Towers that carry each zone's capability callouts: the landmark first, then the district's
 * tallest towers. Spreads the four callouts across the district.
 */
export const capabilityTowers = [0, 1, 2, 3].map((q) => {
  const inDistrict = city.towers
    .map((t, i) => ({ t, i }))
    .filter(({ t }) => t.district === q && t.landmark < 0)
    .sort((a, b) => b.t.height - a.t.height)
    .map(({ i }) => i);
  return [landmarks[q], ...inDistrict].filter((i) => i >= 0).slice(0, 4);
});

/**
 * For each landmark, the direction (in the city's ground plane) to approach it from for the
 * close-up: the angle with the fewest towers between the camera and the landmark, near the
 * camera, or on the left of the frame (where the text sits). Computed once, deterministic.
 */
export const ZONE_CAMERA_DIST = 7.6;
export const closeUpDirections = landmarks.map((li) => {
  const L = city.towers[li];
  const dist = ZONE_CAMERA_DIST;
  let best: [number, number] = [1, 0];
  let bestScore = Infinity;
  for (let k = 0; k < 48; k++) {
    const a = (k / 48) * Math.PI * 2;
    const dx = Math.cos(a);
    const dz = Math.sin(a);
    const cx = L.x + dx * dist;
    const cz = L.z + dz * dist;
    // Forward is from camera to landmark; screen-right is forward x up.
    const fx = -dx;
    const fz = -dz;
    const rx = -fz;
    const rz = fx;
    let score = 0;
    city.towers.forEach((t, i) => {
      if (i === li) return;
      const vx = t.x - cx;
      const vz = t.z - cz;
      const near = Math.hypot(vx, vz);
      const depth = vx * fx + vz * fz;
      const side = vx * rx + vz * rz;
      if (near < 0.8) score += 6 * t.height;
      if (depth > 0 && depth < dist - 0.3 && Math.abs(side) < 0.6) score += 4 * t.height * (t.height > L.height * 0.5 ? 2 : 1);
      if (depth > 0 && depth < dist * 2 && side < 0 && side > -depth * 0.9) score += t.height;
    });
    // Prefer approaching from outside the city, looking inward.
    const outward = (dx * L.x + dz * L.z) / (Math.hypot(L.x, L.z) || 1);
    score -= outward * 1.5;
    if (score < bestScore) {
      bestScore = score;
      best = [dx, dz];
    }
  }
  return best;
});

/** Bridge paths the 100-day journey travels: IdeaForge to AI Studio to AI Foundry to NeuralOrg. */
export const journeyPaths = [
  findRoute(city.bridges, landmarks[0], landmarks[1]),
  findRoute(city.bridges, landmarks[1], landmarks[2]),
  findRoute(city.bridges, landmarks[2], landmarks[3]),
];

/** Towers labelled with a legacy system name while the fragments float (front-most first). */
export const labelledTowers = city.towers
  .map((t, i) => ({ i, z: t.scatter[2], x: Math.abs(t.scatter[0]) }))
  .filter((o) => o.x < 6)
  .sort((a, b) => b.z - a.z)
  .slice(0, 7)
  .map((o) => o.i);
