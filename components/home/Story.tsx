"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { flags } from "@/content/flags";
import { hero } from "@/content/hero";
import { architecture, heroStats, outro, zoneStories, zonesIntro } from "@/content/story";
import { site } from "@/content/site";
import { ButtonLink } from "@/components/layout/Button";
import { Logo } from "@/components/layout/Logo";
import { Wipe } from "@/components/fx/Wipe";
import { Callouts, type CalloutItem } from "@/components/hud/Callouts";
import { landmarks } from "@/lib/city";
import { TEXT_EPS, stops } from "@/lib/tour";
import { frame, useStore } from "@/lib/store";
import { useStepper } from "./useStepper";
import { StoryIndicator } from "./StoryIndicator";
import { StaticStory } from "./StaticStory";

/** The home page: a 3D story on live tiers, a complete HTML page on the low tier. */
export function HomeStory() {
  const tier = useStore((s) => s.tier);
  if (tier === "low") return <StaticStory />;
  if (!tier) return null;
  return <LiveStory />;
}

type View = { index: number; on: boolean };

function LiveStory() {
  const setSceneVisible = useStore((s) => s.setSceneVisible);
  const { goTo, step } = useStepper();
  const [view, setView] = useState<View>({ index: 0, on: true });

  // The story owns the viewport: no page scroll, the stepper moves between stops.
  useEffect(() => {
    document.documentElement.classList.add("story-lock");
    setSceneVisible("story", true);
    return () => {
      document.documentElement.classList.remove("story-lock");
      setSceneVisible("story", false);
    };
  }, [setSceneVisible]);

  // Text follows the eased camera, so it never arrives before the scene does.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const pos = frame.storyEased;
      const index = Math.round(pos);
      const on = Math.abs(pos - index) < TEXT_EPS;
      setView((v) => (v.index === index && v.on === on ? v : { index, on }));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const id = stops[view.index].id;
  const callouts = useMemo<CalloutItem[]>(() => {
    const list: CalloutItem[] = [];
    zoneStories.forEach((z, k) => {
      // Overview: the four landmark buildings.
      list.push({ id: `ov-${k}`, anchor: `t${landmarks[k]}`, title: z.name, body: z.tagline, on: view.on && id === "zones", wideOnly: true });
      // Zone stop: name the building the camera is looking at.
      list.push({ id: `zl-${k}`, anchor: `t${landmarks[k]}`, title: z.name, on: view.on && id === z.slug });
      // Architecture: what each zone runs.
      list.push({
        id: `ar-${k}`,
        anchor: `t${landmarks[k]}`,
        title: z.name,
        body: z.role,
        items: z.modules,
        on: view.on && id === "platform",
        wideOnly: true,
      });
    });
    return list;
  }, [view.on, id]);

  return (
    <section aria-label="Vixonix home" className="relative h-[100svh]">
      <a
        href="#hero"
        className="absolute left-4 top-20 z-30 rounded-[3px] px-2 py-1 text-sm text-steel underline decoration-steel/40 underline-offset-4 transition-opacity hover:text-mist sm:left-8"
        style={{ opacity: view.index === 0 ? 1 : 0, pointerEvents: view.index === 0 ? "auto" : "none" }}
        tabIndex={view.index === 0 ? 0 : -1}
        onClick={(e) => {
          e.preventDefault();
          goTo(1, true);
        }}
      >
        {hero.skipLabel}
      </a>

      <Callouts items={callouts} spread />

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30">
        {stops.map((s, i) => {
          const active = i === view.index;
          return (
            <article
              key={s.id}
              id={s.id}
              aria-label={s.label}
              // Keyboard and screen reader users move through the story by focus.
              onFocus={() => {
                if (i !== view.index) goTo(i, true);
              }}
              className={active ? "relative" : "sr-only"}
              data-on={active && view.on ? "true" : "false"}
              inert={active ? !view.on : undefined}
            >
              <StopContent id={s.id} on={active && view.on} />
            </article>
          );
        })}
      </div>

      <StoryIndicator onJump={(k) => goTo(k)} onStep={step} />
    </section>
  );
}

