"use client";

import { useId, useState } from "react";
import { site } from "@/content/site";

/**
 * Consultation request. Where submissions go is still open with the client (CLAUDE.md 10,
 * item 7: a form service emailing info@vixonix.ca, or a CRM). Until then the form validates
 * here and hands the message to the visitor's own email app, addressed to info@vixonix.ca, so
 * nothing is lost and nothing is sent anywhere unexpected. Swap `deliver` once it's decided.
 */
const INTERESTS = [
  "Getting started",
  "IdeaForge",
  "AI Studio",
  "AI Foundry",
  "NeuralOrg",
  "Palantir",
  "ServiceNow",
  "Something else",
];

type Values = { name: string; email: string; company: string; role: string; interest: string; message: string };
type Errors = Partial<Record<keyof Values, string>>;

function validate(v: Values): Errors {
  const e: Errors = {};
  if (!v.name.trim()) e.name = "Please enter your name.";
  if (!v.email.trim()) e.email = "Please enter your work email.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = "That email address doesn't look right.";
  if (!v.company.trim()) e.company = "Please enter your company.";
  if (v.message.trim().length < 10) e.message = "A sentence or two about what you'd like to do helps us prepare.";
  return e;
}

function deliver(v: Values) {
  const subject = `Consultation request: ${v.company}`;
  const body = [
    `Name: ${v.name}`,
    `Email: ${v.email}`,
    `Company: ${v.company}`,
    v.role ? `Role: ${v.role}` : "",
    `Interested in: ${v.interest}`,
    "",
    v.message,
  ]
    .filter((l) => l !== "")
    .join("\n");
  window.location.href = `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

const field =
  "mt-2 w-full rounded-[3px] border border-steel/35 bg-depth/70 px-4 py-3 text-mist placeholder:text-steel/60 transition-colors focus:border-live focus:outline-none";

export function ContactForm() {
  const uid = useId();
  const [v, setV] = useState<Values>({ name: "", email: "", company: "", role: "", interest: INTERESTS[0], message: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState(false);
  const set = (k: keyof Values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setV((p) => ({ ...p, [k]: e.target.value }));

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const found = validate(v);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(`${uid}-${first}`)?.focus();
      return;
    }
    deliver(v);
    setSent(true);
  };

  if (sent) {
    return (
      <div role="status" className="border-t border-live/60 pt-6">
        <p className="text-2xl text-mist">Your email app should now be open with your message to {site.email}.</p>
        <p className="mt-3 text-steel">Send it from there and we&apos;ll be in touch.</p>
        <button type="button" onClick={() => setSent(false)} className="mt-6 text-mist underline decoration-steel/50 underline-offset-4">
          Edit the message
        </button>
      </div>
    );
  }

  const input = (k: keyof Values, label: string, opts: { type?: string; required?: boolean; autoComplete?: string } = {}) => (
    <div>
      <label htmlFor={`${uid}-${k}`} className="text-sm text-steel">
        {label}
        {opts.required ? <span aria-hidden="true"> *</span> : null}
      </label>
      <input
        id={`${uid}-${k}`}
        type={opts.type ?? "text"}
        value={v[k]}
        onChange={set(k)}
        autoComplete={opts.autoComplete}
        aria-required={opts.required}
        aria-invalid={!!errors[k]}
        aria-describedby={errors[k] ? `${uid}-${k}-error` : undefined}
        className={field}
      />
      {errors[k] ? (
        <p id={`${uid}-${k}-error`} className="mt-1.5 text-sm text-mist">
          {errors[k]}
        </p>
      ) : null}
    </div>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6 sm:grid-cols-2">
      {input("name", "Your name", { required: true, autoComplete: "name" })}
      {input("email", "Work email", { type: "email", required: true, autoComplete: "email" })}
      {input("company", "Company", { required: true, autoComplete: "organization" })}
      {input("role", "Your role", { autoComplete: "organization-title" })}
      <div className="sm:col-span-2">
        <label htmlFor={`${uid}-interest`} className="text-sm text-steel">
          What would you like to talk about?
        </label>
        <select id={`${uid}-interest`} value={v.interest} onChange={set("interest")} className={field}>
          {INTERESTS.map((i) => (
            <option key={i}>{i}</option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor={`${uid}-message`} className="text-sm text-steel">
          Where do your systems live, and what do you want them to do? <span aria-hidden="true">*</span>
        </label>
        <textarea
          id={`${uid}-message`}
          rows={5}
          value={v.message}
          onChange={set("message")}
          aria-required
          aria-invalid={!!errors.message}
          aria-describedby={errors.message ? `${uid}-message-error` : undefined}
          className={field}
        />
        {errors.message ? (
          <p id={`${uid}-message-error`} className="mt-1.5 text-sm text-mist">
            {errors.message}
          </p>
        ) : null}
      </div>
      <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-steel">* Required</p>
        <button
          type="submit"
          className="inline-flex h-12 items-center justify-center rounded-[3px] bg-mist px-6 font-medium text-night transition-colors hover:bg-white"
        >
          Request a consultation
        </button>
      </div>
    </form>
  );
}
