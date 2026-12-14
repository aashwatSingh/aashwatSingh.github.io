"use client";

import clsx from "clsx";
import { CorruptImage } from "@/components/ui/CorruptImage";
import { videoKindLabel } from "@/data/videos";
import type { Video } from "@/data/types";
import { useUI } from "@/lib/ui-store";

/** A video thumbnail that opens the fullscreen viewer. */
export function VideoTile({
  video,
  list,
  sizes,
  className,
  aspect = "aspect-video",
  image,
  titleClassName,
  eager,
}: {
  video: Video;
  list: string[];
  sizes: string;
  className?: string;
  aspect?: string;
  /** Override the image (e.g. a mid-video still). */
  image?: string;
  titleClassName?: string;
  /** Load the image immediately (for a tile above the fold). */
  eager?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => useUI.getState().openVideo(video.id, list)}
      data-cursor="WATCH"
      aria-label={`Watch ${video.title}`}
      className={clsx("group block w-full text-left", className)}
    >
      <span className={clsx("relative block", aspect)}>
        <CorruptImage src={image ?? video.thumb} alt="" sizes={sizes} eager={eager} className="absolute inset-0" imgClassName="brightness-[0.85] group-hover:brightness-100" />
        <span className="absolute top-3 left-3 bg-obsidian/80 px-2 py-1 font-mono text-[0.625rem] tracking-[0.14em] text-bone backdrop-blur">
          {videoKindLabel[video.kind]}
        </span>
        <span className="absolute right-3 bottom-3 grid size-12 place-items-center border border-bone/60 bg-obsidian/40 text-bone backdrop-blur transition-colors group-hover:border-signal group-hover:bg-signal group-hover:text-obsidian">
          <svg viewBox="0 0 10 10" className="size-3" aria-hidden="true">
            <path d="M2 1 L9 5 L2 9 Z" fill="currentColor" />
          </svg>
        </span>
      </span>
      <span className="mt-3 flex items-baseline justify-between gap-4">
        <span className={clsx("min-w-0 font-wide text-lg font-black uppercase leading-none tracking-tight [overflow-wrap:anywhere]", titleClassName)}>{video.display}</span>
        <span className="mono-label shrink-0">{video.length}</span>
      </span>
    </button>
  );
}
