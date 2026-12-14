import clsx from "clsx";
import type { Release } from "@/data/types";

const PLATFORMS: { key: keyof Release["links"]; label: string }[] = [
  { key: "spotify", label: "Spotify" },
  { key: "apple", label: "Apple Music" },
  { key: "audiomack", label: "Audiomack" },
  { key: "youtube", label: "YouTube" },
  { key: "deezer", label: "Deezer" },
  { key: "unitedmasters", label: "All platforms" },
];

/** Verified store links for a release. Platforms without a verified link are not listed. */
export function ListenLinks({ release, className }: { release: Release; className?: string }) {
  const items = PLATFORMS.filter((p) => release.links[p.key]);
  return (
    <ul className={clsx("divide-y divide-line border-y border-line", className)} aria-label={`Listen to ${release.title}`}>
      {items.map((p) => (
        <li key={p.key}>
          <a
            href={release.links[p.key]}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center justify-between py-2.5 font-mono text-[0.75rem] tracking-[0.12em] uppercase transition-colors hover:text-signal"
          >
            <span>{p.label}</span>
            <span className="text-ash transition-transform duration-300 group-hover:translate-x-1 group-hover:text-signal">↗</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
