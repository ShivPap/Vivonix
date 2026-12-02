"use client";

import dynamic from "next/dynamic";
import { useStore } from "@/lib/store";

// three.js stays out of the first paint; the HTML site works on its own.
const Experience = dynamic(() => import("./Experience"), { ssr: false });

export function ExperienceRoot() {
  return <Experience />;
}

/**
 * Loader readout. System readouts are the one place monospace is allowed (CLAUDE.md 3).
 * The counter and the label both reflect real startup work.
 */
export function PreloaderCounter() {
  const counter = useStore((s) => s.counter);
  const phase = useStore((s) => s.introPhase);
  const label = useStore((s) => s.loadLabel);
  const tier = useStore((s) => s.tier);
  // Only live tiers have an intro; nothing shows until detection has picked one.
  if (phase === "done" || (tier !== "high" && tier !== "medium")) return null;
  const value = Math.round(counter * 100);
  const leaving = phase === "dispersing";

  return (
    <div
      className="pointer-events-none fixed inset-0 z-50 font-mono text-[0.72rem] text-steel transition-opacity duration-500"
      style={{ opacity: leaving ? 0 : 1 }}
      role="status"
    >
      <span className="sr-only">Loading</span>
      <div aria-hidden="true" className="absolute inset-x-4 top-5 flex justify-between sm:inset-x-8 sm:top-7">
        <span>vixonix / system init</span>
        <span>toronto 43.65 n / 79.38 w</span>
      </div>
      <div aria-hidden="true" className="absolute inset-x-4 bottom-6 sm:inset-x-8 sm:bottom-8">
        <div className="flex items-end justify-between">
          <div className="space-y-1">
            <div>
              {phase === "loading" ? "loading" : "ready"}
              <span className="text-mist"> / {phase === "loading" ? label : "entering"}</span>
            </div>
            <div className="hidden sm:block">connect / decide / complete</div>
          </div>
          <div className="text-right leading-none">
            <span className="text-[2.75rem] tracking-[-0.04em] text-mist sm:text-[3.5rem]">
              {String(value).padStart(3, "0")}
            </span>
          </div>
        </div>
        <div className="relative mt-4 h-px w-full bg-steel/25">
          <div
            className="absolute inset-y-0 left-0 bg-mist"
            style={{ width: `${value}%`, transition: "width 120ms linear" }}
          />
        </div>
      </div>
    </div>
  );
}
