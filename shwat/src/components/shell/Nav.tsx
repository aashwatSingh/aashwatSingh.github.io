"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Wordmark } from "@/components/brand/Wordmark";
import { GlitchText } from "@/components/fx/GlitchText";
import { CloseGlyph } from "@/components/ui/glyphs";
import { liveSocials } from "@/lib/content";
import { nav } from "@/lib/site";
import { useUI } from "@/lib/ui-store";
import { DallasClock } from "./DallasClock";
import { TerminalButton } from "./TerminalButton";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Nav() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const { lockScroll, unlockScroll } = useUI.getState();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useLayoutEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (menu && !el.open) {
      el.showModal();
      lockScroll();
      return () => {
        if (el.open) el.close();
        unlockScroll();
      };
    }
  }, [menu, lockScroll, unlockScroll]);

  return (
    <header className="no-print fixed inset-x-0 top-0 z-40">
      <div
        aria-hidden="true"
        className={clsx(
          "pointer-events-none absolute inset-0 -bottom-6 bg-gradient-to-b from-obsidian via-obsidian/80 to-transparent transition-opacity duration-500",
          scrolled ? "opacity-100" : "opacity-0",
        )}
      />
      <div className="shell relative flex h-[var(--nav-h)] items-center justify-between gap-6">
        <Link href="/" aria-label="SHWAT ZPYTFXRE — home" className="block w-40 shrink-0 md:w-48" data-cursor="HOME">
          <Wordmark variant="inline" fill="bone" glitch="hover" title={null} />
        </Link>

        <p className="mono-label hidden items-center gap-2 xl:flex">
          <span className="pulse-dot inline-block size-1.5 bg-signal" aria-hidden="true" />
          <span>DFW, TX // SYSTEM ONLINE</span>
          <span aria-hidden="true" className="text-line-strong">
            /
          </span>
          <DallasClock className="tabular-nums" />
        </p>

        <nav aria-label="Primary" className="hidden md:block">
          <ul className="flex items-center gap-5 lg:gap-8">
            {nav.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={clsx(
                      "group mono-label flex items-baseline gap-1.5 whitespace-nowrap transition-colors hover:text-bone",
                      active && "text-bone",
                      "incoming" in item && !active && "nav-incoming",
                    )}
                  >
                    {"incoming" in item ? (
                      <span className="pulse-dot inline-block size-1.5 self-center bg-signal" aria-hidden="true" />
                    ) : (
                      <span className={clsx("hidden text-[0.5625rem] lg:inline", active ? "text-signal" : "text-ash")}>{item.index}</span>
                    )}
                    <GlitchText>{item.label}</GlitchText>
                  </Link>
                </li>
              );
            })}
            <li>
              <TerminalButton />
            </li>
          </ul>
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          <TerminalButton />
          <button
            type="button"
            onClick={() => setMenu(true)}
            aria-haspopup="dialog"
            aria-expanded={menu}
            className="mono-label h-8 border border-line-strong px-3 text-bone"
          >
            MENU
          </button>
        </div>
      </div>

      <dialog
        ref={dialog}
        onClose={() => setMenu(false)}
        aria-label="Menu"
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-obsidian p-0 backdrop:bg-obsidian"
      >
        <div className="shell flex h-full flex-col">
          <div className="flex h-[var(--nav-h)] items-center justify-between">
            <span className="mono-label">DFW, TX // INDEX</span>
            <button type="button" onClick={() => setMenu(false)} className="mono-label flex h-8 items-center gap-2 border border-line-strong px-3 text-bone">
              CLOSE <CloseGlyph />
            </button>
          </div>
          <nav aria-label="Mobile" className="flex flex-1 flex-col justify-center">
            <ul className="space-y-2">
              <li>
                <Link href="/" onClick={() => setMenu(false)} className="group flex items-baseline gap-3" aria-current={pathname === "/" ? "page" : undefined}>
                  <span className="mono-label text-signal">00</span>
                  <span className="font-display text-[13vw] leading-[0.95]">HOME</span>
                </Link>
              </li>
              {nav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMenu(false)}
                    className="group flex items-baseline gap-3"
                    aria-current={isActive(pathname, item.href) ? "page" : undefined}
                  >
                    <span className="mono-label text-signal">{item.index}</span>
                    <span className={clsx("font-display text-[13vw] leading-[0.95]", "incoming" in item && "text-signal")}>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <ul className="mono-label flex flex-wrap gap-x-5 gap-y-2 border-t border-line py-6">
            {liveSocials.map((s) => (
              <li key={s.id}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="hover:text-bone">
                  {s.label} ↗
                </a>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </header>
  );
}
