import type { Metadata } from "next";
import Link from "next/link";
import { servicesPage } from "@/content/company";
import { Reveal } from "@/components/fx/Reveal";
import { CapabilityTabs } from "@/components/inner/CapabilityTabs";
import { Band, NextStep, PageHead, innerLink, innerWrap } from "@/components/inner/Inner";

export const metadata: Metadata = { title: "Services", description: servicesPage.intro };

export default function Page() {
  const p = servicesPage.platform;
  return (
    <div className={innerWrap}>
      <PageHead kicker="What we deliver" title={servicesPage.heading} intro={servicesPage.intro} />

      <section className="border-t border-steel/15 py-16 sm:py-20" aria-label="Capability blocks">
        <Reveal>
          <CapabilityTabs items={servicesPage.capabilities} />
        </Reveal>
      </section>

      <Band id="platform-services" title={p.title} intro={p.intro}>
        <div className="grid gap-x-12 gap-y-10 sm:grid-cols-3">
          {p.groups.map((g, i) => (
            <div key={g.title} className="border-t border-steel/25 pt-4">
              <Reveal as="h3" delay={80 + i * 80} className="text-xl leading-snug text-mist">
                {g.href ? (
                  <Link href={g.href} className={innerLink}>
                    {g.title}
                  </Link>
                ) : (
                  g.title
                )}
              </Reveal>
              <ul className="mt-3 space-y-2 text-steel">
                {g.items.map((it, k) => (
                  <li key={it}>
                    <Reveal delay={140 + i * 80 + k * 50}>{it}</Reveal>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Band>

      <NextStep text="Not sure which block to start with?" href="/assessment" label="Take the readiness assessment" />
    </div>
  );
}
