"use client";

import { useEffect, useRef, useState } from "react";
import { Wordmark } from "@/components/brand/Wordmark";
import { releases } from "@/data/releases";

export const BOOTED_KEY = "shwat:booted";
const TOTAL_MS = 2600;
/** When the CSS fallback in globals.css (.boot, `boot-out … 3.4s`) starts fading the overlay. */
const FALLBACK_MS = 3400;

const files = releases.length;
const tracks = releases.reduce((n, r) => n + r.tracks.length, 0);
const corrupt = releases.filter((r) => r.integrity === "CORRUPT").length;
const restored = releases.filter((r) => r.integrity === "RESTORED").length;

const LINES: [string, string][] = [
  ["MOUNTING /dev/shwat", "OK"],
  ["LOCATING ARCHIVE", `${String(files).padStart(2, "0")} FILES / ${tracks} TRACKS`],
  ["CHECKING INTEGRITY", `${corrupt} CORRUPT / ${restored} RESTORED`],
  ["DECRYPTING", "DONE"],
  ["INCOMING FILE", "808_WATT // ENCRYPTED"],
  ["SIGNAL", "DFW, TX // ONLINE"],
];

/**
 * The intro. An inline script in <head> sets html[data-boot] before first paint, only on the first
 * visit of a session, when the visitor hasn't turned it off and doesn't prefer reduced motion.
 * The markup and timing are pure CSS, so it plays before hydration and fades out on its own even
 * without JavaScript taking over. This component adds skipping (Esc, any key, click) and cleanup.
 */
export function BootSequence() {
  const ref = useRef<HTMLDivElement>(null);
  const skip = useRef<HTMLButtonElement>(null);
  const [phase, setPhase] = useState<"run" | "out">("run");

  useEffect(() => {
    const html = document.documentElement;
    if (!html.hasAttribute("data-boot")) return;
    try {
      sessionStorage.setItem(BOOTED_KEY, "1");
    } catch {
      /* storage blocked */
    }
    // Timings count from page load, like the CSS animations. On a slow device hydration can land after
    // the CSS fallback has already faded the overlay: then just release the page.
    const elapsed = performance.now();
    if (elapsed >= FALLBACK_MS) {
      html.removeAttribute("data-boot");
      return;
    }
    skip.current?.focus({ preventScroll: true });
    let doneTimer = 0;
    const finish = () => {
      setPhase("out");
      window.clearTimeout(doneTimer);
      doneTimer = window.setTimeout(() => html.removeAttribute("data-boot"), 450);
      window.removeEventListener("keydown", finish);
    };
    const runTimer = window.setTimeout(finish, Math.max(0, TOTAL_MS - elapsed));
    window.addEventListener("keydown", finish);
    return () => {
      window.clearTimeout(runTimer);
      window.clearTimeout(doneTimer);
      window.removeEventListener("keydown", finish);
      html.removeAttribute("data-boot");
    };
  }, []);

  return (
    <div ref={ref} className="boot" data-phase={phase} onClick={() => setPhase("out")} onAnimationEnd={(e) => {
      if (e.target === ref.current && e.animationName === "boot-out") document.documentElement.removeAttribute("data-boot");
    }}>
      <div className="flex items-start justify-between">
        <p className="mono-label text-bone">SHWAT//OS — COLD BOOT</p>
        <button
          ref={skip}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setPhase("out");
          }}
          className="mono-label border border-line-strong px-3 py-2 text-bone hover:bg-bone hover:text-obsidian"
        >
          [ SKIP — ESC ]
        </button>
      </div>

      <div className="mx-auto w-full max-w-5xl">
        <ul className="mono-text mb-10 space-y-1 text-chrome" aria-hidden="true">
          {LINES.map(([label, value], i) => (
            <li key={label} className="boot-line flex gap-3" style={{ animationDelay: `${120 + i * 170}ms` }}>
              <span className="text-signal">&gt;</span>
              <span className="flex-1 overflow-hidden whitespace-nowrap">
                {label} <span className="text-ash">{".".repeat(40)}</span>
              </span>
              <span className="text-bone">{value}</span>
            </li>
          ))}
        </ul>
        <div className="boot-name">
          <Wordmark variant="stacked" fill="chrome" glitch="on" title={null} />
        </div>
      </div>

      <div>
        <div className="h-px w-full bg-line">
          <div className="boot-bar h-px w-full bg-signal" />
        </div>
        <p className="mono-label mt-3 flex justify-between">
          <span>DECRYPTING ARCHIVE</span>
          <span>TURN OFF IN FOOTER</span>
        </p>
      </div>
    </div>
  );
}
