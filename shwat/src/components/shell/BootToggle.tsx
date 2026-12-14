"use client";

import { useStoredValue } from "@/lib/hooks";

export const BOOT_KEY = "shwat:boot";

/** Turns the intro boot sequence on or off for this browser. */
export function BootToggle() {
  const [stored, store] = useStoredValue(BOOT_KEY);
  const on = stored !== "off";
  const flip = () => {
    if (on) {
      store("off");
    } else {
      store(null);
      try {
        sessionStorage.removeItem("shwat:booted");
      } catch {
        /* storage blocked */
      }
    }
  };
  return (
    <button type="button" role="switch" aria-checked={on} onClick={flip} className="mono-label group flex items-center gap-2 hover:text-bone">
      BOOT SEQUENCE
      <span className="inline-flex border border-line-strong">
        <span className={on ? "bg-bone px-1.5 text-obsidian" : "px-1.5"}>ON</span>
        <span className={!on ? "bg-bone px-1.5 text-obsidian" : "px-1.5"}>OFF</span>
      </span>
    </button>
  );
}
