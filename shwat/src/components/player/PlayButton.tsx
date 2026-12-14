"use client";

import clsx from "clsx";
import type { PlayableTrack } from "@/lib/content";
import { usePlayer } from "./store";

export function useIsCurrent(id: string | undefined) {
  const current = usePlayer((s) => s.queue[s.index]?.id);
  const status = usePlayer((s) => s.status);
  const isCurrent = Boolean(id) && current === id;
  return { isCurrent, playing: isCurrent && (status === "playing" || status === "loading"), status };
}

/** Square glyph used by every play control. */
export function PlayGlyph({ playing, className }: { playing: boolean; className?: string }) {
  return playing ? (
    <svg viewBox="0 0 10 10" className={clsx("size-[0.8em]", className)} aria-hidden="true">
      <rect x="1.5" y="1" width="2.4" height="8" fill="currentColor" />
      <rect x="6.1" y="1" width="2.4" height="8" fill="currentColor" />
    </svg>
  ) : (
    <svg viewBox="0 0 10 10" className={clsx("size-[0.8em]", className)} aria-hidden="true">
      <path d="M2 1 L9 5 L2 9 Z" fill="currentColor" />
    </svg>
  );
}

interface Props {
  queue: PlayableTrack[];
  index?: number;
  className?: string;
  /** Visible label. When omitted, the button is icon-only with an accessible name. */
  label?: string;
  variant?: "bracket" | "icon";
}

/** Plays a preview of `queue[index]`, or toggles it when it is already loaded. */
export function PlayButton({ queue, index = 0, className, label, variant = "bracket" }: Props) {
  const track = queue[index];
  const play = usePlayer((s) => s.play);
  const { playing, isCurrent, status } = useIsCurrent(track?.id);
  if (!track) return null;
  const name = `${playing ? "Pause" : "Play"} preview: ${track.title}`;

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={() => play(queue, index)}
        aria-label={name}
        aria-pressed={playing}
        data-cursor={playing ? "PAUSE" : "PREVIEW"}
        className={clsx(
          "grid size-9 shrink-0 place-items-center border text-[0.8rem] transition-colors duration-300",
          isCurrent ? "border-signal text-signal" : "border-line-strong text-bone hover:border-bone hover:bg-bone hover:text-obsidian",
          className,
        )}
      >
        <PlayGlyph playing={playing} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => play(queue, index)}
      aria-pressed={playing}
      aria-label={label ? undefined : name}
      data-cursor={playing ? "PAUSE" : "PREVIEW"}
      className={clsx("btn-bracket", className)}
    >
      <PlayGlyph playing={playing} className={isCurrent ? "text-signal" : undefined} />
      <span>{label ?? (playing ? "PAUSE" : "PLAY")}</span>
      {isCurrent && status === "error" ? <span className="text-signal">· OFFLINE</span> : null}
    </button>
  );
}
