"use client";

import { useEffect, useRef, useState } from "react";
import { LAST_STOP, stops } from "@/lib/tour";
import { frame } from "@/lib/store";

/**
 * Where you are on the home page, at all times.
 * Desktop: every stop listed by name on the right, the current one lit, with a progress line
 * beside it (click any name to go there) and a cue naming what the next scroll brings.
 * Phones: a segmented bar along the top edge and the current stop's name under the header.
 */
export function StoryIndicator({ onJump, onStep }: { onJump: (k: number) => void; onStep: (dir: 1 | -1) => void }) {
  const [index, setIndex] = useState(0);
  const fill = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const pos = frame.storyEased;
      const k = Math.round(pos);
      setIndex((v) => (v === k ? v : k));
      if (fill.current) fill.current.style.transform = `scaleY(${pos / LAST_STOP})`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const current = stops[index];
  const next = stops[index + 1];

  return (
    <div data-hide-during-intro>
      <nav aria-label="Home page sections" className="fixed right-6 top-1/2 z-30 hidden -translate-y-1/2 rounded-[4px] border border-steel/15 bg-night/55 px-4 py-4 backdrop-blur-md lg:block xl:right-8">
        <div className="flex gap-4">
          <ol className="space-y-2.5 text-right">
            {stops.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => onJump(i)}
                  aria-current={i === index ? "step" : undefined}
                  className={`text-sm transition-colors duration-300 ${i === index ? "text-mist" : i < index ? "text-steel" : "text-steel/55 hover:text-mist"}`}
                >
                  {s.label}
                </button>
              </li>
            ))}
          </ol>
          <span aria-hidden="true" className="relative block w-px self-stretch bg-steel/25">
            <span ref={fill} className="absolute inset-0 origin-top bg-live" style={{ transform: "scaleY(0)" }} />
          </span>
        </div>
      </nav>

      <button
        type="button"
        onClick={() => onStep(1)}
        className="fixed bottom-8 right-6 z-30 hidden items-center gap-3 text-sm text-steel transition-opacity duration-500 hover:text-mist lg:flex xl:right-8"
        style={{ opacity: next && index > 0 ? 1 : 0, pointerEvents: next && index > 0 ? "auto" : "none" }}
        tabIndex={next && index > 0 ? 0 : -1}
      >
        <span>Next: {next?.label ?? ""}</span>
        <span aria-hidden="true" className="relative block h-6 w-px overflow-hidden bg-steel/25">
          <span className="absolute inset-x-0 top-0 h-2.5 animate-[cue_1.8s_ease-in-out_infinite] bg-mist" />
        </span>
      </button>

      <div aria-hidden="true" className="fixed inset-x-0 top-0 z-50 flex h-[3px] gap-[2px] lg:hidden">
        {stops.map((s, i) => (
          <span key={s.id} className={`h-full flex-1 transition-colors duration-500 ${i < index ? "bg-mist/70" : i === index ? "bg-live" : "bg-steel/25"}`} />
        ))}
      </div>
      <p aria-live="polite" className="fixed right-4 top-[4.1rem] z-30 text-right text-xs text-steel tabular-nums sm:right-8 lg:hidden">
        <span className="text-mist">{current.label}</span>
        <span className="ml-2">
          {index + 1} of {stops.length}
        </span>
      </p>
    </div>
  );
}
