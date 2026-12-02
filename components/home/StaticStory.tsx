import Link from "next/link";
import { flags } from "@/content/flags";
import { hero } from "@/content/hero";
import { architecture, heroStats, journey, outro, partners, zoneStories, zonesIntro } from "@/content/story";
import { ButtonLink } from "@/components/layout/Button";

/**
 * Low tier, no WebGL and reduced motion (CLAUDE.md 6.9): the same story as a complete,
 * readable page with native scrolling, in the Velogic order.
 */
export function StaticStory() {
  const stats = heroStats.filter((s) => !s.confirm || flags.showUnconfirmedStats);
  return (
    <>
      <section id="hero" aria-labelledby="hero-heading" className="relative flex min-h-[100svh] items-end overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/stills/hero.webp" alt="" className="absolute inset-0 h-full w-full object-cover object-[70%_50%]" />
        <div className="relative mx-auto w-full max-w-[1440px] px-4 pb-14 pt-32 sm:px-8 sm:pb-20">
          <div className="story-text max-w-[44rem]">
            <h1 id="hero-heading" className="text-[2.6rem] font-semibold leading-[0.98] tracking-display sm:text-6xl lg:text-[5.2rem]">
              {hero.headline}
            </h1>
            <p className="mt-6 max-w-[60ch] text-base text-steel sm:text-lg">{hero.subheadline}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href={hero.primary.href}>{hero.primary.label}</ButtonLink>
              <ButtonLink href={hero.secondary.href} variant="secondary">
                {hero.secondary.label}
              </ButtonLink>
            </div>
            <dl className="mt-10 flex gap-10 border-t border-steel/20 pt-5">
              {stats.map((s) => (
                <div key={s.label}>
                  <dd className="text-4xl font-semibold tracking-display">{s.value}</dd>
                  <dt className="mt-1 text-sm text-steel">{s.label}</dt>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section id="zones" className="mx-auto max-w-[1440px] px-4 py-24 sm:px-8">
        <h2 className="max-w-3xl text-4xl font-semibold leading-[1.02] tracking-display sm:text-6xl">{zonesIntro.title}</h2>
        <p className="mt-6 max-w-[62ch] text-lg text-steel">{zonesIntro.body}</p>
        <ul className="mt-14 divide-y divide-steel/20 border-y border-steel/20">
          {zoneStories.map((z) => (
            <li key={z.slug} className="grid gap-3 py-8 md:grid-cols-[14rem_1fr_auto] md:items-baseline md:gap-10">
              <h3 className="text-3xl font-semibold tracking-display">{z.name}</h3>
              <div>
                <p className="text-mist">{z.tagline}</p>
                <p className="mt-1 max-w-[60ch] text-steel">{z.line}</p>
              </div>
              <Link href={z.href} className="text-mist underline decoration-steel/50 underline-offset-4">
                {z.cta}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="platform" className="mx-auto max-w-[1440px] px-4 py-24 sm:px-8">
        <h2 className="text-4xl font-semibold tracking-display sm:text-6xl">{architecture.title}</h2>
        <p className="mt-6 max-w-[62ch] text-lg text-steel">{architecture.body}</p>
        <dl className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {zoneStories.map((z) => (
            <div key={z.slug} className="border-t border-steel/30 pt-4">
              <dt className="text-lg text-mist">{z.name}</dt>
              <dd className="text-steel">{z.role}</dd>
              <dd className="mt-2 text-mist/80">{z.modules.join(", ")}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="journey" className="mx-auto max-w-[1440px] px-4 py-24 sm:px-8">
        <h2 className="text-4xl font-semibold tracking-display sm:text-6xl">{journey.title}</h2>
        <p className="mt-6 max-w-[62ch] text-lg text-steel">{journey.body}</p>
        <ol className="mt-12 grid gap-8 md:grid-cols-5">
          {journey.stages.map((s, i) => (
            <li key={s.days} className="border-t border-steel/30 pt-5">
              <p className="text-sm text-steel">
                {i + 1}. {s.days}, {s.zone}
              </p>
              <p className="mt-2 text-lg text-mist">{s.title}</p>
              <p className="mt-2 text-steel">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="partners" className="mx-auto max-w-[1440px] px-4 py-24 sm:px-8">
        <h2 className="text-4xl font-semibold tracking-display sm:text-6xl">{partners.title}</h2>
        <p className="mt-6 max-w-[62ch] text-lg text-steel">{partners.body}</p>
        <p className="mt-8 flex flex-wrap gap-x-4 gap-y-2 text-xl">
          {partners.equation.map((e, k) => (
            <span key={e.name}>
              {k > 0 ? <span className="mr-4 text-steel">+</span> : null}
              <span className="text-mist">{e.name}</span> <span className="text-base text-steel">({e.role})</span>
            </span>
          ))}
        </p>
        <p className="mt-6 max-w-[62ch] text-steel">{partners.together}</p>
        <div className="mt-12 grid gap-12 md:grid-cols-2">
          {partners.list.map((p) => (
            <article key={p.name} className="border-t border-steel/30 pt-6">
              <h3 className="text-3xl font-semibold tracking-display">{p.name}</h3>
              <p className="mt-3 text-mist/90">{p.summary}</p>
              <ul className="mt-4 space-y-1.5 text-steel">
                {p.capabilities.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
              <p className="mt-4 text-sm text-steel">{p.powers}</p>
              <Link href={p.href} className="mt-4 inline-block text-mist underline decoration-steel/50 underline-offset-4">
                {p.name} at Vixonix
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section id="begin" className="mx-auto max-w-[1440px] px-4 py-24 sm:px-8">
        <h2 className="text-4xl font-semibold tracking-display sm:text-7xl">{outro.title}</h2>
        <p className="mt-5 text-lg text-steel">{outro.body}</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <ButtonLink href={outro.primary.href}>{outro.primary.label}</ButtonLink>
          <ButtonLink href={outro.secondary.href} variant="secondary">
            {outro.secondary.label}
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
