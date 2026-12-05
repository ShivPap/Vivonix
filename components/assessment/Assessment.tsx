"use client";

import Link from "next/link";
import { useId, useMemo, useRef, useState } from "react";
import { assessment } from "@/content/assessment";
import { site } from "@/content/site";
import { scoreAssessment } from "@/lib/assessmentScore";

/**
 * The readiness assessment (CLAUDE.md 11): seven steps, one per screen, with a progress bar and
 * back/next controls, fully usable by keyboard. The report is scored in the browser and shown
 * straight away. Nothing is sent: the visitor can choose to email the report to Vixonix.
 */
const steps = assessment.steps;
const TOTAL = steps.length;

type Contact = { company: string; name: string; email: string; role: number };
type Choice = Record<string, number | undefined>;

const field =
  "mt-2 w-full rounded-[3px] border border-steel/35 bg-depth/70 px-4 py-3 text-mist transition-colors focus:border-live focus:outline-none";
const primary =
  "inline-flex h-12 items-center justify-center rounded-[3px] bg-mist px-6 font-medium text-night transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40";
const secondary =
  "inline-flex h-12 items-center justify-center rounded-[3px] border border-steel/50 px-6 text-mist transition-colors hover:border-mist";

export function Assessment() {
  const uid = useId();
  const [step, setStep] = useState(0);
  const [contact, setContact] = useState<Contact>({ company: "", name: "", email: "", role: -1 });
  const [choice, setChoice] = useState<Choice>({});
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  const current = steps[step];
  const focusHeading = () => requestAnimationFrame(() => heading.current?.focus());

  const validate = () => {
    if (current.id === "contact") {
      if (!contact.company.trim() || !contact.name.trim()) return "Please enter your company and your name.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim())) return "Please enter a valid work email.";
      if (contact.role < 0) return "Please choose your role.";
      return "";
    }
    return choice[current.id] === undefined ? "Please choose one option." : "";
  };

  const next = () => {
    const msg = validate();
    setError(msg);
    if (msg) return;
    if (step === TOTAL - 1) setDone(true);
    else setStep(step + 1);
    focusHeading();
  };
  const back = () => {
    setError("");
    if (done) setDone(false);
    else setStep(Math.max(0, step - 1));
    focusHeading();
  };

  const report = useMemo(
    () =>
      done
        ? scoreAssessment({
            organization: choice.organization ?? 0,
            stage: choice.stage ?? 0,
            data: choice.data ?? 0,
            legacy: choice.legacy ?? 0,
            goal: choice.goal ?? 0,
            barrier: choice.barrier ?? 0,
          })
        : null,
    [done, choice],
  );

  if (done && report) {
    const role = assessment.steps[0].role[contact.role] ?? "";
    const summary = [
      `AI readiness report for ${contact.company}`,
      `${contact.name}${role ? `, ${role}` : ""} (${contact.email})`,
      "",
      `Overall: ${report.overall}/100, ${report.level}`,
      ...report.measures.map((m) => `${m.label}: ${m.value}/100`),
      "",
      `Start with: ${report.zone.name}. ${report.because}`,
      `First stage: ${report.firstStage.days}, ${report.firstStage.title}`,
      "",
      `For your goal: ${report.goal}`,
      `For your biggest barrier: ${report.barrier}`,
      "",
      "Answers:",
      ...steps.slice(1).map((s) => `${s.title}: ${"options" in s ? s.options[choice[s.id] ?? 0] : ""}`),
    ].join("\n");
    const mail = `mailto:${site.email}?subject=${encodeURIComponent(`AI readiness report: ${contact.company}`)}&body=${encodeURIComponent(summary)}`;

    return (
      <section aria-labelledby={`${uid}-report`} className="story-text">
        <p className="text-sm text-steel">Your report, {contact.name.split(" ")[0]}</p>
        <h2 id={`${uid}-report`} ref={heading} tabIndex={-1} className="mt-2 text-4xl font-semibold tracking-display outline-none sm:text-6xl">
          {report.level}
        </h2>
        <p className="mt-3 text-xl text-mist">
          AI readiness for {contact.company}: <span className="tabular-nums">{report.overall}</span> out of 100.
        </p>

        <dl className="mt-10 grid gap-6 sm:grid-cols-3">
          {report.measures.map((m) => (
            <div key={m.label} className="border-t border-steel/25 pt-4">
              <dt className="text-steel">{m.label}</dt>
              <dd className="mt-2 text-3xl font-semibold tracking-display tabular-nums text-mist">{m.value}</dd>
              <dd aria-hidden="true" className="mt-3 h-[3px] bg-steel/20">
                <span className="block h-full bg-mist/80" style={{ width: `${m.value}%` }} />
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-12 grid gap-10 lg:grid-cols-2">
          <div className="border-t border-steel/25 pt-5">
            <p className="text-sm text-steel">Start with</p>
            <p className="mt-1 text-3xl font-semibold tracking-display text-mist">{report.zone.name}</p>
            <p className="mt-1 text-steel">{report.zone.tagline}</p>
            <p className="mt-4 text-mist/90">{report.because}</p>
            <Link href={`/zones/${report.zone.slug}`} className="mt-4 inline-block text-mist underline decoration-steel/50 underline-offset-4">
              Explore {report.zone.name}
            </Link>
          </div>
          <div className="border-t border-steel/25 pt-5">
            <p className="text-sm text-steel">Your first stage of the 100-day journey</p>
            <p className="mt-1 text-3xl font-semibold tracking-display text-mist">{report.firstStage.days}</p>
            <p className="mt-1 text-xl text-mist">{report.firstStage.title}</p>
            <p className="mt-3 text-steel">{report.firstStage.body}</p>
          </div>
          <div className="border-t border-steel/25 pt-5">
            <p className="text-sm text-steel">For your goal</p>
            <p className="mt-2 text-mist/90">{report.goal}</p>
          </div>
          <div className="border-t border-steel/25 pt-5">
            <p className="text-sm text-steel">For your biggest barrier</p>
            <p className="mt-2 text-mist/90">{report.barrier}</p>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 sm:flex-row">
          <Link href="/contact" className={primary}>
            Book a consultation
          </Link>
          <a href={mail} className={secondary}>
            Send this report to Vixonix
          </a>
          <button type="button" onClick={back} className="h-12 px-2 text-steel underline decoration-steel/40 underline-offset-4 hover:text-mist">
            Change my answers
          </button>
        </div>
      </section>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        next();
      }}
      noValidate
      className="story-text"
      aria-labelledby={`${uid}-q`}
    >
      {/* Progress: a real sequence, so it is numbered (CLAUDE.md 3). */}
      <div className="flex items-center gap-4">
        <p className="shrink-0 text-sm text-steel tabular-nums" aria-live="polite">
          Question {step + 1} of {TOTAL}
        </p>
        <div aria-hidden="true" className="flex flex-1 gap-1">
          {steps.map((s, i) => (
            <span key={s.id} className={`h-[3px] flex-1 transition-colors duration-500 ${i < step ? "bg-mist/70" : i === step ? "bg-live" : "bg-steel/25"}`} />
          ))}
        </div>
      </div>

      <h2 id={`${uid}-q`} ref={heading} tabIndex={-1} className="mt-8 text-3xl font-semibold tracking-display outline-none sm:text-5xl">
        {current.title}
      </h2>

      {current.id === "contact" ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          {(
            [
              ["company", "Company name", "organization", "text"],
              ["name", "Your name", "name", "text"],
              ["email", "Work email", "email", "email"],
            ] as const
          ).map(([k, label, ac, type]) => (
            <div key={k} className={k === "email" ? "sm:col-span-2" : ""}>
              <label htmlFor={`${uid}-${k}`} className="text-sm text-steel">
                {label}
              </label>
              <input
                id={`${uid}-${k}`}
                type={type}
                autoComplete={ac}
                value={contact[k]}
                onChange={(e) => setContact((c) => ({ ...c, [k]: e.target.value }))}
                className={field}
              />
            </div>
          ))}
          <fieldset className="sm:col-span-2">
            <legend className="text-sm text-steel">Your role</legend>
            <Options
              name={`${uid}-role`}
              options={assessment.steps[0].role}
              value={contact.role}
              onChange={(i) => setContact((c) => ({ ...c, role: i }))}
            />
          </fieldset>
        </div>
      ) : (
        <fieldset className="mt-8">
          <legend className="sr-only">{current.title}</legend>
          <Options
            name={`${uid}-${current.id}`}
            options={"options" in current ? current.options : []}
            value={choice[current.id] ?? -1}
            onChange={(i) => setChoice((c) => ({ ...c, [current.id]: i }))}
          />
        </fieldset>
      )}

      {error ? (
        <p role="alert" className="mt-5 text-mist">
          {error}
        </p>
      ) : null}

      <div className="mt-10 flex items-center justify-between gap-4">
        <button type="button" onClick={back} disabled={step === 0} className={`${secondary} disabled:invisible`}>
          Back
        </button>
        <button type="submit" className={primary}>
          {step === TOTAL - 1 ? "See my report" : "Next"}
        </button>
      </div>
    </form>
  );
}

/** Native radio buttons styled as rows: arrow keys move between them, Space or Enter picks. */
function Options({
  name,
  options,
  value,
  onChange,
}: {
  name: string;
  options: readonly string[];
  value: number;
  onChange: (i: number) => void;
}) {
  return (
    <div className="mt-3 grid gap-2 sm:grid-cols-2">
      {options.map((o, i) => {
        const [head, tail] = o.split(": ");
        const on = value === i;
        return (
          <label
            key={o}
            className={`flex cursor-pointer items-start gap-3 rounded-[3px] border px-4 py-3.5 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-live ${on ? "border-mist/80 bg-depth/80" : "border-steel/30 bg-depth/40 hover:border-steel/70"}`}
          >
            <input type="radio" name={name} value={o} aria-label={o.replace(": ", ", ")} checked={on} onChange={() => onChange(i)} className="sr-only" />
            <span aria-hidden="true" className={`mt-1.5 block h-2.5 w-2.5 shrink-0 rounded-full border ${on ? "border-live bg-live" : "border-steel"}`} />
            <span>
              <span className={`block ${on ? "text-mist" : "text-mist/85"}`}>{head}</span>
              {tail ? <span className="mt-0.5 block text-sm text-steel">{tail}</span> : null}
            </span>
          </label>
        );
      })}
    </div>
  );
}
