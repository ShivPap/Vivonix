import { getGPUTier } from "detect-gpu";
import type { Tier } from "./store";

export type QualityResult = { tier: Tier; isMobile: boolean; reducedMotion: boolean };

function hasWebGL2() {
  try {
    const c = document.createElement("canvas");
    return !!c.getContext("webgl2");
  } catch {
    return false;
  }
}

/**
 * Picks a quality tier at load (CLAUDE.md 6.1).
 * `?quality=high|medium|low` overrides detection, for testing and client review.
 */
export async function detectQuality(): Promise<QualityResult> {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = window.matchMedia("(pointer: coarse)").matches;

  const override = new URLSearchParams(window.location.search).get("quality");
  if (override === "high" || override === "medium" || override === "low") {
    return { tier: override, isMobile: coarse, reducedMotion };
  }

  if (reducedMotion || !hasWebGL2()) {
    return { tier: "low", isMobile: coarse, reducedMotion };
  }

  try {
    // Benchmarks are self-hosted (copied from the package at install), so no third-party request.
    const gpu = await getGPUTier({ benchmarksURL: "/gpu-benchmarks" });
    const isMobile = gpu.isMobile ?? coarse;

    let tier: Tier;
    if (gpu.type === "BLOCKLISTED" || gpu.type === "WEBGL_UNSUPPORTED") tier = "low";
    else if (gpu.type === "FALLBACK") tier = "medium"; // Unknown GPU: start safe; the monitor can't step up, so don't start at low.
    else if (gpu.tier >= 3) tier = isMobile ? "medium" : "high";
    else if (gpu.tier === 2) tier = "medium";
    else tier = "low";

    return { tier, isMobile, reducedMotion };
  } catch {
    return { tier: "medium", isMobile: coarse, reducedMotion };
  }
}

/** Device pixel ratio caps (CLAUDE.md 6.8). */
export function dprFor(tier: Tier, isMobile: boolean): [number, number] {
  const cap = isMobile ? 1.5 : 2;
  if (tier === "high") return [1, cap];
  return [1, Math.min(cap, 1.25)];
}
