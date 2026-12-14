"use client";

import Lenis from "lenis";
import { useEffect } from "react";
import { useReducedMotion } from "@/lib/hooks";
import { useUI } from "@/lib/ui-store";

let instance: Lenis | null = null;
export const getLenis = () => instance;

/** Lenis smooth scrolling on the document. Off under reduced motion; paused while overlays are open. */
export function SmoothScroll() {
  const reduced = useReducedMotion();
  const locks = useUI((s) => s.scrollLocks);

  useEffect(() => {
    if (reduced) return;
    const lenis = new Lenis({ autoRaf: true, lerp: 0.11, wheelMultiplier: 0.95, anchors: true });
    instance = lenis;
    return () => {
      lenis.destroy();
      instance = null;
    };
  }, [reduced]);

  useEffect(() => {
    if (!instance) return;
    if (locks > 0) instance.stop();
    else instance.start();
  }, [locks]);

  return null;
}
