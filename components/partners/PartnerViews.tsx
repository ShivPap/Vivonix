import Link from "next/link";
import { partnerPages, partnersOverview, type PartnerPage } from "@/content/partnerPages";
import { ButtonLink } from "@/components/layout/Button";
import { FormScene, FormSection } from "@/components/fx/FormSections";
import { Reveal } from "@/components/fx/Reveal";

const wrap = "mx-auto w-full max-w-[1440px] px-4 sm:px-8";
const col = "story-text max-w-[40rem]";
const link = "text-mist underline decoration-steel/50 underline-offset-4 hover:decoration-mist";
/** Each section holds the screen long enough for its particle form to settle. */
const tall = "flex min-h-[78svh] flex-col justify-center py-24";

/** /partners: the partnership, then one panel per partner leading to its own page. */
export function PartnersOverview() {
  const o = partnersOverview;
  return (
    <div className={wrap}>
      <FormScene initial="mark" />

      <FormSection form="mark" className="flex min-h-[100svh] flex-col justify-end pb-24 pt-40">
        <div className={col}>
          <Reveal as="h1" className="text-[3rem] font-semibold leading-[0.95] tracking-display sm:text-8xl">
            {o.title}
          </Reveal>
          <Reveal as="p" delay={200} className="mt-6 text-lg text-steel sm:text-xl">
            {o.intro}
          </Reveal>
        </div>
      </FormSection>

      <section aria-labelledby="equation">
        <h2 id="equation" className="sr-only">
          {o.equationTitle}
        </h2>
        {o.equation.map((e, i) => (
          <FormSection key={e.name} form={e.form} className={tall}>
            <div className={col}>
              <Reveal as="p" className="text-sm text-steel">
                {i === 0 ? o.equationTitle : "plus"}
              </Reveal>
              <Reveal as="p" delay={120} className="mt-2 text-[3rem] font-semibold leading-[0.95] tracking-display sm:text-7xl">
                {e.name}
              </Reveal>
              <Reveal as="p" delay={260} className="mt-4 text-xl text-mist/90">
                {e.role}
              </Reveal>
              {i === o.equation.length - 1 ? (
                <Reveal as="p" delay={400} className="mt-8 text-steel sm:text-lg">
                  {o.together}
                </Reveal>
              ) : null}
            </div>
          </FormSection>
        ))}
      </section>

      <FormSection form="mongodb" className={tall}>
        <div className={col}>
          <Reveal as="h2" className="text-4xl font-semibold tracking-display sm:text-5xl">
            {o.liveData.title}
          </Reveal>
          <Reveal as="p" delay={180} className="mt-5 text-steel sm:text-lg">
            {o.liveData.body}
          </Reveal>
        </div>
      </FormSection>

      {(["palantir", "servicenow"] as const).map((slug) => {
        const p = partnerPages[slug];
        return (
          <FormSection key={slug} form={p.form} className={tall}>
            <div className={col}>
              <Reveal as="p" className="text-sm text-steel">
                {p.role}
              </Reveal>
              <Reveal as="h2" delay={100} className="mt-2 text-[2.8rem] font-semibold leading-[0.95] tracking-display sm:text-7xl">
                {p.name}
              </Reveal>
              <Reveal as="p" delay={240} className="mt-5 text-mist/90 sm:text-lg">
                {p.summary}
              </Reveal>
              <ul className="mt-6 space-y-2 text-steel">
                {p.capabilities.map((c, k) => (
                  <li key={c.title}>
                    <Reveal delay={320 + k * 70}>
                      <span className="text-mist">{c.title}.</span> {c.body}
                    </Reveal>
                  </li>
                ))}
              </ul>
              <Reveal as="p" delay={640} className="mt-6 text-sm text-steel">
                Powers {p.powers.map((pw, k) => (
                  <span key={pw.zone}>
                    {k > 0 ? " and " : ""}
                    <Link href={pw.href} className={link}>
                      {pw.zone}
                    </Link>{" "}
                    ({pw.what.toLowerCase()})
                  </span>
                ))}
                .
              </Reveal>
              <Reveal delay={720} className="mt-8">
                <ButtonLink href={`/partners/${slug}`} variant="secondary">
                  {`Vixonix and ${p.name}`}
                </ButtonLink>
              </Reveal>
            </div>
          </FormSection>
        );
      })}

      <Closing />
    </div>
  );
}

