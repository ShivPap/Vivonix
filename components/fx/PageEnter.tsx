"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";

/**
 * Page-to-page transition, played on every route change (new pages and revisits alike, which
 * Next may restore rather than re-mount). A thin line of live light sweeps down the screen and
 * the page's content is uncovered behind it. Nothing ever covers the screen (the client did not
 * want it to go dark): the 3D background stays in view throughout.
 * Not on the home page, nor on the first load, which have their own entrance.
 */
export function PageEnter() {
  const pathname = usePathname();
  const first = useRef(true);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (pathname === "/" || useStore.getState().introPhase !== "done") return;
    const main = document.getElementById("main");
    if (!main) return;
    // Restart the reveal on <main>, and remount the light line so its sweep restarts too.
    main.classList.remove("page-enter");
    void main.offsetWidth;
    main.classList.add("page-enter");
    const t = window.setTimeout(() => main.classList.remove("page-enter"), 900);
    const raf = requestAnimationFrame(() => setRun((n) => n + 1));
    return () => {
      window.clearTimeout(t);
      cancelAnimationFrame(raf);
      main.classList.remove("page-enter");
    };
  }, [pathname]);

  if (!run) return null;
  return <div key={run} aria-hidden="true" className="page-scan" />;
}
