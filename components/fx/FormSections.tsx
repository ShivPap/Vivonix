"use client";

import { useEffect, useRef } from "react";
import type { FormId } from "@/lib/forms";
import { frame, useStore } from "@/lib/store";

/**
 * Registers the particle-form scene for an inner page and keeps it on screen.
 * Sections marked with data-form switch the form as they reach the middle of the viewport.
 */
export function FormScene({ initial }: { initial: FormId }) {
  const registerScene = useStore((s) => s.registerScene);
  const setSceneVisible = useStore((s) => s.setSceneVisible);
  useEffect(() => {
    frame.form = initial;
    const off = registerScene("forms");
    setSceneVisible("forms", true);

    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-form]"));
    const pick = () => {
      const mid = window.innerHeight * 0.5;
      let best = sections[0];
      let bestD = Infinity;
      for (const s of sections) {
        const r = s.getBoundingClientRect();
        const d = r.top <= mid && r.bottom >= mid ? 0 : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid));
        if (d < bestD) {
          bestD = d;
          best = s;
        }
      }
      if (best?.dataset.form) {
        frame.form = best.dataset.form;
        frame.formWide = best.dataset.wide === "true";
      }
    };
    pick();
    window.addEventListener("scroll", pick, { passive: true });
    window.addEventListener("resize", pick);
    return () => {
      window.removeEventListener("scroll", pick);
      window.removeEventListener("resize", pick);
      setSceneVisible("forms", false);
      off();
    };
  }, [initial, registerScene, setSceneVisible]);
  return null;
}

/** A page section that shows a particle form while it is in the middle of the screen. */
export function FormSection({
  form,
  children,
  className = "",
  id,
  wide = false,
}: {
  form: FormId;
  wide?: boolean;
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  return (
    <section ref={ref} id={id} data-form={form} data-wide={wide ? "true" : undefined} className={className}>
      {children}
    </section>
  );
}
