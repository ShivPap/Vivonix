"use client";

import { useCallback, useEffect, useRef } from "react";
import { LAST_STOP, stopIndexFor, stops } from "@/lib/tour";
import { frame, useStore } from "@/lib/store";
import { createWheelGesture } from "@/lib/gesture";
import { ease, tween, type Tween } from "@/lib/tween";

/**
 * One gesture, one stop (client decision). A tiny flick and a long, fast swipe both move
 * exactly one stop, so nobody skips a section by accident. Every gesture counts:
 * - a gesture made while the camera is still moving is queued and runs as soon as it arrives;
 * - the city build (stop 0 to 1) always plays in full; scrolling on during it is ignored.
 *
 * Wheel: a gesture is a continuous run of wheel events, timed by the events' own timestamps
 * (when the input happened, not when the busy page got round to it). Trackpad momentum is part
 * of the gesture that caused it, however long it lasts. A gesture only counts once it has
 * travelled a real distance, so resting a finger on the trackpad or brushing it never moves
 * the page. Queued moves only come from a clearly separate gesture.
 * Touch: one swipe past a small threshold. Keys: arrows, Page Up/Down, Space, Home/End.
 *
 * Jumps (the section list on the right, Home/End) skip the stops in between: the camera flies
 * straight to the destination in one arc instead of racing through every section on the way.
 *
 * The controller is reset every time the home page is shown, because the framework keeps the
 * page alive in the background while other pages are open and pauses its effects. Without the
 * reset, a move cut off by leaving the page would leave the controller "busy" for ever.
 */

/** After the first visit in a session, coming back home lands on the introduction. */
let homeVisited = false;

/**
 * How long a move takes, so every kind of move has a calm, consistent pace:
 * - one stop either way: that stop's own duration (the city build plays at its full length);
 * - un-building the city (back to the start) is unhurried, never a snap;
 * - jumps across several stops are a little longer than one stop.
 * A jump to or from the start never squeezes the build into the flight: it goes in two legs
 * through the Introduction (stop 1), and the city builds or comes apart at its own pace there.
 */
function moveDuration(from: number, to: number) {
  const steps = Math.abs(to - from);
  if (steps === 1) {
    if (from === 0 && to === 1) return stops[1].duration;
    // Taking the city apart again is as unhurried as building it.
    if (from === 1 && to === 0) return UNBUILD_SECONDS;
    return stops[Math.max(from, to)].duration;
  }
  return Math.min(2.8, 1.9 + steps * 0.12);
}

/** Seconds for the city to come apart when going back to the start. */
const UNBUILD_SECONDS = 6;

