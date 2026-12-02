import { stubPages } from "@/content/pages";

/** Readable placeholder for routes built in later steps. */
export function StubPage({ id }: { id: keyof typeof stubPages }) {
  const page = stubPages[id];
  return (
    <section className="mx-auto flex min-h-[80vh] max-w-[1440px] flex-col justify-end px-4 pb-24 pt-40 sm:px-8">
      <h1 className="max-w-4xl text-5xl font-semibold leading-[0.98] tracking-display sm:text-7xl">
        {page.title}
      </h1>
      <p className="mt-8 max-w-[62ch] text-lg text-steel sm:text-xl">{page.intro}</p>
    </section>
  );
}
