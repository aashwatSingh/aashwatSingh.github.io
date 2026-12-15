"use client";

import { useSyncExternalStore } from "react";
import { releaseInstant, remaining, upcoming } from "@/data/upcoming";

const subscribe = (onChange: () => void) => {
  const id = window.setInterval(onChange, 1000);
  return () => window.clearInterval(id);
};
const still = () => () => {};
const nowSecond = () => Math.floor(Date.now() / 1000) * 1000;

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The release line for 808 WATT: [REDACTED] until a date is set in src/data/upcoming.ts, then a
 * live countdown. The server renders the date itself; the countdown starts after hydration.
 */
export function ReleaseLine({ className }: { className?: string }) {
  const target = releaseInstant(upcoming.releaseDate);
  const now = useSyncExternalStore(target === null ? still : subscribe, nowSecond, () => null);

  if (target === null) {
    return (
      <span className={className}>
        <span aria-hidden="true">[REDACTED]</span>
        <span className="sr-only">Release date not announced</span>
      </span>
    );
  }
  const date = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" })
    .formatToParts(target)
    .reduce((acc, p) => ({ ...acc, [p.type]: p.value }), {} as Record<string, string>);
  const label = `${date.year}.${date.month}.${date.day}`;
  if (now === null) return <span className={className}>{label}</span>;
  const r = remaining(target, now);
  if (r.done) return <span className={className}>{label} · OUT NOW</span>;
  return (
    <span className={className}>
      <time dateTime={new Date(target).toISOString()} className="tabular-nums">
        T−{r.days}D {pad(r.hours)}:{pad(r.minutes)}:{pad(r.seconds)}
      </time>
      <span className="text-ash"> · {label}</span>
    </span>
  );
}