/**
 * Text sits on a pane of smoked glass, so it stays readable over the lit city behind it
 * (the scene now fills the frame out to the horizon).
 */
function Panel({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-3 pb-6 sm:px-8 sm:pb-12 lg:pr-48">
      <div
        className={`story-panel pointer-events-auto rounded-[4px] border border-steel/15 bg-night/60 p-5 backdrop-blur-md sm:p-8 ${wide ? "max-w-[46rem]" : "max-w-[38rem]"}`}
      >
        {children}
      </div>
    </div>
  );
}

const linkClass = "text-mist underline decoration-steel/50 underline-offset-4 hover:decoration-mist";

function StopContent({ id, on }: { id: string; on: boolean }) {
  if (id === "intro") {
    return <ScrollCue on={on} />;
  }

  if (id === "hero") {
    const stats = heroStats.filter((s) => !s.confirm || flags.showUnconfirmedStats);
    return (
      <Panel wide>
        <h1 id="hero-heading" className="text-[2.3rem] font-semibold leading-[0.98] tracking-display sm:text-6xl lg:text-[4.4rem]">
          <Wipe on={on} as="span">Connect your data.</Wipe>
          <Wipe on={on} delay={140} as="span">Decide with AI.</Wipe>
          <Wipe on={on} delay={280} as="span">Get the work done.</Wipe>
        </h1>
        <Wipe on={on} delay={480} as="p" className="mt-5 max-w-[60ch] text-base text-steel sm:text-lg">
          {hero.subheadline}
        </Wipe>
        <Wipe on={on} delay={640} className="mt-7">
          <div className="flex flex-col gap-3 sm:flex-row">
            <ButtonLink href={hero.primary.href}>{hero.primary.label}</ButtonLink>
            <ButtonLink href={hero.secondary.href} variant="secondary">
              {hero.secondary.label}
            </ButtonLink>
          </div>
        </Wipe>
        <dl className="mt-8 flex gap-10 border-t border-steel/20 pt-5">
          {stats.map((s, i) => (
            <Wipe key={s.label} on={on} delay={780 + i * 90}>
              <dt className="sr-only">{s.label}</dt>
              <dd className="text-3xl font-semibold tracking-display tabular-nums sm:text-4xl">{s.value}</dd>
              <dd aria-hidden="true" className="mt-1 text-sm text-steel">{s.label}</dd>
            </Wipe>
          ))}
        </dl>
      </Panel>
    );
  }

  if (id === "zones") {
    return (
      <Panel>
        <Wipe on={on} as="h2" className="text-[2.3rem] font-semibold leading-[1] tracking-display sm:text-6xl">
          {zonesIntro.title}
        </Wipe>
        <Wipe on={on} delay={250} as="p" className="mt-5 max-w-[52ch] text-steel sm:text-lg">
          {zonesIntro.body}
        </Wipe>
      </Panel>
    );
  }

  const z = zoneStories.findIndex((x) => x.slug === id);
  if (z >= 0) {
    const zone = zoneStories[z];
    return (
      <Panel>
        <Wipe on={on} as="p" className="text-sm text-steel">
          Zone {z + 1} of 4
        </Wipe>
        <Wipe on={on} delay={100} as="h2" className="mt-2 text-[3rem] font-semibold leading-[0.95] tracking-display sm:text-8xl">
          {zone.name}
        </Wipe>
        <Wipe on={on} delay={260} as="p" className="mt-4 text-xl text-mist sm:text-2xl">
          {zone.tagline}
        </Wipe>
        <Wipe on={on} delay={380} as="p" className="mt-3 max-w-[48ch] text-steel sm:text-lg">
          {zone.line}
        </Wipe>
        <Wipe on={on} delay={520} className="mt-6">
          <Link href={zone.href} className={linkClass}>
            {zone.cta}
          </Link>
        </Wipe>
      </Panel>
    );
  }

  if (id === "platform") {
    return (
      <Panel>
        <Wipe on={on} as="h2" className="text-[2.3rem] font-semibold leading-[1] tracking-display sm:text-6xl">
          {architecture.title}
        </Wipe>
        <Wipe on={on} delay={250} as="p" className="mt-5 max-w-[52ch] text-steel sm:text-lg">
          {architecture.body}
        </Wipe>
        {/* On phones the scene is too small for four labels, so the map is listed here. */}
        <Wipe on={on} delay={400} className="mt-5 md:hidden">
          <ul className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            {zoneStories.map((zs) => (
              <li key={zs.slug}>
                <span className="text-mist">{zs.name}</span>
                <span className="block text-steel">{zs.modules.join(", ")}</span>
              </li>
            ))}
          </ul>
        </Wipe>
        <ul className="sr-only">
          {zoneStories.map((zs) => (
            <li key={zs.slug}>
              {zs.name}: {zs.role}. Runs {zs.modules.join(" and ")}.
            </li>
          ))}
        </ul>
      </Panel>
    );
  }

  // Get started: the end of the page is one composed frame, with the footer built in.
  return (
    <div className="mx-auto flex min-h-[100svh] w-full max-w-[1440px] flex-col justify-end px-3 pb-6 pt-28 sm:px-8 sm:pb-10 lg:pr-48">
      <div className="story-panel pointer-events-auto rounded-[4px] border border-steel/15 bg-night/70 p-5 backdrop-blur-md sm:p-8">
      <div className="max-w-[44rem]">
        <Wipe on={on} as="h2" className="text-[2.8rem] font-semibold leading-[0.95] tracking-display sm:text-8xl">
          {outro.title}
        </Wipe>
        <Wipe on={on} delay={250} as="p" className="mt-5 text-lg text-steel sm:text-xl">
          {outro.body}
        </Wipe>
        <Wipe on={on} delay={330} as="p" className="mt-3 text-steel">
          Or see <Link href="/zones#journey" className={linkClass}>the 100-day journey</Link> and{" "}
          <Link href="/partners" className={linkClass}>our partners</Link>.
        </Wipe>
        <Wipe on={on} delay={400} className="mt-8">
          <div className="flex flex-col gap-3 sm:flex-row">
            <ButtonLink href={outro.primary.href}>{outro.primary.label}</ButtonLink>
            <ButtonLink href={outro.secondary.href} variant="secondary">
              {outro.secondary.label}
            </ButtonLink>
          </div>
        </Wipe>
      </div>
      <footer className="pointer-events-auto mt-10 grid gap-8 border-t border-steel/20 pt-6 text-sm text-steel sm:mt-20 md:grid-cols-[1.3fr_repeat(3,1fr)]">
        <Wipe on={on} delay={550}>
          <Logo className="text-mist" />
          <a href={`mailto:${site.email}`} className="mt-4 block text-base text-mist underline decoration-steel/50 underline-offset-4">
            {site.email}
          </a>
          <p className="mt-1">{site.city}</p>
        </Wipe>
        {site.footerNav.map((g, gi) => (
          <Wipe key={g.heading} on={on} delay={620 + gi * 70} className="hidden md:block">
            <nav aria-label={g.heading}>
              <h2 className="text-steel">{g.heading}</h2>
              <ul className="mt-2 space-y-1">
                {g.items.map((it) => (
                  <li key={it.href}>
                    <Link href={it.href} className="text-mist/85 hover:text-mist">
                      {it.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </Wipe>
        ))}
        <Wipe on={on} delay={850} as="p" className="md:col-span-4">
          © {site.legalName}
        </Wipe>
      </footer>
      </div>
    </div>
  );
}

function ScrollCue({ on }: { on: boolean }) {
  return (
    <div
      aria-hidden="true"
      data-hide-during-intro
      className="pointer-events-none mb-10 flex flex-col items-center gap-3 transition-opacity duration-700"
      style={{ opacity: on ? 1 : 0 }}
    >
      <span className="text-sm text-steel">Scroll to begin</span>
      <span className="relative block h-10 w-px overflow-hidden bg-steel/25">
        <span className="absolute inset-x-0 top-0 h-4 animate-[cue_1.8s_ease-in-out_infinite] bg-mist" />
      </span>
    </div>
  );
}
