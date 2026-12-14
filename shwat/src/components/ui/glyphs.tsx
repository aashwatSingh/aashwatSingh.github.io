import clsx from "clsx";

export function CloseGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 10 10" className={clsx("size-2.5", className)} aria-hidden="true">
      <path d="M1 1 L9 9 M9 1 L1 9" stroke="currentColor" strokeWidth="1.2" fill="none" />
    </svg>
  );
}

export function ArrowGlyph({ dir = "right", className }: { dir?: "right" | "left" | "up" | "down"; className?: string }) {
  const rotate = { right: 0, down: 90, left: 180, up: 270 }[dir];
  return (
    <svg viewBox="0 0 12 10" className={clsx("h-[0.7em] w-[0.85em]", className)} style={{ transform: `rotate(${rotate}deg)` }} aria-hidden="true">
      <path d="M0 5 H10.5 M6.5 1 L10.5 5 L6.5 9" stroke="currentColor" strokeWidth="1.3" fill="none" />
    </svg>
  );
}
