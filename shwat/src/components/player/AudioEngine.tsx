"use client";

import { useEffect, useRef } from "react";
import { attachAudio } from "./engine";
import { usePlayer } from "./store";

/** The one <audio> element. Mirrors its events into the player store and the Media Session. */
export function AudioEngine() {
  const ref = useRef<HTMLAudioElement>(null);
  const track = usePlayer((s) => s.queue[s.index]);

  useEffect(() => {
    const audio = ref.current;
    if (!audio) return;
    attachAudio(audio);
    audio.volume = usePlayer.getState().volume;
    const { sync } = usePlayer.getState();

    const onTime = () => sync({ time: audio.currentTime });
    const onDuration = () => {
      if (Number.isFinite(audio.duration)) sync({ duration: audio.duration });
    };
    const onPlaying = () => sync({ status: "playing" });
    const onPause = () => {
      if (usePlayer.getState().status !== "error") sync({ status: "paused" });
    };
    const onWaiting = () => sync({ status: "loading" });
    const onError = () => {
      if (audio.getAttribute("src")) sync({ status: "error" });
    };
    const onEnded = () => {
      const { queue, index, next } = usePlayer.getState();
      if (index + 1 < queue.length) next();
      else sync({ status: "paused", time: 0 });
    };

    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("durationchange", onDuration);
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("error", onError);
    audio.addEventListener("ended", onEnded);
    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("durationchange", onDuration);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("error", onError);
      audio.removeEventListener("ended", onEnded);
      attachAudio(null);
    };
  }, []);

  // Lock-screen / hardware media keys.
  useEffect(() => {
    if (!track || !("mediaSession" in navigator)) return;
    const origin = window.location.origin;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: ["SHWAT ZPYTFXRE", ...track.features].join(", "),
      album: track.releaseTitle,
      artwork: [{ src: `${origin}${track.cover}`, sizes: "1400x1400", type: "image/jpeg" }],
    });
    const p = usePlayer.getState();
    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ["play", () => p.toggle()],
      ["pause", () => p.pause()],
      ["nexttrack", () => p.next()],
      ["previoustrack", () => p.prev()],
      ["seekto", (d) => d.seekTime != null && p.seek(d.seekTime)],
    ];
    for (const [action, handler] of handlers) {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        /* unsupported action */
      }
    }
  }, [track]);

  return <audio ref={ref} crossOrigin="anonymous" preload="none" hidden />;
}
