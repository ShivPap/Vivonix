import type { Metadata } from "next";
import { industriesPage } from "@/content/company";
import { Reveal } from "@/components/fx/Reveal";
import { IndustryFilter } from "@/components/inner/IndustryFilter";
import { NextStep, PageHead, innerWrap } from "@/components/inner/Inner";

export const metadata: Metadata = { title: "Industries", description: industriesPage.intro };

export default function Page() {
  return (
    <div className={innerWrap}>
      <PageHead kicker="Where Vixonix delivers" title={industriesPage.heading} intro={industriesPage.intro} />
      <section className="border-t border-steel/15 py-16 sm:py-20" aria-label="Industries and use cases">
        <Reveal>
          <IndustryFilter industries={industriesPage.industries} />
        </Reveal>
        <Reveal as="p" className="story-text mt-14 text-steel">
          {industriesPage.also}
        </Reveal>
      </section>
      <NextStep text="Working in another industry?" href="/contact" label="Tell us about it" />
    </div>
  );
}
