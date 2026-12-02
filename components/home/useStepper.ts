"use client";

import { useCallback, useEffect, useRef } from "react";
import gsap from "gsap";
import { LAST_STOP, stopIndexFor, stops } from "@/lib/tour";
import { frame, useStore } from "@/lib/store";

/**
 * One gesture, one stop (client decision). A tiny flick and a long, fast swipe both move
 * exactly one stop, so nobody skips a section by accident. Every gesture counts:
 * - a gesture made while the camera is still moving is queued and runs as soon as it arrives;
 * - during the city build (stop 0 to 1), a second scroll speeds the build up instead.
 *
 * Wheel: a gesture is a run of wheel events. It ends at a pause, or when a fresh push starts
 * after the trackpad's momentum has died down; the momentum tail never counts as a new gesture.
 * Touch: one swipe past a small threshold. Keys: arrows, Page Up/Down, Space, Home/End.
 */
export function useStepper() {
  const ctl = useRef({
    pos: 0,
    target: 0,
    from: 0,
    busy: false,
    queued: 0 as -1 | 0 | 1,
    lastWheel: 0,
    lastMag: 0,
    peak: 0,
    decayed: false,
    gestureUsed: false,
    tween: null as gsap.core.Tween | null,
    /** Set to goTo once defined, so a finished move can start the queued one. */
    runNext: null as ((k: number) => void) | null,
  });

  const goTo = useCallback((k: number, instant = false) => {
    const c = ctl.current;
    const to = Math.max(0, Math.min(LAST_STOP, k));
    if (to === c.target && !instant) return;
    c.tween?.kill();
    c.queued = 0;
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
    const steps = Math.abs(to - from);
    const base = to > from ? stops[to].duration : Math.min(2.2, stops[from].duration * 0.6);
    const duration = steps === 1 ? base : Math.min(3, 1.4 + steps * 0.14);
    c.busy = true;
    c.tween = gsap.to(c, {
      pos: to,
      duration,
      ease: from === 0 && to === 1 ? "sine.inOut" : "power2.inOut",
      onUpdate: () => {
        frame.storyTarget = c.pos;
      },
      onComplete: () => {
        c.busy = false;
        const q = c.queued;
        c.queued = 0;
        if (q) c.runNext?.(c.target + q);
      },
    });
  }, []);

  useEffect(() => {
    ctl.current.runNext = goTo;
  }, [goTo]);

  const request = useCallback(
    (dir: 1 | -1) => {
      const c = ctl.current;
      if (!c.busy) {
        goTo(c.target + dir);
        return;
      }
      const moving = Math.sign(c.target - c.from);
      // A second scroll during the build fast-forwards it rather than skipping past the hero.
      if (c.from === 0 && c.target === 1 && dir === 1) {
        c.tween?.timeScale(3);
        return;
      }
      // Otherwise remember it: the next stop follows as soon as the camera arrives.
      // Reversing direction mid-move turns back straight away.
      if (dir !== moving) goTo(c.target + dir);
      else c.queued = dir;
    },
    [goTo],
  );

  useEffect(() => {
    const c = ctl.current;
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

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return; // pinch zoom
      e.preventDefault();
      if (menuOpen()) return;
      const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : 0;
      const mag = Math.abs(d);
      const now = performance.now();
      const gap = now - c.lastWheel;
      c.lastWheel = now;
      // A new gesture: after a pause, or a fresh push once the momentum has died down.
      const freshPush = c.decayed && mag > 10 && mag > c.lastMag * 2.2;
      if (gap > 160 || freshPush) {
        c.gestureUsed = false;
        c.peak = 0;
        c.decayed = false;
      }
      c.peak = Math.max(c.peak, mag);
      if (c.peak > 0 && mag < c.peak * 0.35) c.decayed = true;
      c.lastMag = mag;
      if (mag < 1 || c.gestureUsed || !ready()) return;
      c.gestureUsed = true;
      queueUntilReady(d > 0 ? 1 : -1);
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

    const hash = decodeURIComponent(window.location.hash.slice(1));
    const k = hash ? stopIndexFor(hash) : -1;
    if (k > 0) goTo(k, true);

    return () => {
      document.removeEventListener("wheel", onWheel, opts);
      document.removeEventListener("touchstart", onTouchStart, { capture: true });
      document.removeEventListener("touchmove", onTouchMove, opts);
      document.removeEventListener("touchend", onTouchEnd, { capture: true });
      window.removeEventListener("keydown", onKey);
      c.tween?.kill();
      frame.storyTarget = 0;
      frame.jump = true;
    };
  }, [goTo, request]);

  return { goTo, step: request };
}
