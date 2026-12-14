"use client";

import { AnimatePresence, m } from "framer-motion";
import { useEffect, useState } from "react";
import { useUI } from "@/lib/ui-store";

/**
 * Applies the `override` theme (html[data-theme="override"]) while it is active, shows the banner
 * with a countdown, and restores the normal theme after OVERRIDE_SECONDS.
 */
export function OverrideController() {
  const until = useUI((s) => s.overrideUntil);
  const setOverride = useUI((s) => s.setOverride);
  const [left, setLeft] = useState(0);

  useEffect(() => {
    const html = document.documentElement;
    if (!until) {
      delete html.dataset.theme;
      return;
    }
    html.dataset.theme = "override";
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setLeft(remaining);
      if (remaining === 0) setOverride(false);
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => {
      window.clearInterval(id);
      delete html.dataset.theme;
    };
  }, [until, setOverride]);

  return (
    <AnimatePresence>
      {until ? (
        <m.div
          key="override"
          role="status"
          initial={{ y: "-100%" }}
          animate={{ y: 0 }}
          exit={{ y: "-100%" }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="no-print fixed inset-x-0 top-0 z-[80] flex items-center justify-between gap-4 bg-signal px-[var(--gutter)] py-2 font-mono text-[0.6875rem] tracking-[0.14em] text-obsidian"
        >
          <span className="truncate">
            SYSTEM OVERRIDE ACTIVE <span className="hidden sm:inline">· INTEGRITY CHECKS DISABLED</span> · AUTO-RESTORE IN{" "}
            <span className="tabular-nums">0:{String(left).padStart(2, "0")}</span>
          </span>
          <button
            type="button"
            onClick={() => setOverride(false)}
            className="shrink-0 border border-obsidian px-2 py-0.5 hover:bg-obsidian hover:text-signal"
          >
            RESTORE
          </button>
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}