/** /partners/palantir and /partners/servicenow. */
export function PartnerDetail({ page }: { page: PartnerPage }) {
  const other = page.slug === "palantir" ? partnerPages.servicenow : partnerPages.palantir;
  return (
    <div className={wrap}>
      <FormScene initial={page.form} />

      <FormSection form={page.form} className="flex min-h-[100svh] flex-col justify-end pb-24 pt-40">
        <div className={col}>
          <Reveal as="p" className="text-sm text-steel">
            <Link href="/partners" className={link}>
              Partners
            </Link>
          </Reveal>
          <Reveal as="h1" delay={100} className="mt-3 text-[3.2rem] font-semibold leading-[0.95] tracking-display sm:text-8xl">
            {page.name}
          </Reveal>
          <Reveal as="p" delay={240} className="mt-4 text-xl text-mist/90">
            {page.role}
          </Reveal>
          <Reveal as="p" delay={360} className="mt-5 text-steel sm:text-lg">
            {page.summary}
          </Reveal>
        </div>
      </FormSection>

      <section aria-labelledby="what-we-build">
        <h2 id="what-we-build" className="sr-only">
          What we build
        </h2>
        {page.capabilities.map((c, i) => (
          <FormSection key={c.title} form={c.form} className={tall}>
            <div className={col}>
              <Reveal as="p" className="text-sm text-steel">
                What we build, {i + 1} of {page.capabilities.length}
              </Reveal>
              <Reveal as="h3" delay={100} className="mt-2 text-4xl font-semibold tracking-display sm:text-6xl">
                {c.title}
              </Reveal>
              <Reveal as="p" delay={240} className="mt-4 text-lg text-steel">
                {c.body}
              </Reveal>
            </div>
          </FormSection>
        ))}
      </section>

      <FormSection form="journey" wide className={tall}>
        <div className="story-text max-w-[46rem]">
          <Reveal as="h2" className="text-4xl font-semibold tracking-display sm:text-5xl">
            How we engage
          </Reveal>
          {/* A real sequence, so it is numbered (CLAUDE.md 3). */}
          <ol className="mt-8 grid gap-6 sm:grid-cols-2">
            {page.engage.map((s, i) => (
              <li key={s.title} className="border-t border-steel/30 pt-4">
                <Reveal delay={120 + i * 90}>
                  <p className="text-sm text-steel tabular-nums">{i + 1}.</p>
                  <p className="mt-1 text-xl text-mist">{s.title}</p>
                  <p className="mt-2 text-steel">{s.body}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </FormSection>

      <FormSection form={page.form} wide className={tall}>
        <div className="story-text max-w-[46rem]">
          <Reveal as="h2" className="text-4xl font-semibold tracking-display sm:text-5xl">
            Example solutions by industry
          </Reveal>
          <Reveal as="p" delay={120} className="mt-4 text-steel">
            The kind of work we build with {page.name}.
          </Reveal>
          <dl className="mt-8 divide-y divide-steel/20 border-y border-steel/20">
            {page.examples.map((ex, i) => (
              <div key={ex.industry} className="grid gap-1 py-4 sm:grid-cols-[12rem_1fr] sm:gap-6">
                <Reveal as="dt" delay={160 + i * 80} className="text-mist">
                  {ex.industry}
                </Reveal>
                <Reveal as="dd" delay={220 + i * 80} className="text-steel">
                  {ex.body}
                </Reveal>
              </div>
            ))}
          </dl>
          <Reveal as="p" delay={600} className="mt-6 text-sm text-steel">
            Powers {page.powers.map((pw, k) => (
              <span key={pw.zone}>
                {k > 0 ? " and " : ""}
                <Link href={pw.href} className={link}>
                  {pw.zone}
                </Link>{" "}
                ({pw.what.toLowerCase()})
              </span>
            ))}
            . See also{" "}
            <Link href={`/partners/${other.slug}`} className={link}>
              {other.name}
            </Link>
            .
          </Reveal>
        </div>
      </FormSection>

      <Closing />
    </div>
  );
}

function Closing() {
  return (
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
  );
}
