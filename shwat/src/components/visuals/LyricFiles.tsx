"use client";

import clsx from "clsx";
import Image from "next/image";
import { useState } from "react";
import type { Video } from "@/data/types";
import { useUI } from "@/lib/ui-store";

/** The official lyric videos as an indexed list, with a treated still of the selected file. */
export function LyricFiles({ items }: { items: (Video & { releaseTitle?: string })[] }) {
  const [active, setActive] = useState(items[0]?.id);
  const current = items.find((v) => v.id === active) ?? items[0];
  const list = items.map((v) => v.id);
  if (!current) return null;

  return (
    <div className="grid gap-x-6 gap-y-8 md:grid-cols-12">
      <ol className="border-t border-line md:col-span-7">
        {items.map((v, i) => (
          <li key={v.id} className="border-b border-line">
            <button
              type="button"
              onClick={() => useUI.getState().openVideo(v.id, list)}
              onPointerEnter={() => setActive(v.id)}
              onFocus={() => setActive(v.id)}
              data-cursor="WATCH"
              data-active={active === v.id}
              aria-label={`Watch ${v.title}`}
              className="group grid w-full grid-cols-[4.5rem_1fr_auto] items-baseline gap-x-4 py-4 text-left transition-colors hover:bg-bone/[0.03]"
            >
              <span className={clsx("mono-label", active === v.id && "text-signal")}>LF-{String(i + 1).padStart(2, "0")}</span>
              <span className="min-w-0">
                <span className="block truncate font-wide text-[clamp(1.25rem,2.2vw,2rem)] leading-none font-black uppercase tracking-tight">{v.display}</span>
                <span className="mono-label mt-1 block truncate">
                  {v.releaseTitle ?? ""}
                  {v.credit ? ` · ${v.credit}` : ""}
                </span>
              </span>
              <span className="mono-label tabular-nums">{v.length}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="hidden md:col-span-5 md:block">
        <div className="sticky top-28">
          <div className="group corrupt relative aspect-video overflow-hidden bg-carbon" data-active="true">
            {items.map((v) => (
              <Image
                key={v.id}
                src={v.still ?? v.thumb}
                alt=""
                fill
                sizes="40vw"
                className={clsx("object-cover grayscale-[0.4] transition-opacity duration-300", v.id === current.id ? "opacity-100" : "opacity-0")}
              />
            ))}
            <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,rgb(0_0_0/0.25)_0_2px,transparent_2px_4px)]" aria-hidden="true" />
          </div>
          <p className="mono-label mt-3 flex justify-between gap-4">
            <span className="truncate text-bone">{current.title}</span>
            <span className="shrink-0">{current.length}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
