import Link from "next/link";
import { architecture, journey, zoneStories, zonesIntro } from "@/content/story";
import { ButtonLink } from "@/components/layout/Button";
import { FormScene, FormSection } from "@/components/fx/FormSections";
import { Reveal } from "@/components/fx/Reveal";
import type { FormId } from "@/lib/forms";

const wrap = "mx-auto w-full max-w-[1440px] px-4 sm:px-8";
const col = "story-text max-w-[40rem]";
const tall = "flex min-h-[78svh] flex-col justify-center py-24";

/** /zones: the four zones, how they connect, and the 100-day journey through them. */
export function ZonesView() {
  return (
    <div className={wrap}>
      <FormScene initial="ideaforge" />

      <FormSection form="mark" className="flex min-h-[100svh] flex-col justify-end pb-24 pt-40">
        <div className={col}>
          <Reveal as="h1" className="text-[2.8rem] font-semibold leading-[0.95] tracking-display sm:text-7xl">
            {zonesIntro.title}
          </Reveal>
          <Reveal as="p" delay={200} className="mt-6 text-lg text-steel sm:text-xl">
            {zonesIntro.body}
          </Reveal>
        </div>
      </FormSection>

      {zoneStories.map((z, i) => (
        <FormSection key={z.slug} form={z.slug as FormId} className={tall}>
          <div className={col}>
            <Reveal as="p" className="text-sm text-steel">
              Zone {i + 1} of 4
            </Reveal>
            <Reveal as="h2" delay={100} className="mt-2 text-[3rem] font-semibold leading-[0.95] tracking-display sm:text-8xl">
              {z.name}
            </Reveal>
            <Reveal as="p" delay={240} className="mt-4 text-xl text-mist sm:text-2xl">
              {z.tagline}
            </Reveal>
            <Reveal as="p" delay={340} className="mt-3 text-steel sm:text-lg">
              {z.line}
            </Reveal>
            <Reveal as="p" delay={420} className="mt-3 text-sm text-steel">
              Runs {z.modules.join(" and ")}.
            </Reveal>
            <Reveal delay={520} className="mt-6">
              <Link href={z.href} className="text-mist underline decoration-steel/50 underline-offset-4 hover:decoration-mist">
                {z.cta}
              </Link>
            </Reveal>
          </div>
        </FormSection>
      ))}

      <FormSection form="neuralorg" className={tall}>
        <div className={col}>
          <Reveal as="h2" className="text-4xl font-semibold tracking-display sm:text-6xl">
            {architecture.title}
          </Reveal>
          <Reveal as="p" delay={180} className="mt-5 text-steel sm:text-lg">
            {architecture.body}
          </Reveal>
        </div>
      </FormSection>

      <FormSection form="journey" id="journey" wide className="flex min-h-[100svh] flex-col justify-center py-24">
        <div className="story-text max-w-[52rem]">
          <Reveal as="h2" className="text-[2.6rem] font-semibold leading-[1] tracking-display sm:text-6xl">
            {journey.title}
          </Reveal>
          <Reveal as="p" delay={160} className="mt-5 max-w-[56ch] text-steel sm:text-lg">
            {journey.body}
          </Reveal>
          {/* A real sequence, so it is numbered (CLAUDE.md 3). Vertical on phones. */}
          <ol className="mt-10 grid gap-6 md:grid-cols-5 md:gap-5">
            {journey.stages.map((s, i) => (
              <li key={s.days} className="border-t border-steel/30 pt-4">
                <Reveal delay={240 + i * 110}>
                  <p className="text-sm text-steel tabular-nums">
                    {i + 1}. {s.days}
                  </p>
                  <p className="mt-1 text-sm text-steel">{s.zone}</p>
                  <p className="mt-2 text-lg leading-snug text-mist">{s.title}</p>
                  <p className="mt-2 text-sm text-steel">{s.body}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </FormSection>

      <FormSection form="mark" className="flex min-h-[70svh] flex-col justify-center py-24">
        <div className={col}>
          <Reveal as="h2" className="text-4xl font-semibold tracking-display sm:text-6xl">
            Start with seven questions.
          </Reveal>
          <Reveal as="p" delay={160} className="mt-4 text-lg text-steel">
            7 questions. Instant personalized report. No call needed.
          </Reveal>
          <Reveal delay={300} className="mt-8">
            <div className="flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/assessment">Take the readiness assessment</ButtonLink>
              <ButtonLink href="/contact" variant="secondary">
                Book a consultation
              </ButtonLink>
            </div>
          </Reveal>
        </div>
      </FormSection>
    </div>
  );
}
