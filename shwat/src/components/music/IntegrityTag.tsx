import clsx from "clsx";
import type { Integrity } from "@/data/types";

const STYLES: Record<Integrity, string> = {
  CORRUPT: "bg-signal",
  RESTORED: "bg-bone",
  RECOVERED: "bg-chrome/60",
};

/** Archive status chip. A narrative device of the site's file-system design, not a claim about the music. */
export function IntegrityTag({ value, className }: { value: Integrity; className?: string }) {
  return (
    <span className={clsx("mono-label inline-flex items-center gap-2", value === "CORRUPT" ? "text-signal" : "text-bone", className)}>
      <span className={clsx("inline-block size-1.5", STYLES[value])} aria-hidden="true" />
      {value}
    </span>
  );
}
