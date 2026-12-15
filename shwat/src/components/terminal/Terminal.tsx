"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CloseGlyph } from "@/components/ui/glyphs";
import { usePlayer } from "@/components/player/store";
import { getRelease, releaseQueue } from "@/lib/content";
import { playKick } from "@/lib/kick";
import { useUI } from "@/lib/ui-store";
import { complete, run, type Effect, type Line } from "./commands";

const WELCOME: Line[] = [
  { text: "SHWAT//OS ARCHIVE TERMINAL", tone: "accent" },
  { text: "read-only session. type 'help' for commands, ESC to exit.", tone: "dim" },
];

const TONES: Record<NonNullable<Line["tone"]>, string> = {
  out: "text-bone",
  dim: "text-ash",
  accent: "text-signal",
  error: "text-[#ff4d6d]",
};

/** Optional command line for exploring the archive. Opened with the >_ button or the ` key. */
export function Terminal() {
  const open = useUI((s) => s.terminalOpen);
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const output = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [lines, setLines] = useState<Line[]>(WELCOME);
  const [value, setValue] = useState("");
  const history = useRef<string[]>([]);
  const cursor = useRef(-1);

  // Global shortcut: backtick toggles, unless typing in a field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "`" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) && t !== input.current) return;
      e.preventDefault();
      useUI.getState().toggleTerminal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useLayoutEffect(() => {
    const el = dialog.current;
    if (!el || !open) return;
    if (!el.open) el.showModal();
    const { lockScroll, unlockScroll } = useUI.getState();
    lockScroll();
    input.current?.focus();
    return () => {
      if (el.open) el.close();
      unlockScroll();
    };
  }, [open]);

  useEffect(() => {
    output.current?.scrollTo({ top: output.current.scrollHeight });
  }, [lines]);

  const perform = (effect: Effect | undefined) => {
    if (!effect) return;
    const ui = useUI.getState();
    switch (effect.type) {
      case "play": {
        const release = getRelease(effect.release);
        if (release) usePlayer.getState().play(releaseQueue(release), effect.track);
        break;
      }
      case "kick":
        playKick();
        break;
      case "navigate":
        ui.closeTerminal();
        router.push(effect.href);
        break;
      case "watch":
        ui.closeTerminal();
        ui.openVideo(effect.video);
        break;
      case "override":
        ui.setOverride(true);
        break;
      case "restore":
        ui.setOverride(false);
        break;
      case "clear":
        setLines([]);
        break;
      case "exit":
        ui.closeTerminal();
        break;
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = value;
    setValue("");
    cursor.current = -1;
    if (cmd.trim()) history.current = [cmd, ...history.current.filter((h) => h !== cmd)].slice(0, 30);
    const result = run(cmd);
    setLines((prev) => [...prev, { text: `guest@shwat:~$ ${cmd}`, tone: "dim" }, ...result.lines]);
    perform(result.effect);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      setValue((v) => complete(v));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const next = Math.min(cursor.current + 1, history.current.length - 1);
      if (next >= 0) {
        cursor.current = next;
        setValue(history.current[next]);
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = cursor.current - 1;
      cursor.current = Math.max(next, -1);
      setValue(next >= 0 ? history.current[next] : "");
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
    }
  };

  return (
    <dialog
      ref={dialog}
      onClose={() => useUI.getState().closeTerminal()}
      onClick={(e) => {
        if (e.target === dialog.current) useUI.getState().closeTerminal();
      }}
      aria-label="Terminal"
      className="no-print fixed inset-x-0 top-auto bottom-0 m-0 h-[min(70dvh,34rem)] max-h-none w-full max-w-none border-t border-signal/60 bg-obsidian/96 p-0 shadow-[0_-30px_80px_-20px_rgb(255_0_128/0.25)] md:inset-x-auto md:top-[12vh] md:bottom-auto md:left-1/2 md:h-[min(70dvh,36rem)] md:w-[min(56rem,92vw)] md:-translate-x-1/2 md:border"
    >
      <div className="flex h-full flex-col font-mono text-[0.8125rem] leading-relaxed" onClick={() => input.current?.focus()}>
        <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
          <p className="mono-label">
            <span className="text-signal">●</span> TTY/01 — guest@shwat
          </p>
          <button
            type="button"
            onClick={() => useUI.getState().closeTerminal()}
            className="mono-label flex items-center gap-2 hover:text-bone"
          >
            ESC <CloseGlyph />
          </button>
        </div>
        <div ref={output} data-lenis-prevent className="flex-1 overflow-y-auto px-4 py-3" role="log" aria-live="polite" aria-label="Terminal output">
          {lines.map((l, i) => (
            <p key={i} className={clsx("break-words whitespace-pre-wrap", TONES[l.tone ?? "out"])}>
              {l.text || " "}
            </p>
          ))}
        </div>
        <form onSubmit={submit} className="flex items-center gap-2 border-t border-line px-4 py-3">
          <label htmlFor="terminal-input" className="shrink-0 text-signal">
            guest@shwat:~$
          </label>
          <input
            ref={input}
            id="terminal-input"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={onKeyDown}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
            aria-describedby="terminal-hint"
            className="min-w-0 flex-1 bg-transparent text-bone caret-signal outline-none"
          />
          <span id="terminal-hint" className="sr-only">
            Type help and press Enter. Tab completes, arrow keys browse history, Escape closes.
          </span>
        </form>
      </div>
    </dialog>
  );
}
