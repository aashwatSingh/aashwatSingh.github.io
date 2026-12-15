import clsx from "clsx";
import type { Integrity } from "@/data/types";

type Status = Integrity | "ENCRYPTED";

const STYLES: Record<Status, string> = {
  CORRUPT: "bg-signal",
  RESTORED: "bg-bone",
  RECOVERED: "bg-chrome/60",
  ENCRYPTED: "bg-signal pulse-dot",
};

/** Archive status chip. A narrative device of the site's file-system design, not a claim about the music. */
export function IntegrityTag({ value, className }: { value: Status; className?: string }) {
  return (
    <span className={clsx("mono-label inline-flex items-center gap-2", value === "CORRUPT" || value === "ENCRYPTED" ? "text-signal" : "text-bone", className)}>
      <span className={clsx("inline-block size-1.5", STYLES[value])} aria-hidden="true" />
      {value}
    </span>
  );
}
