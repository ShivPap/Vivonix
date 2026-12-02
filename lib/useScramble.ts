"use client";

import { useEffect, useState } from "react";

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const GLYPHS ="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789/\\<>=+";

/**
 * Decodes text character by character into place (CLAUDE.md 6.6, DOM version).
 * Returns the string to render visually; the real text stays in the DOM for assistive tech.
 */
export function useScramble(text: string, active: boolean, duration = 900) {
  const [frameText, setFrameText] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!active || reducedMotion()) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.max(0, (now - t0) / duration);
      let s = "";
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        // Each character settles at its own moment, left to right with jitter.
        const settleAt = (i / text.length) * 0.75 + (((i * 7919) % 13) / 13) * 0.2;
        if (ch === " " || t >= settleAt + 0.05) s += ch;
        else if (t >= settleAt - 0.25) s += GLYPHS[(Math.floor(now / 45) + i * 31) % GLYPHS.length];
        else s += " ";
      }
      if (t < 1.05) {
        setFrameText(s);
        raf = requestAnimationFrame(tick);
      } else {
        setFrameText(null);
        setFinished(true);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      setFrameText(null);
      setFinished(false);
    };
  }, [text, active, duration]);

  if (!active) return "";
  if (frameText !== null) return frameText;
  return finished || reducedMotion() ? text : " ";
}
