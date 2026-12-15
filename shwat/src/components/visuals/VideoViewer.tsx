"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { ArrowGlyph, CloseGlyph } from "@/components/ui/glyphs";
import { usePlayer } from "@/components/player/store";
import { getVideo } from "@/lib/content";
import { useUI } from "@/lib/ui-store";
import { videoKindLabel } from "@/data/videos";

/**
 * Fullscreen video viewer. Opening it is the user's click, so the privacy-enhanced YouTube embed
 * loads straight away; nothing from YouTube loads before that. Arrow keys step through the list.
 */
export function VideoViewer() {
  const state = useUI((s) => s.video);
  const dialog = useRef<HTMLDialogElement>(null);
  const video = state ? getVideo(state.id) : undefined;
  const list = useMemo(() => state?.list ?? [], [state]);
  const pos = state ? list.indexOf(state.id) : -1;

  const go = useCallback(
    (step: number) => {
      if (!state || list.length < 2) return;
      const next = list[(pos + step + list.length) % list.length];
      useUI.getState().openVideo(next, list);
    },
    [state, list, pos],
  );

  useLayoutEffect(() => {
    const el = dialog.current;
    if (!el || !state) return;
    if (!el.open) el.showModal();
    usePlayer.getState().pause();
    const { lockScroll, unlockScroll } = useUI.getState();
    lockScroll();
    return () => {
      if (el.open) el.close();
      unlockScroll();
    };
    // Re-run only when the viewer opens or closes, not when stepping between videos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(state)]);

  useEffect(() => {
    if (!state) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state, go]);

  return (
    <dialog
      ref={dialog}
      onClose={() => useUI.getState().closeVideo()}
      aria-label={video ? `Video: ${video.display}` : "Video"}
      className="no-print m-0 h-dvh max-h-none w-screen max-w-none bg-obsidian/97 p-0 text-bone backdrop:bg-obsidian/90"
    >
      {video ? (
        <div className="flex h-full flex-col">
          <div className="shell flex items-center justify-between gap-4 py-4">
            <div className="min-w-0">
              <p className="mono-label text-signal">
                {videoKindLabel[video.kind]} · {video.length}
                {list.length > 1 ? ` · ${String(pos + 1).padStart(2, "0")}/${String(list.length).padStart(2, "0")}` : ""}
              </p>
              <h2 className="truncate font-display text-xl normal-case md:text-3xl">{video.display}</h2>
            </div>
            <button
              type="button"
              onClick={() => useUI.getState().closeVideo()}
              className="mono-label flex h-9 shrink-0 items-center gap-2 border border-line-strong px-3 text-bone hover:bg-bone hover:text-obsidian"
            >
              CLOSE <CloseGlyph />
            </button>
          </div>
          <div className="relative flex flex-1 items-center justify-center px-[var(--gutter)]">
            <div className={video.kind === "short" ? "aspect-[9/16] h-full max-h-[80dvh]" : "aspect-video w-full max-w-[min(100%,calc(78dvh*16/9))]"}>
              <iframe
                key={video.id}
                src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0&playsinline=1&modestbranding=1`}
                title={video.title}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="h-full w-full border border-line bg-carbon"
              />
            </div>
          </div>
          <div className="shell flex items-center justify-between gap-4 py-4">
            <p className="mono-label hidden truncate md:block">{video.title}</p>
            <div className="flex items-center gap-2">
              {list.length > 1 ? (
                <>
                  <button type="button" onClick={() => go(-1)} aria-label="Previous video" className="grid size-9 place-items-center border border-line-strong hover:bg-bone hover:text-obsidian">
                    <ArrowGlyph dir="left" />
                  </button>
                  <button type="button" onClick={() => go(1)} aria-label="Next video" className="grid size-9 place-items-center border border-line-strong hover:bg-bone hover:text-obsidian">
                    <ArrowGlyph />
                  </button>
                </>
              ) : null}
              <a
                href={`https://www.youtube.com/watch?v=${video.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mono-label ml-2 link-line hover:text-bone"
              >
                WATCH ON YOUTUBE ↗
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
