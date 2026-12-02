"use client";

import { useEffect, useRef } from "react";
import { frame } from "@/lib/store";

export type CalloutItem = {
  id: string;
  /** Key into frame.anchors (a projected 3D point). */
  anchor: string;
  title: string;
  body?: string;
  items?: string[];
  meta?: string;
  on: boolean;
  /** Skip on narrow screens, where several labels would crowd a small scene. */
  wideOnly?: boolean;
};

/**
 * Labels that come up from points in the 3D world, joined to them by a fine leader line.
 * Positions update every animation frame straight from the scene, without React renders.
 */
export function Callouts({ items, spread = false }: { items: CalloutItem[]; spread?: boolean }) {
  const svg = useRef<SVGSVGElement>(null);
  const refs = useRef(new Map<string, { label: HTMLDivElement | null; dot: HTMLDivElement | null; line: SVGLineElement | null }>());
  const itemsRef = useRef(items);
  const spreadRef = useRef(spread);
  useEffect(() => {
    itemsRef.current = items;
    spreadRef.current = spread;
  }, [items, spread]);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const narrow = w < 768;
      // With several labels up at once, push each one outward from their common centre.
      const live = itemsRef.current.filter(
        (it) => it.on && !(it.wideOnly && narrow) && frame.anchors[it.anchor]?.on,
      );
      let cx0 = 0;
      let cy0 = 0;
      live.forEach((it) => {
        cx0 += frame.anchors[it.anchor].x / live.length;
        cy0 += frame.anchors[it.anchor].y / live.length;
      });
      const radial = spreadRef.current && live.length > 1;
      itemsRef.current.forEach((item, idx) => {
        const r = refs.current.get(item.id);
        if (!r?.label || !r.dot || !r.line) return;
        const a = frame.anchors[item.anchor];
        const show = item.on && !(item.wideOnly && narrow) && !!a?.on && a.x > -50 && a.x < w + 50 && a.y > -50 && a.y < h + 50;
        r.label.dataset.on = show ? "true" : "false";
        r.dot.style.opacity = show ? "1" : "0";
        r.line.style.opacity = show ? "0.7" : "0";
        if (!a) return;

        const lw = r.label.offsetWidth;
        const lh = r.label.offsetHeight;
        const gap = narrow ? 18 : 34;
        // Prefer up and to the right of the point; flip when it would leave the screen.
        let lx: number;
        let ly: number;
        if (radial) {
          let dx = a.x - cx0;
          let dy = a.y - cy0;
          const len = Math.hypot(dx, dy) || 1;
          dx /= len;
          dy /= len;
          const reach = gap + 46;
          const px = a.x + dx * reach;
          const py = a.y + dy * reach;
          lx = dx >= 0 ? px : px - lw;
          ly = dy >= 0 ? py : py - lh;
        } else {
          lx = a.x + gap;
          if (lx + lw > w - 12) lx = a.x - gap - lw;
          ly = a.y - lh - gap - (idx % 2) * (narrow ? 0 : 26);
          if (ly < 72) ly = a.y + gap;
        }
        lx = Math.min(Math.max(12, lx), w - lw - 12);
        ly = Math.min(Math.max(72, ly), h - lh - 12);

        r.label.style.transform = `translate3d(${lx}px, ${ly}px, 0)`;
        r.dot.style.transform = `translate3d(${a.x}px, ${a.y}px, 0)`;
        const cx = lx > a.x ? lx : lx + lw;
        const cy = ly > a.y ? ly : ly + lh;
        r.line.setAttribute("x1", String(a.x));
        r.line.setAttribute("y1", String(a.y));
        r.line.setAttribute("x2", String(cx));
        r.line.setAttribute("y2", String(cy));
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const set = (id: string, key: "label" | "dot" | "line", el: HTMLDivElement | SVGLineElement | null) => {
    const r = refs.current.get(id) ?? { label: null, dot: null, line: null };
    (r as Record<string, unknown>)[key] = el;
    refs.current.set(id, r);
  };

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-20">
      <svg ref={svg} className="absolute inset-0 h-full w-full overflow-visible">
        {items.map((item) => (
          <line
            key={item.id}
            ref={(el) => set(item.id, "line", el)}
            stroke="var(--color-mist)"
            strokeWidth="1"
            style={{ opacity: 0, transition: "opacity 400ms" }}
          />
        ))}
      </svg>
      {items.map((item) => (
        <div key={item.id}>
          <div
            ref={(el) => set(item.id, "dot", el)}
            className="callout-dot"
            style={{ opacity: 0, transition: "opacity 300ms" }}
          />
          <div ref={(el) => set(item.id, "label", el)} className="callout wipe max-w-[15rem] sm:max-w-[19rem]" data-on="false">
            <div className="border-l border-mist/60 bg-night/70 px-3.5 py-3 backdrop-blur-md">
              {item.meta ? <div className="font-mono text-[0.68rem] text-steel">{item.meta}</div> : null}
              <div className="text-[0.95rem] font-medium leading-snug text-mist">{item.title}</div>
              {item.body ? <p className="mt-1 text-[0.82rem] leading-snug text-steel">{item.body}</p> : null}
              {item.items ? (
                <ul className="mt-1.5 space-y-1 text-[0.8rem] leading-snug text-steel">
                  {item.items.map((t) => (
                    <li key={t} className="flex gap-2">
                      <span aria-hidden="true" className="mt-[0.45em] block h-px w-2 shrink-0 bg-steel" />
                      {t}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
