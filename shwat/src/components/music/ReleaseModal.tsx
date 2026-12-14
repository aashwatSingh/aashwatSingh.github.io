"use client";

import { usePathname, useRouter } from "next/navigation";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { CloseGlyph } from "@/components/ui/glyphs";
import { useUI } from "@/lib/ui-store";

/**
 * The release view as a dialog over the archive (intercepted route). Closing goes back to where the
 * visitor came from; prev/next inside the modal replace history, so one Back always closes it.
 */
export function ReleaseModal({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const matches = /^\/music\/[^/]+$/.test(pathname);

  useLayoutEffect(() => {
    const el = dialog.current;
    if (!el || !matches) return;
    if (!el.open) el.showModal();
    const { lockScroll, unlockScroll } = useUI.getState();
    lockScroll();
    return () => {
      if (el.open) el.close();
      unlockScroll();
    };
  }, [matches]);

  // The slot keeps its last state on unrelated navigations: render nothing once we're elsewhere.
  if (!matches) return null;

  return (
    <dialog
      ref={dialog}
      aria-label="Release file"
      onCancel={(e) => {
        e.preventDefault();
        router.back();
      }}
      className="no-print m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0 text-bone backdrop:bg-obsidian/85 backdrop:backdrop-blur-md"
    >
      <div className="flex h-full flex-col">
        <div className="shell flex shrink-0 items-center justify-between py-4">
          <p className="mono-label">
            <span className="text-signal">FILE OPEN</span> {"// ESC TO CLOSE"}
          </p>
          <button
            type="button"
            onClick={() => router.back()}
            className="mono-label flex h-9 items-center gap-2 border border-line-strong bg-obsidian px-3 text-bone hover:bg-bone hover:text-obsidian"
            autoFocus
          >
            CLOSE <CloseGlyph />
          </button>
        </div>
        <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-line bg-obsidian/96">
          <div className="shell py-10 md:py-14">{children}</div>
        </div>
      </div>
    </dialog>
  );
}
