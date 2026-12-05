import Link from "next/link";
import { architecture, journey } from "@/content/story";
import { zonePages } from "@/content/zonePages";
import { Reveal } from "@/components/fx/Reveal";
import { ZoneScene } from "@/components/fx/ZoneScene";

const wrap = "mx-auto w-full max-w-[1440px] px-4 sm:px-8";
const col = "story-text max-w-[40rem]";
const tall = "flex min-h-[72svh] flex-col justify-center py-20";

/** Velogic's Zones page copy (its "Four collaboration zones" view). */
const intro = {
  title: "Where AI innovation comes together",
  body: "Each zone is designed for a different stage of your AI journey. Choose any zone to explore it fully.",
};
const zoneLines: Record<string, string> = {
  ideaforge: "Generate AI concepts, co-create prototypes, and build your AI innovation community.",
  "ai-studio": "The hands-on environment for training AI models, building data pipelines and deploying solutions.",
  "ai-foundry": "Joint development, MLOps, consulting and enterprise AI delivery at scale.",
  neuralorg: "The intelligent organizational nervous system connecting people, process, knowledge and AI.",
};

/**
 * /zones: the four zones (Velogic's Zones page), how they connect, and the 100-day journey.
 * The four zone sculptures from the home city stand together beside the text; the zone being
 * read is lit while the others step back.
 */
export function ZonesView() {
  let view = 0;
  const v = () => String(view++);
  return (
    <div className={wrap}>
      <ZoneScene zone={0} capabilities={4} scene="zones" />

      <section data-view={v()} className="flex min-h-[100svh] flex-col justify-end pb-20 pt-40" aria-labelledby="zones-title">
        <div className={col}>
          <Reveal as="p" className="text-sm text-steel">
            Four collaboration zones
          </Reveal>
          <Reveal as="h1" id="zones-title" delay={100} className="mt-3 text-[2.8rem] font-semibold leading-[0.98] tracking-display sm:text-7xl">
            {intro.title}
          </Reveal>
          <Reveal as="p" delay={240} className="mt-6 text-lg text-steel sm:text-xl">
            {intro.body}
          </Reveal>
        </div>
      </section>

      {zonePages.map((z, i) => (
        <section key={z.slug} data-view={v()} className={tall} aria-labelledby={`zone-${z.slug}`}>
          <div className={col}>
            <Reveal as="p" className="text-sm text-steel">
              Zone {i + 1} of 4
            </Reveal>
            <Reveal as="h2" id={`zone-${z.slug}`} delay={100} className="mt-2 text-[3rem] font-semibold leading-[0.95] tracking-display sm:text-7xl">
              {z.name}
            </Reveal>
            <Reveal as="p" delay={220} className="mt-4 text-xl text-mist sm:text-2xl">
              {z.tagline}
            </Reveal>
            <Reveal as="p" delay={320} className="mt-3 text-lg text-steel">
              {zoneLines[z.slug]}
            </Reveal>
            <Reveal delay={440} className="mt-6">
              <Link href={`/zones/${z.slug}`} className="text-mist underline decoration-steel/50 underline-offset-4 hover:decoration-mist">
                Enter {z.name}
              </Link>
            </Reveal>
          </div>
        </section>
      ))}

      <section data-view={v()} className={tall} aria-labelledby="connects">
        <div className={col}>
          <Reveal as="h2" id="connects" className="text-4xl font-semibold tracking-display sm:text-6xl">
            {architecture.title}
          </Reveal>
          <Reveal as="p" delay={180} className="mt-5 text-lg text-steel">
            {architecture.body}
          </Reveal>
        </div>
      </section>

      <section data-view={v()} id="journey" className="flex min-h-[90svh] flex-col justify-center py-20" aria-labelledby="journey-title">
        <div className={col}>
          <Reveal as="p" className="text-sm text-steel">
            The 100-day journey
          </Reveal>
          <Reveal as="h2" id="journey-title" delay={80} className="mt-2 text-[2.6rem] font-semibold leading-[1] tracking-display sm:text-6xl">
            {journey.title}
          </Reveal>
          <Reveal as="p" delay={180} className="mt-5 text-steel sm:text-lg">
            {journey.body}
          </Reveal>
          {/* A real sequence, so it is numbered (CLAUDE.md 3). Kept in the text column, so it
              never runs into the scene. */}
          <ol className="mt-8 divide-y divide-steel/15 border-y border-steel/15">
            {journey.stages.map((s, i) => (
              <li key={s.days} className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[8.5rem_1fr]">
                <Reveal delay={240 + i * 90}>
                  <p className="text-sm text-steel tabular-nums">
                    {i + 1}. {s.days}
                  </p>
                  <p className="text-sm text-steel">{s.zone}</p>
                </Reveal>
                <Reveal delay={300 + i * 90}>
                  <p className="text-lg leading-snug text-mist">{s.title}</p>
                  <p className="mt-1 text-steel">{s.body}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}
