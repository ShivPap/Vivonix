import Link from "next/link";
import { Reveal } from "@/components/fx/Reveal";

/** Shared layout for the inner content pages (services, industries, about, contact). */
export const innerWrap = "mx-auto w-full max-w-[1440px] px-4 sm:px-8";
export const innerLink = "text-mist underline decoration-steel/50 underline-offset-4 hover:decoration-mist";

export function PageHead({ kicker, title, intro }: { kicker?: string; title: string; intro: string }) {
  return (
    <section className="flex min-h-[62svh] flex-col justify-end pb-16 pt-40" aria-labelledby="page-title">
      <div className="story-text max-w-[46rem]">
        {kicker ? (
          <Reveal as="p" className="text-sm text-steel">
            {kicker}
          </Reveal>
        ) : null}
        <Reveal as="h1" id="page-title" delay={80} className="mt-3 text-[3rem] font-semibold leading-[0.95] tracking-display sm:text-8xl">
          {title}
        </Reveal>
        <Reveal as="p" delay={220} className="mt-6 max-w-[60ch] text-lg text-steel sm:text-xl">
          {intro}
        </Reveal>
      </div>
    </section>
  );
}

/** A titled band of content: heading on the left, content on the right on wide screens. */
export function Band({
  id,
  title,
  intro,
  aside,
  children,
}: {
  id: string;
  title: string;
  intro?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-steel/15 py-16 sm:py-20" aria-labelledby={id}>
      <div className="story-text grid gap-10 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-20">
        <div>
          <Reveal as="h2" id={id} className="text-3xl font-semibold tracking-display sm:text-4xl">
            {title}
          </Reveal>
          {intro ? (
            <Reveal as="p" delay={120} className="mt-4 text-steel">
              {intro}
            </Reveal>
          ) : null}
          {aside ? (
            <Reveal delay={200} className="mt-5 text-sm text-steel">
              {aside}
            </Reveal>
          ) : null}
        </div>
        <div>{children}</div>
      </div>
    </section>
  );
}

/** The closing line of an inner page: a next step, kept short. */
export function NextStep({ text, href, label }: { text: string; href: string; label: string }) {
  return (
    <section className="border-t border-steel/15 py-16 sm:py-20">
      <div className="story-text flex flex-col gap-4 sm:flex-row sm:items-baseline sm:justify-between">
        <Reveal as="p" className="text-2xl leading-snug text-mist sm:text-3xl">
          {text}
        </Reveal>
        <Reveal delay={120}>
          <Link href={href} className={`${innerLink} text-lg`}>
            {label}
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
