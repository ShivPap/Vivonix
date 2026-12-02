"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useStore } from "@/lib/store";

/**
 * On the live home page the footer is part of the final scene (the outro frame), so the
 * standalone footer is hidden there. Everywhere else, and on the low tier, it shows.
 */
export function FooterGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const tier = useStore((s) => s.tier);
  const live = tier === "high" || tier === "medium";
  if (pathname === "/" && live) return null;
  return <>{children}</>;
}
