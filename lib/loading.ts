import { DefaultLoadingManager } from "three";
import { useStore } from "./store";

/**
 * Real loading progress for the preloader counter (CLAUDE.md 6.2).
 * Each piece of startup work registers a weighted task and reports its own progress.
 * The asset loading manager is one task, so glTF/KTX2 loads added later count automatically.
 */
type Task = { weight: number; done: number };
const tasks = new Map<string, Task>();

function publish() {
  let total = 0;
  let done = 0;
  for (const t of tasks.values()) {
    total += t.weight;
    done += t.weight * t.done;
  }
  useStore.getState().setLoadProgress(total === 0 ? 0 : done / total);
  const pending = [...tasks.entries()].find(([, t]) => t.done < 1);
  useStore.getState().setLoadLabel(pending ? LABELS[pending[0]] ?? pending[0] : "ready");
}

/** Readout labels for the loader, one per real task. */
const LABELS: Record<string, string> = {
  fonts: "type",
  textures: "surfaces",
  environment: "light",
  shaders: "compiling shaders",
  assets: "geometry",
};

export function addTask(id: string, weight = 1) {
  if (!tasks.has(id)) tasks.set(id, { weight, done: 0 });
  publish();
}

export function setTask(id: string, progress: number) {
  const t = tasks.get(id);
  if (!t) return;
  t.done = Math.min(1, Math.max(t.done, progress));
  publish();
}

export function completeTask(id: string) {
  setTask(id, 1);
}

let managerHooked = false;
export function trackAssetLoads() {
  if (managerHooked) return;
  managerHooked = true;
  DefaultLoadingManager.onStart = () => addTask("assets", 2);
  DefaultLoadingManager.onProgress = (_url, loaded, total) =>
    setTask("assets", total ? loaded / total : 1);
  DefaultLoadingManager.onLoad = () => completeTask("assets");
}

/** The fixed startup tasks every visit performs. */
export function registerStartupTasks() {
  addTask("fonts", 1);
  addTask("textures", 1);
  addTask("environment", 1);
  addTask("shaders", 3);

  if (typeof document !== "undefined" && document.fonts) {
    document.fonts.ready.then(() => completeTask("fonts"));
  } else {
    completeTask("fonts");
  }
}
