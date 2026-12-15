"use client";

import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { GlitchText } from "@/components/fx/GlitchText";
import { CorruptImage } from "@/components/ui/CorruptImage";
import type { Integrity } from "@/data/types";
import { useFinePointer, useReducedMotion, useStoredValue } from "@/lib/hooks";
import { IntegrityTag } from "./IntegrityTag";

/** The next, still-encrypted file, pinned above the archive. */
export interface IncomingRow {
  href: string;
  index: string;
  title: string;
  fileName: string;
}

export interface ArchiveRow {
  slug: string;
  index: string;
  title: string;
  fileName: string;
  type: string;
  tracks: number;
  runtime: string;
  date: string;
  year: string;
  integrity: Integrity;
  cover: string;
  address: string;
}

type View = "list" | "grid";
const VIEW_KEY = "shwat:archive-view";

/**
 * THE ARCHIVE as a file browser. Rows are links (Enter opens), arrow keys move between them,
 * the cover of the hovered or focused file floats beside the cursor on fine pointers.
 */
export function ArchiveBrowser({ years, incoming }: { years: { year: string; rows: ArchiveRow[] }[]; incoming?: IncomingRow }) {
  const [stored, store] = useStoredValue(VIEW_KEY);
  const view: View = stored === "grid" ? "grid" : "list";
  const [active, setActive] = useState<string | null>(null);
  const fine = useFinePointer();
  const reduced = useReducedMotion();
  const list = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const pointer = useRef({ x: 0, y: 0, used: false });
  const rows = years.flatMap((y) => y.rows);
  const current = rows.find((r) => r.slug === active);

  const choose = (v: View) => store(v);

  // Floating preview follows the pointer.
  useEffect(() => {
    if (!fine || view !== "list") return;
    let raf = 0;
    let x = 0;
    let y = 0;
    const loop = () => {
      const el = preview.current;
      if (el) {
        const k = reduced ? 1 : 0.16;
        x += (pointer.current.x - x) * k;
        y += (pointer.current.y - y) * k;
        el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }
      raf = requestAnimationFrame(loop);
    };
    const onMove = (e: PointerEvent) => {
      pointer.current = { x: e.clientX + 28, y: e.clientY - 120, used: true };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, [fine, view, reduced]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const keys = ["ArrowDown", "ArrowUp", "Home", "End", "ArrowRight", "ArrowLeft"];
    if (!keys.includes(e.key)) return;
    const links = Array.from(list.current?.querySelectorAll<HTMLAnchorElement>("[data-row]") ?? []);
    const i = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (i === -1) return;
    e.preventDefault();
    const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1;
    const next = e.key === "Home" ? 0 : e.key === "End" ? links.length - 1 : Math.max(0, Math.min(links.length - 1, i + step));
    links[next]?.focus();
  };

  const focusRow = (slug: string, el: HTMLElement) => {
    setActive(slug);
    if (!fine || el.matches(":hover")) return;
    // Keyboard focus: pin the preview beside the focused row.
    const r = el.getBoundingClientRect();
    pointer.current = {
      x: Math.max(16, Math.min(window.innerWidth - 300, r.right - 330)),
      y: Math.max(80, r.top - 110),
      used: true,
    };
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 border-y border-line py-3">
        <p className="mono-label">
          USE <kbd className="text-bone">↑ ↓</kbd> TO MOVE · <kbd className="text-bone">ENTER</kbd> TO OPEN
        </p>
        <div className="flex border border-line-strong" role="group" aria-label="View">
          {(["list", "grid"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => choose(v)}
              className={clsx("mono-label px-3 py-1.5", view === v ? "bg-bone text-obsidian" : "hover:text-bone")}
            >
              {v.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-x-6 md:grid-cols-12">
        <nav aria-label="Years" className="hidden md:col-span-2 md:block">
          <ul className="sticky top-28 mt-8 space-y-2">
            {incoming ? (
              <li>
                <a href="#incoming" className="mono-label group flex items-baseline gap-2 text-signal hover:text-bone">
                  <span className="font-wide text-2xl font-black">/NEXT</span>
                  <span>01</span>
                </a>
              </li>
            ) : null}
            {years.map((y) => (
              <li key={y.year}>
                <a href={`#y${y.year}`} className="mono-label group flex items-baseline gap-2 hover:text-bone">
                  <span className="font-wide text-2xl font-black text-bone">/{y.year}</span>
                  <span>{String(y.rows.length).padStart(2, "0")}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div
          ref={list}
          onKeyDown={onKeyDown}
          className="md:col-span-10"
          onPointerLeave={() => setActive(null)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setActive(null);
          }}
        >
          {incoming ? (
            <section id="incoming" aria-labelledby="yh-next" className="scroll-mt-28 pt-8">
              <h2 id="yh-next" className="mono-label mb-3 flex items-center gap-3">
                <span className="text-signal">/ARCHIVE/NEXT</span>
                <span className="h-px flex-1 bg-line" aria-hidden="true" />
                <span>01 INCOMING</span>
              </h2>
              {view === "list" ? (
                <Link
                  href={incoming.href}
                  data-row
                  data-cursor="INCOMING"
                  onPointerEnter={() => setActive(null)}
                  className="group grid grid-cols-[2.25rem_1fr_auto] items-center gap-x-4 gap-y-1 border-y border-line py-4 transition-colors duration-300 outline-offset-[-1px] hover:bg-signal/[0.05] lg:grid-cols-[2.5rem_1fr_6rem_5rem_5rem_8rem] lg:py-5 xl:grid-cols-[2.5rem_11rem_1fr_6rem_5rem_5rem_8rem]"
                >
                  <span className="mono-label row-span-2 self-start pt-1 text-signal lg:row-span-1 lg:self-center lg:pt-0">{incoming.index}</span>
                  <span className="mono-label hidden truncate text-signal xl:block">{incoming.fileName}/</span>
                  <span className="min-w-0 font-wide text-[clamp(1.5rem,3.2vw,3rem)] leading-[0.95] font-black uppercase tracking-tight">
                    <GlitchText>{incoming.title}</GlitchText>
                  </span>
                  <span className="mono-label hidden lg:block">ALBUM</span>
                  <span className="mono-label hidden lg:block">?? TRK</span>
                  <span className="mono-label hidden lg:block">--:--</span>
                  <span className="justify-self-end">
                    <IntegrityTag value="ENCRYPTED" />
                  </span>
                  <span className="mono-label col-start-2 col-end-4 lg:hidden">
                    {incoming.fileName}/ · ALBUM · ?? TRK · --:--
                  </span>
                </Link>
              ) : (
                <Link href={incoming.href} data-row data-cursor="INCOMING" className="group grid grid-cols-2 gap-x-4 md:grid-cols-3 md:gap-x-6">
                  <span className="block">
                    <span className="encrypted-tile relative flex aspect-square flex-col justify-between border border-line bg-carbon p-3" aria-hidden="true">
                      <span className="mono-label text-signal">{incoming.fileName}/</span>
                      <span className="font-display text-[31cqw] leading-[0.8] text-transparent [-webkit-text-stroke:1px_rgb(237_237_237/0.55)]">808</span>
                    </span>
                    <span className="mt-3 flex items-baseline justify-between gap-3 border-t border-line pt-2.5">
                      <span className="mono-label truncate text-signal">{incoming.fileName}/</span>
                      <IntegrityTag value="ENCRYPTED" />
                    </span>
                    <span className="mt-1 block font-wide text-xl leading-none font-black uppercase tracking-tight">
                      <GlitchText>{incoming.title}</GlitchText>
                    </span>
                    <span className="mono-label mt-2 block">ALBUM · ?? TRK · [REDACTED]</span>
                  </span>
                </Link>
              )}
            </section>
          ) : null}
          {years.map((y) => (
            <section key={y.year} id={`y${y.year}`} aria-labelledby={`yh${y.year}`} className="scroll-mt-28 pt-8">
              <h2 id={`yh${y.year}`} className="mono-label mb-3 flex items-center gap-3">
                <span className="text-bone">/ARCHIVE/{y.year}</span>
                <span className="h-px flex-1 bg-line" aria-hidden="true" />
                <span>{String(y.rows.length).padStart(2, "0")} FILES</span>
              </h2>

              {view === "list" ? (
                <ol className="border-t border-line">
                  {y.rows.map((r) => (
                    <li key={r.slug} className="border-b border-line">
                      <Link
                        href={`/music/${r.slug}`}
                        scroll={false}
                        data-row
                        data-cursor="OPEN FILE"
                        data-active={active === r.slug}
                        onPointerEnter={() => setActive(r.slug)}
                        onFocus={(e) => focusRow(r.slug, e.currentTarget)}
                        className="group grid grid-cols-[2.25rem_1fr_auto] items-center gap-x-4 gap-y-1 py-4 transition-colors duration-300 outline-offset-[-1px] hover:bg-bone/[0.03] lg:grid-cols-[2.5rem_1fr_6rem_5rem_5rem_8rem] lg:py-5 xl:grid-cols-[2.5rem_11rem_1fr_6rem_5rem_5rem_8rem]"
                      >
                        <span className="mono-label row-span-2 self-start pt-1 lg:row-span-1 lg:self-center lg:pt-0">{r.index}</span>
                        <span className="mono-label hidden truncate text-chrome xl:block">{r.fileName}</span>
                        <span className="min-w-0 font-wide text-[clamp(1.5rem,3.2vw,3rem)] leading-[0.95] font-black uppercase tracking-tight group-hover:text-bone">
                          <GlitchText>{r.title}</GlitchText>
                        </span>
                        <span className="mono-label hidden lg:block">{r.type}</span>
                        <span className="mono-label hidden tabular-nums lg:block">{String(r.tracks).padStart(2, "0")} TRK</span>
                        <span className="mono-label hidden tabular-nums lg:block">{r.runtime}</span>
                        <span className="justify-self-end">
                          <IntegrityTag value={r.integrity} />
                        </span>
                        <span className="mono-label col-start-2 col-end-4 lg:hidden">
                          {r.fileName} · {r.type} · {r.tracks} TRK · {r.runtime}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              ) : (
                <ol className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6">
                  {y.rows.map((r) => (
                    <li key={r.slug}>
                      <Link href={`/music/${r.slug}`} scroll={false} data-row data-cursor="OPEN FILE" className="group block">
                        <CorruptImage src={r.cover} alt={`${r.title} cover art`} sizes="(min-width: 768px) 28vw, 50vw" className="relative aspect-square" />
                        <span className="mt-3 flex items-baseline justify-between gap-3 border-t border-line pt-2.5">
                          <span className="mono-label truncate text-bone">{r.fileName}</span>
                          <IntegrityTag value={r.integrity} />
                        </span>
                        <span className="mt-1 block font-wide text-xl leading-none font-black uppercase tracking-tight">
                          <GlitchText>{r.title}</GlitchText>
                        </span>
                        <span className="mono-label mt-2 block">
                          {r.type} · {r.tracks} TRK · {r.runtime} · {r.date}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          ))}
        </div>
      </div>

      {fine && view === "list" ? (
        <div
          ref={preview}
          aria-hidden="true"
          className="pointer-events-none fixed top-0 left-0 z-30 w-[17rem] transition-opacity duration-300"
          style={{ opacity: current ? 1 : 0 }}
        >
          {rows.map((r) => (
            <div key={r.slug} className={clsx("group absolute inset-x-0 top-0", current?.slug === r.slug ? "visible" : "invisible")} data-active="true">
              <div className="corrupt relative aspect-square overflow-hidden bg-carbon shadow-[0_30px_80px_-20px_rgb(var(--light)/0.45)]">
                <Image src={r.cover} alt="" fill sizes="272px" className="object-cover" />
                <Image src={r.cover} alt="" fill sizes="272px" className="corrupt-layer corrupt-r object-cover" style={{ filter: "url(#ch-pink)" }} />
                <Image src={r.cover} alt="" fill sizes="272px" className="corrupt-layer corrupt-b object-cover" style={{ filter: "url(#ch-violet)" }} />
              </div>
              <p className="mono-label mt-2 flex justify-between bg-obsidian/80 px-2 py-1 text-bone">
                <span>{r.address}</span>
                <span>{r.date}</span>
              </p>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
