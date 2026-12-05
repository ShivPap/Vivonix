/**
 * Wheel gesture detection for the home stepper (see components/home/useStepper.ts).
 * Pure and framework-free, so it can be tested with scripted event streams.
 *
 * A gesture is a continuous run of wheel events, timed by the events' own timestamps (when the
 * input happened, not when a busy page handled it). Trackpad momentum belongs to the gesture
 * that caused it, however long it lasts. A gesture fires once, and only after it has travelled
 * a real distance, so resting a finger on the trackpad or brushing it never moves the page.
 */

/** Silence that separates two wheel gestures (ms). Momentum events arrive every 8-16 ms. */
export const GESTURE_GAP = 120;
/**
 * Once momentum has faded, a shorter silence is enough: putting a finger down stops the
 * momentum stream, so even a gentle new scroll right after it shows up as a brief gap.
 */
export const TAIL_GAP = 60;
/** Distance a gesture must travel before it counts (CSS px). */
export const GESTURE_MIN = 16;

export type WheelSample = { t: number; dx: number; dy: number; mode?: number };

/**
 * A new swipe can also start before the old one's momentum has stopped. Two signs give it away:
 * - it goes the other way (momentum never reverses), which counts straight away;
 * - the momentum has faded and the motion climbs clearly back up for two events in a row.
 * Noisy momentum data does neither, so it never counts as a new gesture.
 */
const FRESH_RUN = 2;
const REVERSE_MIN = 6;

export function createWheelGesture(pageHeight = 800) {
  let last = -1e9;
  let acc = 0;
  let used = false;
  let dir = 0;
  let avg = 0;
  let peak = 0;
  let decayed = false;
  let rising = 0;
  let base = 0;
  const reset = () => {
    used = false;
    acc = 0;
    dir = 0;
    avg = 0;
    peak = 0;
    decayed = false;
    rising = 0;
    base = 0;
  };
  /** Feed one wheel event; returns +1 / -1 when a gesture fires, else 0. */
  return function feed(e: WheelSample): -1 | 0 | 1 {
    const unit = e.mode === 1 ? 16 : e.mode === 2 ? pageHeight : 1;
    const dy = e.dy * unit;
    const dx = e.dx * unit;
    const d = Math.abs(dy) >= Math.abs(dx) ? dy : 0;
    const mag = Math.abs(d);
    if (e.t - last > (decayed ? TAIL_GAP : GESTURE_GAP)) reset();
    last = e.t;

    if (used) {
      if (mag >= REVERSE_MIN && Math.sign(d) === -dir) {
        // Momentum never reverses: this is a new gesture the other way.
        reset();
      } else {
        // Compare against the faded level from before the push began, not a moving average.
        if (rising === 0) base = avg;
        if (decayed && mag > Math.max(12, base * 3)) rising++;
        else rising = 0;
        if (rising >= FRESH_RUN) {
          const keep = d;
          reset();
          acc = keep * (FRESH_RUN - 1);
        }
      }
    }
    avg = avg === 0 ? mag : avg * 0.7 + mag * 0.3;
    peak = Math.max(peak, avg);
    if (peak > 0 && avg < peak * 0.35) decayed = true;

    if (used) return 0;
    // Changing direction within a gesture starts the count again.
    if (d !== 0 && acc !== 0 && Math.sign(d) !== Math.sign(acc)) acc = 0;
    acc += d;
    if (Math.abs(acc) < GESTURE_MIN) return 0;
    used = true;
    dir = acc > 0 ? 1 : -1;
    return dir as -1 | 1;
  };
}
