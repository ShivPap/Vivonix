"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "@/lib/store";

/** Every page except home gets the ambient background world (see AmbientWorld). */
export function AmbientMount() {
  const pathname = usePathname();
  const registerScene = useStore((s) => s.registerScene);
  const setSceneVisible = useStore((s) => s.setSceneVisible);
  const home = pathname === "/";
  useEffect(() => {
    if (home) return;
    const off = registerScene("ambient");
    setSceneVisible("ambient", true);
    return () => {
      setSceneVisible("ambient", false);
      off();
    };
  }, [home, registerScene, setSceneVisible]);
  return null;
}
