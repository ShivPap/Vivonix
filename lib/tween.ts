/**
 * A minimal tween driven directly by requestAnimationFrame.
 *
 * The home stepper used GSAP, but GSAP puts its clock to sleep when nothing is animating and
 * relies on new tweens to wake it. On the home page that wake-up was sometimes missed, leaving
 * a new move parked at 0% until something else nudged the clock (the "frozen scroll" the
 * client saw). This has no clock of its own to fall asleep: each tween runs its own frame loop.
 */
export type Tween = { kill(): void; readonly active: boolean };

export const ease = {
  inOutQuad: (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  inOutSine: (t: number) => -(Math.cos(Math.PI * t) - 1) / 2,
};

export function tween(opts: {
  duration: number;
  ease: (t: number) => number;
  onUpdate: (k: number) => void;
  onComplete?: () => void;
}): Tween {
  let raf = 0;
  let start = -1;
  let active = true;
  const step = (now: number) => {
    if (!active) return;
    if (start < 0) start = now;
    const t = opts.duration <= 0 ? 1 : Math.min(1, (now - start) / (opts.duration * 1000));
    opts.onUpdate(opts.ease(t));
    if (t >= 1) {
      active = false;
      opts.onComplete?.();
      return;
    }
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return {
    kill() {
      active = false;
      cancelAnimationFrame(raf);
    },
    get active() {
      return active;
    },
  };
}
