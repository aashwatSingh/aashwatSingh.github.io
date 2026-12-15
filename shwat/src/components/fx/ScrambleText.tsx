"use client";

import clsx from "clsx";
import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/hooks";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&/\\_<>*+=";

/**
 * Renders `text` as-is on the server, then decodes it from noise once it scrolls into view (or on
 * hover when `trigger="hover"`). Randomness only runs in effects, never during render.
 */
export function ScrambleText({
  text,
  className,
  trigger = "view",
  duration = 700,
}: {
  text: string;
  className?: string;
  trigger?: "view" | "hover" | "mount";
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    let raf = 0;
    const run = () => {
      cancelAnimationFrame(raf);
      const start = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        const settled = Math.floor(p * text.length);
        let out = "";
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          out += i < settled || ch === " " ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        }
        el.textContent = out;
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    if (trigger === "mount") {
      run();
      return () => cancelAnimationFrame(raf);
    }
    if (trigger === "hover") {
      const host = el.closest("a, button, [data-scramble-host]") ?? el;
      host.addEventListener("pointerenter", run);
      host.addEventListener("focus", run);
      return () => {
        host.removeEventListener("pointerenter", run);
        host.removeEventListener("focus", run);
        cancelAnimationFrame(raf);
      };
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          run();
          io.disconnect();
        }
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      el.textContent = text;
    };
  }, [text, trigger, duration, reduced]);

  // The final text stays in the flow (invisible) to hold the layout; the noise is drawn on top of it,
  // so glyphs of different widths can't re-wrap the line and shift the page while it decodes.
  return (
    <span className={clsx("relative inline-block max-w-full", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="invisible">
        {text}
      </span>
      {/* Clipped sideways: wide noise glyphs (W, M) would otherwise stick out past the final word. */}
      <span ref={ref} aria-hidden="true" className="absolute inset-0 overflow-x-clip">
        {text}
      </span>
    </span>
  );
}
