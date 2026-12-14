"use client";

import { useRef, type ReactNode } from "react";
import { useFinePointer, useReducedMotion } from "@/lib/hooks";

/** A slight 3D tilt toward the pointer, with a moving specular sheen. Fine pointers only. */
export function CoverTilt({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const fine = useFinePointer();
  const reduced = useReducedMotion();
  const enabled = fine && !reduced;

  const onMove = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || !enabled) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--rx", `${(-y * 7).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${(x * 9).toFixed(2)}deg`);
    el.style.setProperty("--sx", `${(x + 0.5) * 100}%`);
    el.style.setProperty("--sy", `${(y + 0.5) * 100}%`);
  };
  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };

  return (
    <div className={className} style={{ perspective: "1200px" }}>
      <div
        ref={ref}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        className="relative transition-transform duration-500 ease-out-expo will-change-transform"
        style={{ transform: "rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))", transformStyle: "preserve-3d" }}
      >
        {children}
        {enabled ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-60 mix-blend-soft-light"
            style={{ background: "radial-gradient(40% 40% at var(--sx, 50%) var(--sy, 30%), rgb(255 255 255 / 0.35), transparent 70%)" }}
          />
        ) : null}
      </div>
    </div>
  );
}
