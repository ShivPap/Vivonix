"use client";

import { useState } from "react";
import { flags } from "@/content/flags";
import type { Industry } from "@/content/company";

/**
 * Velogic's industries view: filter by industry (or see all), each with its use cases.
 * Filter buttons are real buttons with aria-pressed, so they work by keyboard and screen reader.
 */
export function IndustryFilter({ industries }: { industries: Industry[] }) {
  const [only, setOnly] = useState<string | null>(null);
  const shown = only ? industries.filter((i) => i.name === only) : industries;
  const chip = (on: boolean) =>
    `rounded-[3px] border px-3.5 py-2 text-sm transition-colors ${on ? "border-mist/80 bg-depth/80 text-mist" : "border-steel/30 text-steel hover:border-steel/70 hover:text-mist"}`;

  return (
    <div className="story-text">
      <div role="group" aria-label="Filter by industry" className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={only === null} onClick={() => setOnly(null)} className={chip(only === null)}>
          All
        </button>
        {industries.map((i) => (
          <button key={i.name} type="button" aria-pressed={only === i.name} onClick={() => setOnly(i.name)} className={chip(only === i.name)}>
            {i.name}
          </button>
        ))}
      </div>

      <p className="sr-only" aria-live="polite">
        {only ? `Showing ${only}` : "Showing all industries"}
      </p>

      <div key={only ?? "all"} className="mt-12 animate-[cue-text_500ms_ease-out] space-y-14">
        {shown.map((ind) => (
          <section key={ind.name} aria-labelledby={`ind-${ind.name}`} className="grid gap-6 lg:grid-cols-[17rem_1fr] lg:gap-12">
            <h2 id={`ind-${ind.name}`} className="min-w-0 text-2xl font-semibold tracking-display text-mist [overflow-wrap:break-word] [hyphens:auto] sm:text-3xl lg:text-[1.75rem]">
              {ind.name}
            </h2>
            <dl className="grid gap-x-10 gap-y-8 md:grid-cols-3">
              {ind.cases.map((c) => (
                <div key={c.title} className="border-t border-steel/25 pt-4">
                  <dt className="text-lg leading-snug text-mist">{c.title}</dt>
                  <dd className="mt-2 text-steel">{c.body}</dd>
                  {flags.showUnconfirmedStats ? <dd className="mt-3 text-mist">{c.stat}</dd> : null}
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </div>
  );
}
