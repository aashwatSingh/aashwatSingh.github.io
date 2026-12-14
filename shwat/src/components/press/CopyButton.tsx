"use client";

import { useState } from "react";

export function CopyButton({ text, label = "COPY" }: { text: string; label?: string }) {
  const [state, setState] = useState<"idle" | "done" | "fail">("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("done");
    } catch {
      setState("fail");
    }
    window.setTimeout(() => setState("idle"), 1800);
  };
  return (
    <button type="button" onClick={copy} className="mono-label border border-line-strong px-2.5 py-1 hover:bg-bone hover:text-obsidian">
      <span aria-live="polite">{state === "done" ? "COPIED" : state === "fail" ? "PRESS CTRL+C" : label}</span>
    </button>
  );
}
