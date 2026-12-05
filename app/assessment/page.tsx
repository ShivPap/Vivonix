import type { Metadata } from "next";
import { assessment } from "@/content/assessment";
import { Assessment } from "@/components/assessment/Assessment";
import { innerWrap } from "@/components/inner/Inner";
import { Reveal } from "@/components/fx/Reveal";

export const metadata: Metadata = { title: "AI readiness assessment", description: assessment.intro };

export default function Page() {
  return (
    <div className={innerWrap}>
      <section className="pb-24 pt-36 sm:pt-44" aria-labelledby="page-title">
        <div className="story-text max-w-[46rem]">
          <Reveal as="h1" id="page-title" className="text-[2.6rem] font-semibold leading-[0.98] tracking-display sm:text-7xl">
            {assessment.title}
          </Reveal>
          <Reveal as="p" delay={160} className="mt-5 text-lg text-steel sm:text-xl">
            {assessment.intro}
          </Reveal>
        </div>
        <div className="mt-14 max-w-[64rem]">
          <Assessment />
        </div>
      </section>
    </div>
  );
}
