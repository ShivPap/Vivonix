"use client";

import { useEffect } from "react";
import { frame, useStore } from "@/lib/store";

/**
 * Registers the zone scene (the landmark sculpture) for a zone page, and reports the reading
 * position continuously, so the camera and the sculpture follow the scroll exactly.
 * Sections are marked with data-view="0", "1", ...
 */
export function ZoneScene({ zone, capabilities, scene = "zone" }: { zone: number; capabilities: number; scene?: "zone" | "zones" }) {
  const registerScene = useStore((s) => s.registerScene);
  const setSceneVisible = useStore((s) => s.setSceneVisible);
  const setZonePage = useStore((s) => s.setZonePage);
  useEffect(() => {
    setZonePage(zone);
    frame.zoneProgress = 0;
    const off = registerScene(scene);
    setSceneVisible(scene, true);
    frame.zoneCaps = capabilities;
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-view]"));
    // Continuous position: which section's centre the middle of the screen has passed, plus
    // how far it is towards the next one. So the scene moves with every pixel of scroll.
    const pick = () => {
      const mid = window.innerHeight * 0.5;
      const centres = sections.map((s) => {
        const r = s.getBoundingClientRect();
        return r.top + r.height / 2 - mid;
      });
      let p = 0;
      if (centres.length && centres[0] > 0) p = 0;
      else {
        p = centres.length - 1;
        for (let k = 0; k < centres.length - 1; k++) {
          if (centres[k] <= 0 && centres[k + 1] > 0) {
            p = k + -centres[k] / (centres[k + 1] - centres[k]);
            break;
          }
        }
      }
      frame.zoneProgress = p;
    };
    pick();
    window.addEventListener("scroll", pick, { passive: true });
    window.addEventListener("resize", pick);
    return () => {
      window.removeEventListener("scroll", pick);
      window.removeEventListener("resize", pick);
      setSceneVisible(scene, false);
      off();
    };
  }, [zone, capabilities, scene, registerScene, setSceneVisible, setZonePage]);
  return null;
}
