import clsx from "clsx";
import Image from "next/image";
import { socials } from "@/data/artist";
import { upcoming } from "@/data/upcoming";
import { SHOW_PLACEHOLDERS } from "@/lib/content";

/** Black redaction bar with a spoken equivalent. */
export function Redacted({ width = "5rem", label = "Encrypted" }: { width?: string; label?: string }) {
  return (
    <>
      <span aria-hidden="true" className="inline-block h-[0.85em] translate-y-[0.1em] bg-bone/85" style={{ width }} />
      <span className="sr-only">{label}</span>
    </>
  );
}

/** Cover slot: the artwork once it is set in src/data/upcoming.ts, a locked file until then. */
export function EncryptedCover({ className, sizes = "(min-width: 768px) 40vw, 100vw" }: { className?: string; sizes?: string }) {
  if (upcoming.cover) {
    return (
      <div className={clsx("relative aspect-square overflow-hidden bg-carbon", className)}>
        <Image src={upcoming.cover} alt={`${upcoming.title} cover art`} fill sizes={sizes} className="object-cover" />
      </div>
    );
  }
  return (
    <div
      role="img"
      aria-label={`${upcoming.title} cover art: encrypted until release`}
      className={clsx("encrypted-tile relative isolate flex aspect-square flex-col justify-between overflow-hidden border border-line bg-carbon p-4 md:p-5", className)}
    >
      <p className="mono-label flex justify-between gap-3" aria-hidden="true">
        <span className="text-signal">{upcoming.fileName}/</span>
        <span>LOCKED</span>
      </p>
      <p aria-hidden="true" className="font-display text-[31cqw] leading-[0.8] text-transparent [-webkit-text-stroke:1px_rgb(237_237_237/0.55)]">
        808
      </p>
      <p className="mono-label flex justify-between gap-3" aria-hidden="true">
        <span>COVER ART // ENCRYPTED</span>
        <span className="text-bone">0x328</span>
      </p>
    </div>
  );
}

const hex = (n: number) => n.toString(16).toUpperCase().padStart(2, "0");

/** Deterministic noise, so the dump is identical on the server and the client. */
function noise(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

const TITLE = [...`${upcoming.title}`].map((c) => c.charCodeAt(0));

/**
 * Hex dump of the "file": the first row spells the title in ASCII (38 30 38 20 57 41 54 54 is
 * "808 WATT"); the rest is redacted.
 */
export function HexDump({ rows = 8, className }: { rows?: number; className?: string }) {
  const rnd = noise(808);
  const lines = Array.from({ length: rows }, (_, r) => {
    const bytes = Array.from({ length: 16 }, (_, i) => (r === 0 && i < TITLE.length ? TITLE[i] : Math.floor(rnd() * 256)));
    const redact = Array.from({ length: 16 }, (_, i) => !(r === 0 && i < TITLE.length) && rnd() < 0.55);
    return { offset: (r * 16).toString(16).toUpperCase().padStart(4, "0"), bytes, redact };
  });
  return (
    <pre aria-hidden="true" className={clsx("mono-text overflow-hidden text-[0.6875rem] leading-[1.9] text-ash sm:text-[0.75rem] lg:text-[0.875rem]", className)}>
      {lines.map((l, r) => (
        <span key={l.offset} className="block whitespace-pre">
          <span className="text-line-strong">{l.offset}  </span>
          {l.bytes.map((b, i) => (
            <span key={i} className={r === 0 && i < TITLE.length ? "text-signal" : undefined}>
              {l.redact[i] ? "██" : hex(b)}
              {i === 7 ? "  " : " "}
            </span>
          ))}
          <span className="hidden text-line-strong md:inline">
            {" |"}
            {l.bytes.map((b, i) => (r === 0 && i < TITLE.length ? String.fromCharCode(b) : l.redact[i] ? "▒" : ".")).join("")}
            {"|"}
          </span>
        </span>
      ))}
    </pre>
  );
}

const spotify = socials.find((s) => s.id === "spotify")?.url;
const youtube = socials.find((s) => s.id === "youtube")?.url;

/** Pre-save (once a link exists), follow and subscribe. */
export function UpcomingLinks({ className }: { className?: string }) {
  return (
    <div className={clsx("flex flex-wrap gap-2.5", className)}>
      {upcoming.presaveUrl ? (
        <a href={upcoming.presaveUrl} target="_blank" rel="noopener noreferrer" className="btn-bracket">
          <span className="pulse-dot inline-block size-1.5 bg-signal" aria-hidden="true" />
          PRE-SAVE {upcoming.title}
        </a>
      ) : SHOW_PLACEHOLDERS ? (
        <span className="dev-placeholder mono-label inline-flex items-center px-4 text-signal">PRE-SAVE LINK · DEV PLACEHOLDER</span>
      ) : null}
      {spotify ? (
        <a href={spotify} target="_blank" rel="noopener noreferrer" className="btn-bracket">
          FOLLOW ON SPOTIFY <span aria-hidden="true">↗</span>
        </a>
      ) : null}
      {youtube ? (
        <a href={`${youtube}?sub_confirmation=1`} target="_blank" rel="noopener noreferrer" className="btn-bracket">
          SUBSCRIBE ON YOUTUBE <span aria-hidden="true">↗</span>
        </a>
      ) : null}
    </div>
  );
}
