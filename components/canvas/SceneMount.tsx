"use client";

import { useEffect } from "react";
import { useStore } from "@/lib/store";

/** Registers a scene with the persistent canvas while this page is mounted (CLAUDE.md 6.1). */
export function SceneMount({ id }: { id: string }) {
  const registerScene = useStore((s) => s.registerScene);
  useEffect(() => registerScene(id), [id, registerScene]);
  return null;
}
