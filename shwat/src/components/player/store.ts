import { create } from "zustand";
import type { PlayableTrack } from "@/lib/content";
import { ensureGraph, getAudio } from "./engine";

export type PlayerStatus = "idle" | "loading" | "playing" | "paused" | "error";

interface PlayerState {
  queue: PlayableTrack[];
  index: number;
  status: PlayerStatus;
  time: number;
  duration: number;
  volume: number;
  muted: boolean;

  /** Load a queue and start playing at `index`. Call from a user gesture. */
  play: (queue: PlayableTrack[], index?: number) => void;
  toggle: () => void;
  pause: () => void;
  next: () => void;
  prev: () => void;
  seek: (seconds: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  close: () => void;
  /** Used by the AudioEngine to mirror element events. */
  sync: (partial: Partial<Pick<PlayerState, "status" | "time" | "duration">>) => void;
}

function start(track: PlayableTrack | undefined) {
  const audio = getAudio();
  if (!audio || !track) return;
  ensureGraph();
  if (!audio.src.endsWith(track.src) || audio.error) {
    audio.src = track.src;
    audio.load();
  }
  audio.play().catch((error: unknown) => {
    if (error instanceof DOMException && error.name === "AbortError") return;
    usePlayer.setState({ status: "error" });
  });
}

export const usePlayer = create<PlayerState>()((set, get) => ({
  queue: [],
  index: 0,
  status: "idle",
  time: 0,
  duration: 0,
  volume: 0.9,
  muted: false,

  play: (queue, index = 0) => {
    const current = get().queue[get().index];
    const target = queue[index];
    if (current && target && current.id === target.id && get().status !== "error") {
      // Same track: toggle instead of restarting.
      get().toggle();
      set({ queue, index });
      return;
    }
    set({ queue, index, status: "loading", time: 0, duration: target ? Math.min(30, target.duration) : 0 });
    start(target);
  },

  toggle: () => {
    const audio = getAudio();
    const { status, queue, index } = get();
    if (!audio || !queue.length) return;
    if (status === "playing" || status === "loading") {
      audio.pause();
    } else {
      set({ status: "loading" });
      start(queue[index]);
    }
  },

  pause: () => getAudio()?.pause(),

  next: () => {
    const { queue, index } = get();
    if (index + 1 >= queue.length) return;
    set({ index: index + 1, status: "loading", time: 0 });
    start(queue[index + 1]);
  },

  prev: () => {
    const audio = getAudio();
    const { queue, index } = get();
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }
    if (index === 0) return;
    set({ index: index - 1, status: "loading", time: 0 });
    start(queue[index - 1]);
  },

  seek: (seconds) => {
    const audio = getAudio();
    if (!audio || !Number.isFinite(seconds)) return;
    audio.currentTime = Math.max(0, Math.min(seconds, audio.duration || seconds));
    set({ time: audio.currentTime });
  },

  setVolume: (volume) => {
    const audio = getAudio();
    const v = Math.max(0, Math.min(1, volume));
    if (audio) {
      audio.volume = v;
      audio.muted = v === 0;
    }
    set({ volume: v, muted: v === 0 });
  },

  toggleMute: () => {
    const audio = getAudio();
    const muted = !get().muted;
    if (audio) audio.muted = muted;
    set({ muted });
  },

  close: () => {
    const audio = getAudio();
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    set({ queue: [], index: 0, status: "idle", time: 0, duration: 0 });
  },

  sync: (partial) => set(partial),
}));

/** The track currently loaded in the player, if any. */
export function useCurrentTrack(): PlayableTrack | undefined {
  return usePlayer((s) => s.queue[s.index]);
}
