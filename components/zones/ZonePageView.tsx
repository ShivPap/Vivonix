import Link from "next/link";
import { flags } from "@/content/flags";
import { zonePages, type ZonePage } from "@/content/zonePages";
import { ButtonLink } from "@/components/layout/Button";
import { Reveal } from "@/components/fx/Reveal";
import { ZoneScene } from "@/components/fx/ZoneScene";

const wrap = "mx-auto w-full max-w-[1440px] px-4 sm:px-8";
const col = "story-text max-w-[40rem]";
const link = "text-mist underline decoration-steel/50 underline-offset-4 hover:decoration-mist";
/** Long enough for the scene to move with each section, without leaving empty screens. */
const tall = "flex min-h-[72svh] flex-col justify-center py-20";

/**
 * A zone page (CLAUDE.md 8), in the order of the original Velogic zone page: the zone's headline
 * and call to action, its capabilities, its journey or structure, then a compact close.
 * The zone's landmark from the home city stands to the right and tells the story with the scroll.
 */
export function ZonePageView({ page }: { page: ZonePage }) {
  let view = 0;
  const v = () => String(view++);

  return (
    <div className={wrap}>
      <ZoneScene zone={page.index} capabilities={page.capabilities.length} />

      <section data-view={v()} className="flex min-h-[100svh] flex-col justify-end pb-20 pt-40" aria-labelledby="zone-title">
        <div className={col}>
          <Reveal as="p" className="text-sm text-steel">
            <Link href="/zones" className={link}>
              All zones
            </Link>
            <span className="ml-3">Zone {page.index + 1} of 4</span>
          </Reveal>
          <Reveal as="h1" id="zone-title" delay={100} className="mt-3 text-[3.2rem] font-semibold leading-[0.95] tracking-display sm:text-8xl">
            {page.name}
          </Reveal>
          <Reveal as="p" delay={220} className="mt-4 text-2xl leading-tight text-mist sm:text-3xl">
            {page.headline}
          </Reveal>
          <Reveal as="p" delay={320} className="mt-2 text-steel">
            {page.tagline}
          </Reveal>
          <Reveal as="p" delay={420} className="mt-5 text-lg text-steel">
            {page.intro}
          </Reveal>
          <Reveal delay={540} className="mt-8">
            <ButtonLink href={page.cta.href}>{page.cta.label}</ButtonLink>
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="capabilities">
        <h2 id="capabilities" className="sr-only">
          {page.capabilitiesTitle}
        </h2>
        {page.capabilities.map((c, i) => (
          <section key={c.title} data-view={v()} className={tall}>
            <div className={col}>
              <Reveal as="p" className="text-sm text-steel">
                {page.capabilitiesTitle}, {i + 1} of {page.capabilities.length}
              </Reveal>
              <Reveal as="h3" delay={100} className="mt-2 text-4xl font-semibold tracking-display sm:text-6xl">
                {c.title}
              </Reveal>
              <Reveal as="p" delay={200} className="mt-4 text-xl leading-snug text-mist/90">
                {c.summary}
              </Reveal>
              <ul className="mt-5 grid gap-x-8 gap-y-2 text-steel sm:grid-cols-2">
                {c.items.map((it, k) => (
                  <li key={it}>
                    <Reveal delay={280 + k * 70}>
                      <span className="flex gap-3">
                        <span aria-hidden="true" className="mt-[0.7em] block h-px w-3 shrink-0 bg-steel" />
                        {it}
                      </span>
                    </Reveal>
                  </li>
                ))}
              </ul>
              {c.note ? (
                <Reveal as="p" delay={560} className="mt-5 text-mist/90">
                  {c.note}
                </Reveal>
              ) : null}
              {flags.showUnconfirmedStats && c.stat ? (
                <Reveal as="p" delay={620} className="mt-6 text-2xl font-semibold tracking-display text-mist">
                  {c.stat}
                </Reveal>
              ) : null}
            </div>
          </section>
        ))}
      </section>

      {page.sequence ? (
        <section data-view={v()} className={tall} aria-labelledby="sequence">
          <div className="story-text max-w-[46rem]">
            {page.sequence.intro ? (
              <Reveal as="p" className="text-sm text-steel">
                {page.sequence.intro}
              </Reveal>
            ) : null}
            <Reveal as="h2" id="sequence" delay={80} className="mt-2 text-4xl font-semibold tracking-display sm:text-5xl">
              {page.sequence.title}
            </Reveal>
            {/* A real sequence, so it is numbered (CLAUDE.md 3). */}
            <ol className={`mt-8 grid gap-6 ${page.sequence.steps.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
              {page.sequence.steps.map((s, i) => (
                <li key={s.title} className="border-t border-steel/30 pt-4">
                  <Reveal delay={200 + i * 100}>
                    <p className="text-sm text-steel tabular-nums">{i + 1}.</p>
                    <p className="mt-1 text-xl leading-snug text-mist">{s.title}</p>
                    <p className="mt-2 text-steel">{s.body}</p>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </section>
      ) : null}

      {page.comparison && flags.showUnconfirmedStats ? (
        <section data-view={v()} className={tall} aria-labelledby="comparison">
          <div className={col}>
            <Reveal as="h2" id="comparison" className="text-4xl font-semibold tracking-display sm:text-5xl">
              {page.comparison.title}
            </Reveal>
            <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-6">
              {page.comparison.rows.map((r, i) => (
                <Reveal key={r.label} delay={150 + i * 90}>
                  <dd className="text-4xl font-semibold tracking-display text-mist">{r.value}</dd>
                  <dt className="mt-1 text-steel">{r.label}</dt>
                </Reveal>
              ))}
            </dl>
          </div>
        </section>
      ) : null}

      {page.structure ? (
        <section data-view={v()} className={tall} aria-labelledby="structure">
          <div className="story-text max-w-[46rem]">
            {page.structure.intro ? (
              <Reveal as="p" className="text-sm text-steel">
                {page.structure.intro}
              </Reveal>
            ) : null}
            <Reveal as="h2" id="structure" delay={80} className="mt-2 text-4xl font-semibold tracking-display sm:text-5xl">
              {page.structure.title}
            </Reveal>
            <dl className={`mt-8 grid gap-6 ${page.structure.units.length === 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3"}`}>
              {page.structure.units.map((u, i) => (
                <div key={u.title} className="border-t border-steel/30 pt-4">
                  <Reveal as="dt" delay={150 + i * 90} className="text-xl leading-snug text-mist">
                    {u.title}
                  </Reveal>
                  <Reveal as="dd" delay={220 + i * 90} className="mt-2 text-steel">
                    {u.body}
                  </Reveal>
                </div>
              ))}
            </dl>
            {page.structure.note ? (
              <Reveal as="p" delay={500} className="mt-6 text-steel">
                {page.structure.note}
              </Reveal>
            ) : null}
          </div>
        </section>
      ) : null}

      <Close page={page} view={v()} />
    </div>
  );
}

/**
 * A compact close in the text column (the scene keeps the right side): the zone's next step,
 * the platforms behind it, and the four zones with this one marked.
 */
function Close({ page, view }: { page: ZonePage; view: string }) {
  return (
    <section data-view={view} className="border-t border-steel/15 py-16 sm:py-20" aria-label={`Next steps from ${page.name}`}>
      <div className="story-text grid max-w-[40rem] gap-10">
        <div>
          <Reveal as="p" className="text-2xl leading-snug text-mist sm:text-3xl">
            {page.headline}.
          </Reveal>
          <Reveal delay={120} className="mt-6">
            <ButtonLink href={page.cta.href}>{page.cta.label}</ButtonLink>
          </Reveal>
          {page.builtOn ? (
            <Reveal as="p" delay={220} className="mt-8 text-steel">
              Built on{" "}
              {page.builtOn.map((b, k) => (
                <span key={b.name}>
                  {k > 0 ? " and " : ""}
                  <Link href={b.href} className={link}>
                    {b.name}
                  </Link>{" "}
                  ({b.what})
                </span>
              ))}
              .
            </Reveal>
          ) : null}
        </div>
        <nav aria-label="The four zones">
          <Reveal as="p" className="text-sm text-steel">
            Every zone feeds the next
          </Reveal>
          <ol className="mt-4 divide-y divide-steel/15 border-y border-steel/15">
            {zonePages.map((z, i) => {
              const here = z.slug === page.slug;
              return (
                <li key={z.slug}>
                  <Reveal delay={100 + i * 70}>
                    <Link
                      href={`/zones/${z.slug}`}
                      aria-current={here ? "page" : undefined}
                      className="group flex items-baseline gap-4 py-3.5"
                    >
                      <span className="w-6 shrink-0 text-sm text-steel tabular-nums">{i + 1}.</span>
                      <span className={`text-xl transition-colors ${here ? "text-mist" : "text-mist/70 group-hover:text-mist"}`}>{z.name}</span>
                      <span className="hidden text-sm text-steel sm:inline">{z.tagline}</span>
                      <span
                        aria-hidden="true"
                        className={`ml-auto block h-px self-center transition-all duration-500 ${here ? "w-8 bg-live" : "w-3 bg-steel/50 group-hover:w-6 group-hover:bg-mist"}`}
                      />
                    </Link>
                  </Reveal>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>
    </section>
  );
}
