// Scroll gesture tests for the home stepper: run with `npm run test:gesture`.
import { createWheelGesture } from "../lib/gesture.ts";

type S = { t: number; dx: number; dy: number; mode?: number };
const run = (events: S[]) => { const f = createWheelGesture(800); return events.map(f).filter(Boolean); };

// A trackpad swipe: ramp up, then momentum decaying over `secs`, every 16 ms.
function swipe(t0: number, peak: number, secs: number, sign = 1, jitter = false): S[] {
  const out: S[] = [];
  const n = Math.round((secs * 1000) / 16);
  for (let i = 0; i < n; i++) {
    const k = i < 6 ? (i + 1) / 6 : Math.exp(-(i - 6) / (n / 5));
    let d = peak * k;
    if (jitter) d *= 0.4 + Math.random() * 1.4; // noisy momentum data
    out.push({ t: t0 + i * 16 + (jitter ? Math.random() * 30 : 0), dx: 0, dy: sign * Math.max(0, Math.round(d)) });
  }
  return out;
}
// A resting finger / brush: a few tiny deltas.
const touch = (t0: number): S[] => [0, 1, 0, 2, 1].map((d, i) => ({ t: t0 + i * 16, dx: 0, dy: d }));
// A mouse wheel: one notch = 100 px, several notches spun quickly.
const notches = (t0: number, n: number, gap = 40): S[] => Array.from({ length: n }, (_, i) => ({ t: t0 + i * gap, dx: 0, dy: 100 }));

const cases: [string, S[], number][] = [
  ["tiny flick", swipe(0, 6, 0.25), 1],
  ["huge swipe with 3 s momentum", swipe(0, 140, 3), 1],
  ["noisy momentum (old 'extra scroll' bug)", swipe(0, 120, 2.5, 1, true), 1],
  ["swipe, then finger rests on trackpad 300 ms later", [...swipe(0, 80, 1), ...touch(1300)], 1],
  ["finger resting alone", touch(0), 0],
  ["very light flick (12 px total)", [1, 2, 4, 5].map((d, i) => ({ t: i * 16, dx: 0, dy: d })), 0],
  ["lightest real flick (about 20 px)", [2, 4, 6, 5, 3].map((d, i) => ({ t: i * 16, dx: 0, dy: d })), 1],
  ["two separate swipes 400 ms apart", [...swipe(0, 60, 0.6), ...swipe(1000, 60, 0.6)], 2],
  ["swipe up", swipe(0, 60, 0.6, -1), 1],
  ["mouse: one notch", notches(0, 1), 1],
  ["mouse: 6 notches spun fast", notches(0, 6), 1],
  ["mouse: two notches 500 ms apart", [...notches(0, 1), ...notches(500, 1)], 2],
  ["mouse in line mode (3 lines)", [{ t: 0, dx: 0, dy: 3, mode: 1 }], 1],
  ["swipe, stop momentum, swipe again with no pause", (() => { const a = swipe(0, 100, 1.2); const end = a[a.length-1].t; return [...a, ...swipe(end + 16, 90, 0.8)]; })(), 2],
  ["long momentum, then a fresh swipe while it is still fading", (() => { const a = swipe(0, 120, 3); return [...a.slice(0, 120), ...swipe(a[119].t + 16, 90, 0.8)]; })(), 2],
  // Finger down stops the momentum stream; the gentle new scroll starts ~70 ms later.
  ["gentle second scroll after stopping fading momentum", (() => { const a = swipe(0, 120, 3); const k = 90; return [...a.slice(0, k), ...[10, 14, 16, 14, 10].map((d, i) => ({ t: a[k - 1].t + 70 + 16 * i, dx: 0, dy: d }))]; })(), 2],
  ["scroll back up during momentum", (() => { const a = swipe(0, 120, 3); return [...a.slice(0, 40), ...swipe(a[39].t + 16, 40, 0.4, -1)]; })(), 2],
  ["momentum then a finger rests (tiny deltas)", (() => { const a = swipe(0, 100, 1.5); const end = a[a.length - 1].t; return [...a, ...[1, 2, 1, 3, 2, 1].map((d, i) => ({ t: end + 16 * (i + 1), dx: 0, dy: d }))]; })(), 1],
  ["sideways trackpad swipe", Array.from({ length: 20 }, (_, i) => ({ t: i * 16, dx: 40, dy: 2 })), 0],
];

let fail = 0;
for (const [name, ev, want] of cases) {
  const got = run(ev).length;
  const ok = got === want;
  if (!ok) fail++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}: ${got} step(s), expected ${want}`);
}
// The noisy case is random: run it many times.
let worst = 0;
for (let i = 0; i < 5000; i++) worst = Math.max(worst, run(swipe(0, 40 + Math.random() * 160, 1 + Math.random() * 3, 1, true)).length);
console.log(`noisy momentum x5000: max ${worst} step(s) from one swipe`);
process.exit(fail || worst > 1 ? 1 : 0);
