"use client";

import { useEffect, useRef, useState } from "react";
import { useFinePointer, useReducedMotion } from "@/lib/hooks";

/**
 * A bracketed label that trails the pointer over elements with `data-cursor` ("OPEN FILE",
 * "PREVIEW", "WATCH"...). The native cursor stays; this only adds context. Fine pointers only.
 */
export function Reticle() {
  const fine = useFinePointer();
  const reduced = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState<string | null>(null);

  useEffect(() => {
    if (!fine) return;
    const el = box.current;
    if (!el) return;
    let x = -100;
    let y = -100;
    let cx = x;
    let cy = y;
    let raf = 0;
    const loop = () => {
      cx += (x - cx) * (reduced ? 1 : 0.22);
      cy += (y - cy) * (reduced ? 1 : 0.22);
      el.style.transform = `translate3d(${cx + 18}px, ${cy + 16}px, 0)`;
      raf = requestAnimationFrame(loop);
    };
    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      const target = (e.target as Element | null)?.closest?.("[data-cursor]");
      setLabel(target ? target.getAttribute("data-cursor") : null);
    };
    const onLeave = () => setLabel(null);
    raf = requestAnimationFrame(loop);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [fine, reduced]);

  if (!fine) return null;
  return (
    <div
      ref={box}
      aria-hidden="true"
      className="no-print pointer-events-none fixed top-0 left-0 z-[90] font-mono text-[0.625rem] tracking-[0.16em] whitespace-nowrap text-obsidian transition-opacity duration-200"
      style={{ opacity: label ? 1 : 0 }}
    >
      <span className="bg-bone px-1.5 py-1">[ {label ?? ""} ]</span>
    </div>
  );
}
