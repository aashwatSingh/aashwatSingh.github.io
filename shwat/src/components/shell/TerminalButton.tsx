"use client";

import clsx from "clsx";
import { useUI } from "@/lib/ui-store";

export function TerminalButton({ className }: { className?: string }) {
  const toggle = useUI((s) => s.toggleTerminal);
  const open = useUI((s) => s.terminalOpen);
  return (
    <button
      type="button"
      onClick={toggle}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-keyshortcuts="`"
      aria-label="Open terminal"
      title="Terminal ( ` )"
      data-cursor="TERMINAL"
      className={clsx(
        "grid h-8 min-w-10 place-items-center border border-line-strong px-2 font-mono text-[0.75rem] text-bone transition-colors hover:border-signal hover:text-signal",
        className,
      )}
    >
      <span>
        &gt;<span className="caret">_</span>
      </span>
    </button>
  );
}
