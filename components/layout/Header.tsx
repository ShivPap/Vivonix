"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import { Wipe } from "@/components/fx/Wipe";
import { Logo } from "./Logo";
import { ButtonLink } from "./Button";

const MENU = [
  { label: "Home", href: "/" },
  { label: "Zones", href: "/zones" },
  { label: "Partners", href: "/partners" },
  { label: "Services", href: "/services" },
  { label: "Industries", href: "/industries" },
  { label: "Readiness assessment", href: "/assessment" },
  { label: "Contact", href: "/contact" },
];

/**
 * HUD header: the mark top-left, consultation and menu top-right, nothing else in the way
 * of the world. The menu opens a full-screen overlay over the live scene.
 */
export function Header() {
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const firstLink = useRef<HTMLAnchorElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenOn(null);
        toggle.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    firstLink.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <header data-hide-during-intro className="pointer-events-none fixed inset-x-0 top-0 z-50">
        <div className="flex items-center justify-between px-4 pt-5 sm:px-8 sm:pt-7">
          <Link href="/" className="pointer-events-auto text-mist" aria-label="Vixonix home">
            <Logo />
          </Link>
          <div className="pointer-events-auto flex items-center gap-3 sm:gap-5">
            <span className="hidden sm:block">
              <ButtonLink href={site.cta.href} size="sm">
                {site.cta.label}
              </ButtonLink>
            </span>
            <button
              ref={toggle}
              type="button"
              aria-expanded={open}
              aria-controls="site-menu"
              onClick={() => setOpenOn(open ? null : pathname)}
              className="group flex h-10 items-center gap-3 rounded-[3px] border border-steel/40 bg-night/40 px-3.5 text-sm text-mist backdrop-blur-md hover:border-mist"
            >
              <span>{open ? "Close" : "Menu"}</span>
              <span aria-hidden="true" className="relative block h-2.5 w-5">
                <span
                  className={`absolute left-0 h-px w-5 bg-current transition-transform duration-300 ${open ? "top-[5px] rotate-45" : "top-0"}`}
                />
                <span
                  className={`absolute left-0 h-px bg-current transition-all duration-300 ${open ? "top-[5px] w-5 -rotate-45" : "top-2.5 w-3 group-hover:w-5"}`}
                />
              </span>
            </button>
          </div>
        </div>
      </header>

      <div
        id="site-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        inert={!open}
        className={`fixed inset-0 z-40 bg-night/88 backdrop-blur-xl transition-opacity duration-500 ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
      >
        <div className="mx-auto grid h-full max-w-[1440px] grid-rows-[1fr_auto] px-4 pb-8 pt-28 sm:px-8 lg:grid-cols-[1fr_22rem] lg:grid-rows-1 lg:gap-16 lg:pb-16">
          {/* Centred with auto margins, not justify-center, so a tall list scrolls instead of clipping its first item. */}
          <nav aria-label="Site" className="flex min-h-0 flex-col overflow-y-auto">
            <ul className="my-auto py-2">
              {MENU.map((item, i) => {
                const active = pathname === item.href;
                return (
                  <li key={item.href} className="border-b border-steel/15">
                    <Wipe on={open} delay={80 + i * 55}>
                      <Link
                        ref={i === 0 ? firstLink : undefined}
                        href={item.href}
                        onClick={() => setOpenOn(null)}
                        aria-current={active ? "page" : undefined}
                        className="group flex items-baseline justify-between gap-6 py-2.5 text-[1.9rem] font-semibold leading-[1.05] tracking-display text-mist/80 transition-colors hover:text-mist sm:py-3 sm:text-[2.6rem] lg:text-[3.2rem]"
                      >
                        <span className="transition-transform duration-500 group-hover:translate-x-3">{item.label}</span>
                        <span
                          aria-hidden="true"
                          className={`h-2 w-2 shrink-0 rounded-full transition-colors ${active ? "bg-live" : "bg-transparent group-hover:bg-mist"}`}
                        />
                      </Link>
                    </Wipe>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="flex flex-col justify-end gap-6 text-steel">
            <Wipe on={open} delay={500}>
              <p className="max-w-xs">
                Vixonix designs, builds and runs the path from connected data to completed work.
              </p>
            </Wipe>
            <Wipe on={open} delay={580}>
              <a href={`mailto:${site.email}`} className="text-xl text-mist underline decoration-steel/50 underline-offset-4">
                {site.email}
              </a>
              <p className="mt-1">{site.city}</p>
            </Wipe>
            <Wipe on={open} delay={660}>
              <ButtonLink href={site.cta.href} onClick={() => setOpenOn(null)}>
                {site.cta.label}
              </ButtonLink>
            </Wipe>
          </div>
        </div>
      </div>
    </>
  );
}
