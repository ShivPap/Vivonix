import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/content/site";
import { Reveal } from "@/components/fx/Reveal";
import { ContactForm } from "@/components/inner/ContactForm";
import { PageHead, innerLink, innerWrap } from "@/components/inner/Inner";

export const metadata: Metadata = {
  title: "Book a consultation",
  description: "Tell us where your systems live and what you want them to do.",
};

export default function Page() {
  return (
    <div className={innerWrap}>
      <PageHead title="Book a consultation" intro="Tell us where your systems live and what you want them to do." />
      <section className="border-t border-steel/15 py-16 sm:py-20" aria-label="Consultation request">
        <div className="story-text grid gap-12 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-20">
          <div className="space-y-8">
            <Reveal>
              <p className="text-sm text-steel">Email</p>
              <a href={`mailto:${site.email}`} className={`${innerLink} mt-1 inline-block text-xl`}>
                {site.email}
              </a>
            </Reveal>
            <Reveal delay={80}>
              <p className="text-sm text-steel">Office</p>
              <p className="mt-1 text-xl text-mist">{site.city}</p>
            </Reveal>
            <Reveal delay={160}>
              <p className="text-sm text-steel">Prefer to start on your own?</p>
              <Link href="/assessment" className={`${innerLink} mt-1 inline-block`}>
                Take the readiness assessment
              </Link>
              <p className="mt-1 text-sm text-steel">7 questions. Instant personalized report. No call needed.</p>
            </Reveal>
          </div>
          <Reveal delay={120} className="max-w-[46rem]">
            <ContactForm />
          </Reveal>
        </div>
      </section>
    </div>
  );
}
