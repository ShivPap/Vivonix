import { zoneStories } from "@/content/story";

/**
 * The home page is a sequence of stops. One scroll gesture, however big or small, moves
 * exactly one stop (client decision, replaces free scrolling), so nobody can skip a section.
 * The camera glides between stops; text for a stop only appears once the camera has arrived.
 *
 */
export type Station =
  | { kind: "hero" }
  | { kind: "overview" }
  | { kind: "zone"; zone: number }
  | { kind: "architecture" }
  | { kind: "outro" };

export type Stop = {
  id: string;
  /** Short name for the position indicator. */
  label: string;
  station: Station;
  /** Seconds the camera takes to travel into this stop from the previous one. */
  duration: number;
  /** Fire the glitch transition while travelling into this stop (off: the client found it jarring). */
  glitch: boolean;
};

/**
 * The home page follows the top of the Velogic home page: hero, the four zones, how the
 * platform connects, then a way to get started. The journey and the partners have their own
 * pages (/zones and /partners), so the home page stays short and easy to follow.
 */
export const stops: Stop[] = [
  { id: "intro", label: "Start", station: { kind: "hero" }, duration: 0, glitch: false },
  // The first scroll builds the city and turns it real. Slow on purpose (client request).
  { id: "hero", label: "Introduction", station: { kind: "hero" }, duration: 9, glitch: false },
  { id: "zones", label: "Four zones", station: { kind: "overview" }, duration: 1.3, glitch: false },
  ...zoneStories.map<Stop>((z, k) => ({
    id: z.slug,
    label: z.name,
    station: { kind: "zone", zone: k },
    duration: 1.3,
    glitch: false,
  })),
  { id: "platform", label: "How it connects", station: { kind: "architecture" }, duration: 1.3, glitch: false },
  { id: "begin", label: "Get started", station: { kind: "outro" }, duration: 1.3, glitch: false },
];

export const LAST_STOP = stops.length - 1;

/** Stop index for a hash (for links like /#platform). */
export function stopIndexFor(id: string) {
  return stops.findIndex((s) => s.id === id);
}

/** How far the camera is from stop k: 1 when it is there, 0 once half a stop away. */
export function arrivedAt(pos: number, k: number) {
  if (k < 0) return 0;
  return Math.max(0, 1 - Math.abs(pos - k) * 2);
}

/** Like arrivedAt but a full stop wide, so neighbouring stops always sum to 1 (for morphs). */
export function blendAt(pos: number, k: number) {
  if (k < 0) return 0;
  return Math.max(0, 1 - Math.abs(pos - k));
}

/** Text for a stop shows only when the camera has fully arrived (and any glitch has cleared). */
export const TEXT_EPS = 0.012;
