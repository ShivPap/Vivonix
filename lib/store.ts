import { create } from "zustand";

/**
 * Quality tiers (CLAUDE.md 6.1).
 * - high / medium: live 3D.
 * - low: no live 3D; pre-rendered stills. Also used for no-WebGL and reduced motion.
 */
export type Tier = "high" | "medium" | "low";

export type IntroPhase = "loading" | "forming" | "dispersing" | "done";

type State = {
  /** null until detection finishes on the client. */
  tier: Tier | null;
  isMobile: boolean;
  reducedMotion: boolean;
  setQuality: (q: { tier: Tier; isMobile: boolean; reducedMotion: boolean }) => void;
  stepDown: () => void;

  /** Real loading progress, 0..1, from the loading tracker. */
  loadProgress: number;
  /** Counter shown to the visitor: follows loadProgress, never runs ahead of it. */
  counter: number;
  introPhase: IntroPhase;
  /** Name of the startup task in progress, for the loader readout. */
  loadLabel: string;
  setLoadLabel: (l: string) => void;
  setLoadProgress: (p: number) => void;
  setCounter: (c: number) => void;
  setIntroPhase: (p: IntroPhase) => void;

  /** Scenes registered by pages, ref-counted so Activity remounts stay correct. */
  scenes: Record<string, number>;
  registerScene: (id: string) => () => void;
  /** Scenes currently on screen (drives pausing the render loop). */
  visibleScenes: Record<string, boolean>;
  setSceneVisible: (id: string, visible: boolean) => void;

  /** Zone pages: which zone's sculpture the zone scene shows (0..3). */
  zonePage: number;
  setZonePage: (z: number) => void;
};

export const useStore = create<State>((set, get) => ({
  tier: null,
  isMobile: false,
  reducedMotion: false,
  setQuality: (q) => set(q),
  stepDown: () => {
    const t = get().tier;
    // Adaptive monitor only steps high -> medium; dropping to the HTML tier mid-visit would be jarring.
    if (t === "high") set({ tier: "medium" });
  },

  loadProgress: 0,
  counter: 0,
  introPhase: "loading",
  loadLabel: "starting",
  setLoadLabel: (loadLabel) => set((s) => (s.loadLabel === loadLabel ? s : { loadLabel })),
  setLoadProgress: (loadProgress) => set({ loadProgress }),
  setCounter: (counter) => set({ counter }),
  setIntroPhase: (introPhase) => {
    set({ introPhase });
    if (introPhase === "done" && typeof document !== "undefined") {
      document.documentElement.dataset.intro = "done";
    }
  },

  scenes: {},
  registerScene: (id) => {
    set((s) => ({ scenes: { ...s.scenes, [id]: (s.scenes[id] ?? 0) + 1 } }));
    return () =>
      set((s) => {
        const n = (s.scenes[id] ?? 1) - 1;
        const scenes = { ...s.scenes };
        if (n <= 0) delete scenes[id];
        else scenes[id] = n;
        return { scenes };
      });
  },
  zonePage: 0,
  setZonePage: (zonePage) => set((s) => (s.zonePage === zonePage ? s : { zonePage })),
  visibleScenes: {},
  setSceneVisible: (id, visible) =>
    set((s) =>
      s.visibleScenes[id] === visible
        ? s
        : { visibleScenes: { ...s.visibleScenes, [id]: visible } },
    ),
}));

if (typeof window !== "undefined" && process.env.NODE_ENV === "development") {
  (window as unknown as { __vx: unknown }).__vx = { store: useStore, get frame() { return frame; } };
}

/**
 * Per-frame values written by DOM listeners and read inside useFrame.
 * Kept outside React state so scrolling and pointer movement never cause re-renders.
 */
export const frame = {
  pointer: { x: 0, y: 0 },
  /** 0..1 progress of the intro fly-through, from the mark into the hero. */
  introDisperse: 0,
  /** Transition pass strength 0..1 (CLAUDE.md 6.5), the max of every requester. */
  transition: 0,
  introTransition: 0,
  /** Development only: skip easing so a screenshot shows the exact story position. */
  snap: false,
  /** Home story position in stops (0..LAST_STOP), set by the stepper; the scene eases toward it. */
  storyTarget: 0,
  /** Eased story position, written by the scene, read by DOM layers so text stays in step. */
  storyEased: 0,
  /** A jump across several stops: the scene flies straight from `from` to `to` as t goes 0..1. */
  move: { active: false, from: 0, to: 0, t: 0 },
  /** Set to jump the camera straight to storyTarget (hash links, skip intro). */
  jump: false,
  /** Darkening where page text sits (post pass), 0..1. Set by scenes that put text over them. */
  vignette: 0,
  /** Inner pages: which particle form the page is showing (see lib/forms.ts). */
  form: "mark" as string,
  /**
   * Zone pages: continuous reading position in sections (0 = opening, 1..caps = capabilities,
   * fractions in between), and how many capability sections the page has.
   */
  zoneProgress: 0,
  zoneCaps: 4,
  /** The section in view has wide text: the form moves further aside and shrinks. */
  formWide: false,
  /** Tower under the pointer, or -1. */
  hovered: -1,
  /** Screen positions (CSS px) of 3D anchor points, written by the scene each frame. */
  anchors: {} as Record<string, { x: number; y: number; on: boolean }>,
};
