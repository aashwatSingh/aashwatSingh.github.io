"use client";

import clsx from "clsx";
import { PlayButton, useIsCurrent } from "@/components/player/PlayButton";
import type { PlayableTrack } from "@/lib/content";
import { formatDurationPadded, pad2 } from "@/lib/format";

function Row({ queue, index }: { queue: PlayableTrack[]; index: number }) {
  const t = queue[index];
  const { isCurrent, playing } = useIsCurrent(t.id);
  return (
    <li
      className={clsx(
        "group grid grid-cols-[2.25rem_1fr_auto_auto] items-center gap-x-3 border-b border-line py-3 transition-colors md:gap-x-5",
        isCurrent && "bg-signal/[0.06]",
      )}
      data-active={playing ? "true" : undefined}
    >
      <PlayButton queue={queue} index={index} variant="icon" />
      <span className="min-w-0">
        <span className={clsx("block truncate font-wide text-base font-black uppercase tracking-tight md:text-lg", isCurrent && "text-signal")}>
          <span className="mono-label mr-3 align-middle">{pad2(index + 1)}</span>
          {t.title}
        </span>
        {t.features.length ? <span className="mono-label block truncate">FT. {t.features.join(", ")}</span> : null}
      </span>
      <span className="mono-label tabular-nums text-bone">{formatDurationPadded(t.duration)}</span>
      {t.spotifyUrl ? (
        <a
          href={t.spotifyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mono-label hidden hover:text-signal sm:block"
          aria-label={`${t.title} on Spotify`}
        >
          SPOTIFY ↗
        </a>
      ) : (
        <span />
      )}
    </li>
  );
}

export function Tracklist({ queue }: { queue: PlayableTrack[] }) {
  return (
    <ol className="border-t border-line" aria-label="Tracklist">
      {queue.map((t, i) => (
        <Row key={t.id} queue={queue} index={i} />
      ))}
    </ol>
  );
}
