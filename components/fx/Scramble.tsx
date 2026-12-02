"use client";

import { useEffect, useRef, useState, type ElementType } from "react";
import { useScramble } from "@/lib/useScramble";

/**
 * Text that decodes into place (CLAUDE.md 6.6). The real text is always in the DOM for
 * search engines and screen readers; the scrambled layer is visual only.
 * - `active` controls it directly, or
 * - with `onView`, it decodes the first time it scrolls into view.
 */
export function Scramble({
  text,
  as: Tag = "span",
  className = "",
  active,
  onView = false,
  duration = 900,
  id,
}: {
  id?: string;
  text: string;
  as?: ElementType;
  className?: string;
  active?: boolean;
  onView?: boolean;
  duration?: number;
}) {
  const ref = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    if (!onView || !ref.current) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, [onView]);

  const on = active ?? (onView ? seen : true);
  const shown = useScramble(text, on, duration);

  return (
    <Tag ref={ref} id={id} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="relative block">
        <span className="invisible">{text}</span>
        <span className="absolute inset-0">{shown}</span>
      </span>
    </Tag>
  );
}
