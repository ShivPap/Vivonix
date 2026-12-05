"use client";

import { useId, useRef, useState } from "react";
import type { Capability } from "@/content/company";

/**
 * Velogic's "capability blocks" as accessible tabs: arrow keys move between tabs, Home and End
 * jump to the ends, and the panel follows the selected tab.
 */
export function CapabilityTabs({ items }: { items: Capability[] }) {
  const uid = useId();
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const go = (i: number) => {
    const n = (i + items.length) % items.length;
    setActive(n);
    tabs.current[n]?.focus();
  };
  const c = items[active];

  return (
    <div className="story-text">
      <div
        role="tablist"
        aria-label="Capabilities"
        className="flex flex-wrap gap-x-1 gap-y-2 border-b border-steel/20"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(active + 1);
          else if (e.key === "ArrowLeft") go(active - 1);
          else if (e.key === "Home") go(0);
          else if (e.key === "End") go(items.length - 1);
          else return;
          e.preventDefault();
        }}
      >
        {items.map((it, i) => {
          const on = i === active;
          return (
            <button
              key={it.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              id={`${uid}-tab-${it.id}`}
              role="tab"
              type="button"
              aria-selected={on}
              aria-controls={`${uid}-panel`}
              tabIndex={on ? 0 : -1}
              onClick={() => setActive(i)}
              className={`relative -mb-px px-4 py-3 text-sm transition-colors sm:text-base ${on ? "text-mist" : "text-steel hover:text-mist"}`}
            >
              {it.tab}
              <span aria-hidden="true" className={`absolute inset-x-3 bottom-0 h-px transition-colors ${on ? "bg-live" : "bg-transparent"}`} />
            </button>
          );
        })}
      </div>

      <div
        id={`${uid}-panel`}
        role="tabpanel"
        aria-labelledby={`${uid}-tab-${c.id}`}
        tabIndex={0}
        key={c.id}
        className="grid animate-[cue-text_500ms_ease-out] gap-10 pt-10 lg:grid-cols-[1fr_minmax(0,24rem)] lg:gap-16"
      >
        <div>
          <p className="text-sm text-steel tabular-nums">Capability {String(active + 1).padStart(2, "0")}</p>
          <h3 className="mt-2 text-3xl font-semibold tracking-display sm:text-5xl">{c.title}</h3>
          <p className="mt-4 max-w-[58ch] text-lg text-mist/90">{c.summary}</p>
          <ul className="mt-8 divide-y divide-steel/15 border-y border-steel/15">
            {c.deliverables.map((d) => (
              <li key={d} className="flex gap-4 py-3 text-steel">
                <span aria-hidden="true" className="mt-[0.7em] block h-px w-4 shrink-0 bg-live/80" />
                {d}
              </li>
            ))}
          </ul>
        </div>

        {c.extra?.kind === "integration" ? (
          <div className="self-start border-t border-steel/25 pt-4">
            <p className="text-sm text-steel">{c.extra.title}</p>
            <ul className="mt-4 space-y-3">
              {c.extra.systems.map((s) => (
                <li key={s} className="flex items-center gap-3">
                  <span className="w-36 shrink-0 text-mist">{s}</span>
                  <span aria-hidden="true" className="relative block h-px flex-1 overflow-hidden bg-steel/30">
                    <span className="absolute inset-y-0 left-0 w-1/3 animate-[flow_2.4s_linear_infinite] bg-live" />
                  </span>
                  <span className="shrink-0 text-steel">{c.extra?.kind === "integration" ? c.extra.hub : ""}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-steel">Each system stays in place; Vixonix connects it.</p>
          </div>
        ) : c.extra?.kind === "roadmap" ? (
          <div className="self-start border-t border-steel/25 pt-4">
            <p className="text-sm text-steel">{c.extra.title}</p>
            {/* A real sequence, so it is numbered (CLAUDE.md 3). */}
            <ol className="mt-4 space-y-4">
              {c.extra.steps.map((s, i) => (
                <li key={s.title} className="grid grid-cols-[1.5rem_1fr] gap-3">
                  <span className="text-sm text-steel tabular-nums">{i + 1}.</span>
                  <span>
                    <span className="block text-sm text-steel">{s.when}</span>
                    <span className="block text-mist">{s.title}</span>
                    <span className="mt-0.5 block text-sm text-steel">{s.body}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <div aria-hidden="true" className="hidden lg:block" />
        )}
      </div>
    </div>
  );
}
