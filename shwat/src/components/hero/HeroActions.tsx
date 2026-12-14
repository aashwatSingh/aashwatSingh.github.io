"use client";

import Link from "next/link";
import { usePlayer } from "@/components/player/store";
import { useIsCurrent, PlayGlyph } from "@/components/player/PlayButton";
import type { PlayableTrack } from "@/lib/content";
import { useUI } from "@/lib/ui-store";

/** LISTEN NOW / WATCH / EXPLORE DISCOGRAPHY. */
export function HeroActions({ queue, videoId, videoList }: { queue: PlayableTrack[]; videoId: string; videoList: string[] }) {
  const play = usePlayer((s) => s.play);
  const { playing } = useIsCurrent(queue[0]?.id);
  return (
    <div className="flex flex-wrap gap-2.5">
      <button type="button" className="btn-bracket" onClick={() => play(queue, 0)} data-cursor={playing ? "PAUSE" : "PREVIEW"} aria-pressed={playing}>
        <PlayGlyph playing={playing} className="text-signal" />
        {playing ? "PAUSE" : "LISTEN NOW"}
      </button>
      <button type="button" className="btn-bracket" onClick={() => useUI.getState().openVideo(videoId, videoList)} data-cursor="WATCH">
        WATCH
      </button>
      <Link href="/music" className="btn-bracket" data-cursor="OPEN ARCHIVE">
        EXPLORE DISCOGRAPHY
      </Link>
    </div>
  );
}
