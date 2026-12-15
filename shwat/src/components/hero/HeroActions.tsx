"use client";

import Link from "next/link";
import { usePlayer } from "@/components/player/store";
import { useIsCurrent, PlayGlyph } from "@/components/player/PlayButton";
import { UPCOMING_HREF, upcoming } from "@/data/upcoming";
import type { PlayableTrack } from "@/lib/content";
import { useUI } from "@/lib/ui-store";

/** 808 WATT (the next album) first, then LISTEN NOW / WATCH from the current catalogue. */
export function HeroActions({ queue, videoId, videoList }: { queue: PlayableTrack[]; videoId: string; videoList: string[] }) {
  const play = usePlayer((s) => s.play);
  const { playing } = useIsCurrent(queue[0]?.id);
  return (
    <div className="flex flex-wrap gap-2.5">
      <Link href={UPCOMING_HREF} className="btn-bracket border-signal" data-cursor="INCOMING">
        <span className="pulse-dot inline-block size-1.5 bg-signal" aria-hidden="true" />
        {upcoming.title}
        <span className="text-signal">INCOMING</span>
      </Link>
      <button type="button" className="btn-bracket" onClick={() => play(queue, 0)} data-cursor={playing ? "PAUSE" : "PREVIEW"} aria-pressed={playing}>
        <PlayGlyph playing={playing} className="text-signal" />
        {playing ? "PAUSE" : "LISTEN NOW"}
      </button>
      <button type="button" className="btn-bracket" onClick={() => useUI.getState().openVideo(videoId, videoList)} data-cursor="WATCH">
        WATCH
      </button>
    </div>
  );
}
