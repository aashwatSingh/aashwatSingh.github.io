"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, m } from "framer-motion";
import { useEffect } from "react";
import { formatDuration } from "@/lib/format";
import { CloseGlyph } from "@/components/ui/glyphs";
import { PlayGlyph } from "./PlayButton";
import { usePlayer } from "./store";
import { Waveform } from "./Waveform";

function Ctrl({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="grid size-9 place-items-center text-chrome transition-colors hover:text-bone disabled:opacity-30 disabled:hover:text-chrome"
    >
      {children}
    </button>
  );
}

/** Persistent preview player. Appears once something is playing and survives navigation. */
export function PlayerDock() {
  const track = usePlayer((s) => s.queue[s.index]);
  const status = usePlayer((s) => s.status);
  const time = usePlayer((s) => s.time);
  const duration = usePlayer((s) => s.duration);
  const index = usePlayer((s) => s.index);
  const length = usePlayer((s) => s.queue.length);
  const volume = usePlayer((s) => s.volume);
  const muted = usePlayer((s) => s.muted);
  const { toggle, next, prev, seek, setVolume, toggleMute, close } = usePlayer.getState();
  const playing = status === "playing" || status === "loading";

  useEffect(() => {
    document.documentElement.style.setProperty("--dock-h", track ? "4.5rem" : "0px");
  }, [track]);

  return (
    <AnimatePresence>
      {track ? (
        <m.section
          key="dock"
          aria-label="Preview player"
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="no-print fixed inset-x-0 bottom-0 z-50 border-t border-line bg-obsidian/92 backdrop-blur-md"
        >
          {/* thin progress line for small screens */}
          <div className="absolute inset-x-0 top-0 h-px bg-line md:hidden" aria-hidden="true">
            <div className="h-full bg-signal" style={{ width: `${duration ? (time / duration) * 100 : 0}%` }} />
          </div>
          <div className="shell flex h-18 items-center gap-3 md:gap-5">
            <Link
              href={`/music/${track.release}`}
              className="relative size-11 shrink-0 overflow-hidden"
              aria-label={`Open ${track.releaseTitle}`}
            >
              <Image src={track.cover} alt="" fill sizes="44px" className="object-cover" />
            </Link>

            <div className="min-w-0 flex-1 md:w-56 md:flex-none lg:w-64">
              <p className="truncate font-wide text-sm font-black uppercase tracking-tight" aria-live="polite">
                {track.title}
              </p>
              <p className="mono-label truncate">
                {status === "error" ? (
                  <span className="text-signal">PREVIEW OFFLINE</span>
                ) : (
                  <>
                    {track.releaseTitle}
                    {track.features.length ? ` · FT. ${track.features.join(", ")}` : ""}
                  </>
                )}
              </p>
            </div>

            <div className="flex items-center">
              <span className="hidden sm:contents">
                <Ctrl label="Previous track" onClick={prev} disabled={index === 0 && time < 3}>
                  <svg viewBox="0 0 10 10" className="size-3" aria-hidden="true"><path d="M8.5 1 L3 5 L8.5 9 Z M1.5 1 H3 V9 H1.5 Z" fill="currentColor" /></svg>
                </Ctrl>
              </span>
              <button
                type="button"
                onClick={toggle}
                aria-label={playing ? "Pause" : "Play"}
                className="grid size-11 place-items-center border border-line-strong text-bone transition-colors hover:border-bone hover:bg-bone hover:text-obsidian"
              >
                <PlayGlyph playing={playing} />
              </button>
              <span className="hidden sm:contents">
                <Ctrl label="Next track" onClick={next} disabled={index + 1 >= length}>
                  <svg viewBox="0 0 10 10" className="size-3" aria-hidden="true"><path d="M1.5 1 L7 5 L1.5 9 Z M7 1 H8.5 V9 H7 Z" fill="currentColor" /></svg>
                </Ctrl>
              </span>
            </div>

            <div className="relative hidden h-10 flex-1 md:block">
              <Waveform className="absolute inset-0 h-full w-full" />
              <input
                type="range"
                min={0}
                max={duration || 30}
                step={0.1}
                value={Math.min(time, duration || 30)}
                onChange={(e) => seek(Number(e.target.value))}
                aria-label="Seek"
                aria-valuetext={`${formatDuration(time)} of ${formatDuration(duration || 30)}`}
                className="absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent opacity-0 focus-visible:opacity-100 [&::-webkit-slider-thumb]:h-10 [&::-webkit-slider-thumb]:w-px [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:bg-bone"
              />
              <div
                className="pointer-events-none absolute inset-y-0 w-px bg-bone/80"
                style={{ left: `${duration ? (time / duration) * 100 : 0}%` }}
                aria-hidden="true"
              />
            </div>

            <p className="mono-label hidden w-24 text-right tabular-nums lg:block">
              {formatDuration(time)} / {formatDuration(duration || 30)}
            </p>

            <div className="hidden items-center gap-2 xl:flex">
              <button type="button" onClick={toggleMute} className="mono-label w-10 text-left hover:text-bone" aria-pressed={muted}>
                {muted ? "MUTED" : "VOL"}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={muted ? 0 : volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="Volume"
                className="h-px w-20 cursor-pointer appearance-none bg-line-strong accent-signal [&::-webkit-slider-thumb]:size-2.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:bg-bone"
              />
            </div>

            <div className="hidden flex-col items-end gap-0.5 lg:flex">
              {track.source === "deezer" ? (
                <a href={track.deezerUrl} target="_blank" rel="noopener noreferrer" className="mono-label link-line hover:text-bone">
                  PREVIEW 0:30 · VIA DEEZER ↗
                </a>
              ) : (
                <span className="mono-label">ARTIST PREVIEW</span>
              )}
              {track.spotifyUrl ? (
                <a
                  href={track.spotifyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`mono-label link-line hover:text-bone ${status === "error" ? "text-signal" : ""}`}
                >
                  {status === "error" ? "OPEN IN SPOTIFY ↗" : `FULL TRACK ${formatDuration(track.duration)} ↗`}
                </a>
              ) : null}
            </div>

            <button type="button" onClick={close} aria-label="Close player" className="grid size-9 place-items-center text-chrome hover:text-bone">
              <CloseGlyph />
            </button>
          </div>
        </m.section>
      ) : null}
    </AnimatePresence>
  );
}
