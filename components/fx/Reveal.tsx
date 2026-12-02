"use client";

import { useEffect, useRef, useState, type ElementType, type ReactNode } from "react";
import { Wipe } from "./Wipe";

/** A wipe that plays once, the first time its content scrolls into view. */
export function Reveal({
  delay = 0,
  as,
  className = "",
  id,
  children,
}: {
  delay?: number;
  as?: ElementType;
  className?: string;
  id?: string;
  children: ReactNode;
}) {
  const box = useRef<HTMLSpanElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = box.current?.parentElement;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setOn(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Wipe on={on} delay={delay} as={as} className={className} id={id}>
      <span ref={box} hidden />
      {children}
    </Wipe>
  );
}