/** Separate gestures made during a move are remembered, up to this many. */
const MAX_QUEUED = 2;
export function useStepper() {
  const ctl = useRef({
    pos: 0,
    target: 0,
    from: 0,
    busy: false,
    /** Signed count of remembered moves (+2 = two more stops down). */
    queued: 0,

    tween: null as Tween | null,
    /** Second leg of a jump routed through the Introduction, or -1. */
    then: -1,
    /** Set to goTo once defined, so a finished move can start the queued one. */
    runNext: null as ((k: number) => void) | null,
  });

  const goTo = useCallback((k: number, instant = false) => {
    const c = ctl.current;
    const to = Math.max(0, Math.min(LAST_STOP, k));
    if (to === c.target && !instant && c.busy) return;
    if (to === Math.round(frame.storyEased) && !instant && !c.busy && !frame.move.active) {
      c.target = to;
      return;
    }
    c.tween?.kill();
    c.queued = 0;
    c.then = -1;
    // A cut-off jump hands over from wherever the camera visibly is.
    if (frame.move.active) {
      frame.move.active = false;
      c.target = Math.round(frame.storyEased);
      c.pos = c.target;
      frame.storyTarget = c.target;
      frame.jump = true;
    }
    const from = c.target;
    c.from = from;
    c.target = to;
    if (instant) {
      c.pos = to;
      c.busy = false;
      frame.storyTarget = to;
      frame.jump = true;
      return;
    }
    // Crossing between the start and the rest of the page: go via the Introduction.
    if ((from === 0 && to >= 2) || (to === 0 && from >= 2)) {
      c.target = from;
      c.runNext?.(1);
      if (c.busy) c.then = to;
      // Already at the Introduction: no first leg to wait for, so go straight on.
      else c.runNext?.(to);
      return;
    }
    const steps = Math.abs(to - from);
    c.busy = true;
    const finish = () => {
      c.busy = false;
      if (c.then >= 0) {
        const next = c.then;
        c.then = -1;
        c.runNext?.(next);
        return;
      }
      const q = c.queued;
      c.queued = 0;
      if (q) {
        c.runNext?.(c.target + Math.sign(q));
        c.queued = q - Math.sign(q);
      }
    };

    if (steps > 1) {
      // A jump: one arc straight from here to there (the scene reads frame.move).
      const m = frame.move;
      m.from = from;
      m.to = to;
      m.t = 0;
      m.active = true;
      c.tween = tween({
        duration: moveDuration(from, to),
        ease: ease.inOutQuad,
        onUpdate: (k) => {
          m.t = k;
        },
        onComplete: () => {
          m.active = false;
          c.pos = to;
          frame.storyTarget = to;
          frame.jump = true;
          finish();
        },
      });
      return;
    }

    const duration = moveDuration(from, to);
    const p0 = c.pos;
    c.tween = tween({
      duration,
      ease: from === 0 && to === 1 ? ease.inOutSine : ease.inOutQuad,
      onUpdate: (k) => {
        c.pos = p0 + (to - p0) * k;
        frame.storyTarget = c.pos;
      },
      onComplete: finish,
    });
  }, []);

  useEffect(() => {
    ctl.current.runNext = goTo;
    if (process.env.NODE_ENV === "development") (window as unknown as { __vxStep: unknown }).__vxStep = ctl.current;
  }, [goTo]);

  const request = useCallback(
    (dir: 1 | -1) => {
      const c = ctl.current;
      if (!c.busy) {
        goTo(c.target + dir);
        return;
      }
      const moving = Math.sign(c.target - c.from);
      // The city build always plays in full (client request): scrolling on during it does nothing.
      if (c.from === 0 && c.target === 1 && dir === 1) return;
      // Reversing direction mid-move turns back straight away.
      if (dir !== moving) {
        goTo(c.target + dir);
        return;
      }
      // A separate gesture in the same direction is remembered and runs when the camera arrives.
      c.queued = Math.max(-MAX_QUEUED, Math.min(MAX_QUEUED, c.queued + dir));
    },
    [goTo],
  );

  useEffect(() => {
    const c = ctl.current;
    // Fresh start every time the page is shown (see the note at the top of this file).
    c.tween?.kill();
    c.tween = null;
    c.busy = false;
    c.queued = 0;
    c.then = -1;
    frame.move.active = false;
    const hash = decodeURIComponent(window.location.hash.slice(1));
    const fromHash = hash ? stopIndexFor(hash) : -1;
    const start = fromHash > 0 ? fromHash : homeVisited && useStore.getState().introPhase === "done" ? 1 : 0;
    homeVisited = true;
    c.from = c.target = c.pos = start;
    frame.storyTarget = start;
    frame.jump = true;

    const ready = () => {
      const phase = useStore.getState().introPhase;
      return phase === "done" || phase === "dispersing";
    };
    // The full-screen menu locks the page; leave input to it while it is open.
    const menuOpen = () => document.documentElement.style.overflow === "hidden";
    let pending = false;
    const queueUntilReady = (dir: 1 | -1) => {
      if (useStore.getState().introPhase === "done") request(dir);
      else if (dir === 1 && !pending) {
        // Scrolled during the fly-in: start the build the moment the intro lands.
        pending = true;
        const unsub = useStore.subscribe((s) => {
          if (s.introPhase === "done") {
            unsub();
            request(1);
          }
        });
      }
    };

    const wheel = createWheelGesture(window.innerHeight);
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return; // pinch zoom
      e.preventDefault();
      if (menuOpen()) return;
      const dir = wheel({ t: e.timeStamp, dx: e.deltaX, dy: e.deltaY, mode: e.deltaMode });
      if (dir) queueUntilReady(dir);
    };

    let startY = 0;
    let startX = 0;
    let tracking = false;
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      tracking = true;
      startY = e.touches[0].clientY;
      startX = e.touches[0].clientX;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (tracking && !menuOpen()) e.preventDefault();
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (!tracking) return;
      tracking = false;
      if (!ready() || menuOpen()) return;
      const t = e.changedTouches[0];
      const dy = startY - t.clientY;
      const dx = startX - t.clientX;
      if (Math.abs(dy) < 30 || Math.abs(dy) < Math.abs(dx)) return;
      queueUntilReady(dy > 0 ? 1 : -1);
    };

    const onKey = (e: KeyboardEvent) => {
      if (!ready() || menuOpen() || e.altKey || e.metaKey || e.ctrlKey) return;
      const el = e.target instanceof Element ? e.target : null;
      if (el?.closest("input, textarea, select, [contenteditable=true]")) return;
      const interactive = !!el?.closest("a, button");
      let dir: 1 | -1 | 0 = 0;
      if (e.key === "ArrowDown" || e.key === "PageDown") dir = 1;
      else if (e.key === "ArrowUp" || e.key === "PageUp") dir = -1;
      else if (e.key === " " && !interactive) dir = e.shiftKey ? -1 : 1;
      else if (e.key === "Home") {
        e.preventDefault();
        goTo(0);
        return;
      } else if (e.key === "End") {
        e.preventDefault();
        goTo(LAST_STOP);
        return;
      }
      if (!dir) return;
      e.preventDefault();
      if (e.repeat) return;
      queueUntilReady(dir);
    };

    // Listen on the document in the capture phase, so no element on the page can swallow
    // a scroll before the story sees it (the canvas, labels and overlays included).
    const opts = { passive: false, capture: true } as const;
    document.addEventListener("wheel", onWheel, opts);
    document.addEventListener("touchstart", onTouchStart, { passive: true, capture: true });
    document.addEventListener("touchmove", onTouchMove, opts);
    document.addEventListener("touchend", onTouchEnd, { passive: true, capture: true });
    window.addEventListener("keydown", onKey);
    // Keys work without clicking first.
    if (document.activeElement === document.body || !document.activeElement) window.focus();

    return () => {
      document.removeEventListener("wheel", onWheel, opts);
      document.removeEventListener("touchstart", onTouchStart, { capture: true });
      document.removeEventListener("touchmove", onTouchMove, opts);
      document.removeEventListener("touchend", onTouchEnd, { capture: true });
      window.removeEventListener("keydown", onKey);
      c.tween?.kill();
      c.tween = null;
      c.busy = false;
      c.queued = 0;
      frame.move.active = false;
      frame.storyTarget = 0;
      frame.jump = true;
    };
  }, [goTo, request]);

  return { goTo, step: request };
}
