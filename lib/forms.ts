import { DIAGRAM_POINTS, aiFoundry, aiStudio, alongSegments, gauss, ideaForge, neuralOrg, shuffled, type V } from "./diagrams";
import { buildMarkPoints } from "./markPoints";
import { rng } from "./random";

/**
 * Particle forms for the inner pages (CLAUDE.md 6.4): one abstract form per partner (never
 * logos), the four zone diagrams, the journey and the Vixonix mark. The particles swirl from
 * one form into the next as you scroll. Each form is centred on the origin, about 2.4 units wide.
 */
export type FormId =
  | "mark"
  | "palantir"
  | "mongodb"
  | "servicenow"
  | "ideaforge"
  | "ai-studio"
  | "ai-foundry"
  | "neuralorg"
  | "journey";

const N = DIAGRAM_POINTS;

/** Palantir: a connected graph of nodes and links (the Ontology). */
function graph(n: number): V[] {
  const r = rng(71);
  const nodes: V[] = Array.from({ length: 34 }, () => {
    const a = r() * Math.PI * 2;
    const b = Math.acos(r() * 2 - 1);
    const rad = 0.55 + r() * 0.55;
    return [Math.sin(b) * Math.cos(a) * rad * 1.2, Math.cos(b) * rad * 0.85, Math.sin(b) * Math.sin(a) * rad];
  });
  const links: [V, V][] = [];
  nodes.forEach((p, i) => {
    nodes
      .map((q, j) => ({ j, d: Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) }))
      .filter((o) => o.j > i)
      .sort((a, b) => a.d - b.d)
      .slice(0, 3)
      .forEach((o) => links.push([p, nodes[o.j]]));
  });
  const out = alongSegments(r, links, Math.floor(n * 0.62), 0.004);
  for (let i = out.length; i < n; i++) {
    const c = nodes[i % nodes.length];
    const s = i % 5 === 0 ? 0.06 : 0.028;
    out.push([c[0] + gauss(r) * s, c[1] + gauss(r) * s, c[2] + gauss(r) * s]);
  }
  return out;
}

/** MongoDB: stacked, flowing horizontal layers (the live data layer). */
function layers(n: number): V[] {
  const r = rng(72);
  const out: V[] = [];
  for (let i = 0; i < n; i++) {
    const layer = i % 5;
    const x = (r() * 2 - 1) * 1.25;
    const z = (r() * 2 - 1) * 0.75;
    const y = -0.6 + layer * 0.3 + Math.sin(x * 2.4 + layer) * 0.06 + Math.cos(z * 3 + layer * 2) * 0.04;
    out.push([x, y, z]);
  }
  return out;
}

/** ServiceNow: a ribbon of discrete, evenly spaced units moving in sequence (a workflow). */
function ribbon(n: number): V[] {
  const r = rng(73);
  const units = 22;
  const out: V[] = [];
  for (let i = 0; i < n; i++) {
    const u = i % units;
    const t = u / (units - 1);
    // An S-curve through space; each unit is a crisp little cube of points.
    const cx = (t - 0.5) * 2.5;
    const cy = Math.sin(t * Math.PI * 2) * 0.35;
    const cz = Math.cos(t * Math.PI * 1.5) * 0.35;
    const s = 0.045;
    const face = Math.floor(r() * 3);
    const p: V = [(r() * 2 - 1) * s, (r() * 2 - 1) * s, (r() * 2 - 1) * s];
    p[face] = (r() < 0.5 ? -1 : 1) * s;
    out.push([cx + p[0], cy + p[1], cz + p[2]]);
  }
  return out;
}

/** The 100-day journey: five stages along one line, each a ring, joined by the path. */
function timeline(n: number): V[] {
  const r = rng(74);
  const stops: V[] = [0, 1, 2, 3, 4].map((k) => [-1.1 + k * 0.55, Math.sin(k * 1.1) * 0.12, 0]);
  const segs: [V, V][] = [];
  for (let k = 0; k < stops.length - 1; k++) segs.push([stops[k], stops[k + 1]]);
  const out = alongSegments(r, segs, Math.floor(n * 0.4), 0.006);
  while (out.length < n) {
    const k = out.length % stops.length;
    const c = stops[k];
    const a = r() * Math.PI * 2;
    // Rings grow along the journey: the work gets bigger as it goes.
    const rad = 0.1 + k * 0.035 + gauss(r) * 0.006;
    out.push([c[0], c[1] + Math.cos(a) * rad, c[2] + Math.sin(a) * rad]);
  }
  return out;
}

function mark(n: number): V[] {
  const { mark: m } = buildMarkPoints(n, 11);
  const out: V[] = [];
  for (let i = 0; i < n; i++) out.push([m[i * 3] * 0.55, m[i * 3 + 1] * 0.55, m[i * 3 + 2] * 2]);
  return out;
}

const scale = (pts: V[], k: number): V[] => pts.map(([x, y, z]) => [x * k, y * k, z * k]);

export const FORM_IDS: FormId[] = ["mark", "palantir", "mongodb", "servicenow", "ideaforge", "ai-studio", "ai-foundry", "neuralorg", "journey"];

export function buildForms() {
  const make: Record<FormId, () => V[]> = {
    mark: () => mark(N),
    palantir: () => graph(N),
    mongodb: () => layers(N),
    servicenow: () => ribbon(N),
    ideaforge: () => scale(ideaForge(N), 1.7),
    "ai-studio": () => scale(aiStudio(N), 1.7),
    "ai-foundry": () => scale(aiFoundry(N), 1.6),
    neuralorg: () => scale(neuralOrg(N), 1.6),
    journey: () => timeline(N),
  };
  return FORM_IDS.map((id, i) => shuffled(make[id](), 1200 + i));
}
