import { create } from "zustand";

/** Seconds before the `override` theme restores itself. */
export const OVERRIDE_SECONDS = 45;

interface UIState {
  terminalOpen: boolean;
  openTerminal: () => void;
  closeTerminal: () => void;
  toggleTerminal: () => void;

  /** Epoch ms when the override theme ends, or 0 when it is off. */
  overrideUntil: number;
  setOverride: (on: boolean) => void;

  /** Fullscreen video viewer: the open video and the list it can step through. */
  video: { id: string; list: string[] } | null;
  openVideo: (id: string, list?: string[]) => void;
  closeVideo: () => void;

  /** Number of open overlays that should pause smooth scrolling. */
  scrollLocks: number;
  lockScroll: () => void;
  unlockScroll: () => void;
}

export const useUI = create<UIState>()((set) => ({
  terminalOpen: false,
  openTerminal: () => set({ terminalOpen: true }),
  closeTerminal: () => set({ terminalOpen: false }),
  toggleTerminal: () => set((s) => ({ terminalOpen: !s.terminalOpen })),

  overrideUntil: 0,
  setOverride: (on) => set({ overrideUntil: on ? Date.now() + OVERRIDE_SECONDS * 1000 : 0 }),

  video: null,
  openVideo: (id, list) => set({ video: { id, list: list && list.length ? list : [id] } }),
  closeVideo: () => set({ video: null }),

  scrollLocks: 0,
  lockScroll: () => set((s) => ({ scrollLocks: s.scrollLocks + 1 })),
  unlockScroll: () => set((s) => ({ scrollLocks: Math.max(0, s.scrollLocks - 1) })),
}));
