"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { useReducedMotion } from "@/lib/hooks";

const BARS = [
  { top: "12%", height: "3%" },
  { top: "37%", height: "9%" },
  { top: "58%", height: "1.5%" },
  { top: "79%", height: "6%" },
];

/** A 400ms interference flash between pages. Skipped on first load and under reduced motion. */
export function RouteGlitch() {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const [seen, setSeen] = useState(pathname);
  const [count, setCount] = useState(0);
  // Count navigations (derived state, updated during render).
  if (seen !== pathname) {
    setSeen(pathname);
    setCount((c) => c + 1);
  }
  const on = count > 0 && !reduced;
  return (
    <div className="route-glitch" data-on={on} aria-hidden="true">
      {on ? BARS.map((b, i) => <span key={`${count}-${i}`} style={{ ...b, animationDelay: `${i * 30}ms` }} />) : null}
    </div>
  );
}
