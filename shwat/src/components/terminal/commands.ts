import { releases } from "@/data/releases";
import { videos } from "@/data/videos";
import { artist, socials } from "@/data/artist";
import { UPCOMING_HREF, upcoming } from "@/data/upcoming";
import { formatDateDots, formatDurationPadded } from "@/lib/format";

/**
 * Pure command interpreter for the hidden terminal. It returns output lines and an optional
 * side effect; the Terminal component performs the effect (play audio, navigate, theme...).
 */

export type Effect =
  | { type: "play"; release: string; track: number }
  | { type: "navigate"; href: string }
  | { type: "watch"; video: string }
  | { type: "override" }
  | { type: "kick" }
  | { type: "restore" }
  | { type: "clear" }
  | { type: "exit" };

export type LineTone = "out" | "dim" | "accent" | "error";
export interface Line {
  text: string;
  tone?: LineTone;
}
export interface Result {
  lines: Line[];
  effect?: Effect;
}

export const COMMANDS: { name: string; usage: string; about: string }[] = [
  { name: "help", usage: "help", about: "list commands" },
  { name: "808", usage: "808", about: "the next album — incoming" },
  { name: "decrypt", usage: "decrypt <file>", about: "try to open an encrypted file" },
  { name: "play", usage: "play [title]", about: "preview a track (latest single by default)" },
  { name: "archive", usage: "archive", about: "list recovered files (alias: ls)" },
  { name: "open", usage: "open <release>", about: "open a release file" },
  { name: "watch", usage: "watch [title]", about: "open a video" },
  { name: "about", usage: "about", about: "artist profile" },
  { name: "socials", usage: "socials", about: "official links" },
  { name: "whoami", usage: "whoami", about: "session info" },
  { name: "clear", usage: "clear", about: "clear the screen" },
  { name: "override", usage: "override", about: "[restricted] corrupt the system" },
  { name: "restore", usage: "restore", about: "return to normal" },
  { name: "exit", usage: "exit", about: "close the terminal" },
];

const ALIASES: Record<string, string> = { "808watt": "808", "808_watt": "808", next: "808",  ls: "archive", dir: "archive", cls: "clear", quit: "exit", q: "exit", "?": "help", man: "help" };

export const COMPLETIONS = [...COMMANDS.map((c) => c.name), "ls"];

function norm(s: string): string {
  return s.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** Does the query name the incoming album ("808", "808 watt", "808_WATT/")? */
export function isUpcoming(query: string): boolean {
  const q = norm(query);
  return q.length > 0 && (norm(upcoming.title).startsWith(q) || norm(upcoming.fileName) === q) && q.startsWith("808");
}

const RELEASE_TEXT = upcoming.releaseDate ? upcoming.releaseDate.slice(0, 10).replaceAll("-", ".") : "[REDACTED]";

/** Find a release by slug, title or file name, forgiving spacing and punctuation. */
export function matchRelease(query: string) {
  const q = norm(query);
  if (!q) return undefined;
  return (
    releases.find((r) => norm(r.slug) === q || norm(r.title) === q || norm(r.fileName) === q) ??
    releases.find((r) => norm(r.title).startsWith(q) || norm(r.slug).startsWith(q)) ??
    // "v1" / "v2" shortcuts
    releases.find((r) => r.type === "album" && norm(r.title).endsWith(q))
  );
}

/** Find a track anywhere in the catalogue by title. Prefers singles for duplicate titles. */
export function matchTrack(query: string) {
  const q = norm(query);
  if (!q) return undefined;
  const all = [...releases].reverse().flatMap((r) => r.tracks.map((t) => ({ release: r, track: t })));
  return all.find((x) => norm(x.track.title) === q) ?? all.find((x) => norm(x.track.title).startsWith(q));
}

export function complete(input: string): string {
  const parts = input.split(/\s+/);
  if (parts.length === 1) {
    const hits = COMPLETIONS.filter((c) => c.startsWith(parts[0].toLowerCase()));
    return hits.length === 1 ? `${hits[0]} ` : input;
  }
  const [cmd, ...rest] = parts;
  const partial = rest.join(" ");
  const pool =
    cmd === "open" || cmd === "decrypt"
      ? [upcoming.slug, ...(cmd === "open" ? releases.map((r) => r.slug) : [])]
      : cmd === "play"
        ? releases.flatMap((r) => r.tracks.map((t) => t.title.toLowerCase()))
        : cmd === "watch"
          ? videos.map((v) => v.display.toLowerCase())
          : [];
  const hits = [...new Set(pool.filter((p) => p.toLowerCase().startsWith(partial.toLowerCase())))];
  return hits.length === 1 ? `${cmd} ${hits[0]}` : input;
}

export function run(raw: string): Result {
  const input = raw.trim();
  if (!input) return { lines: [] };
  const [head, ...args] = input.split(/\s+/);
  const name = ALIASES[head.toLowerCase()] ?? head.toLowerCase();
  const arg = args.join(" ");

  switch (name) {
    case "help":
      return {
        lines: [
          { text: "AVAILABLE COMMANDS", tone: "accent" },
          ...COMMANDS.map((c) => ({ text: `  ${c.usage.padEnd(18)} ${c.about}` })),
          { text: "TAB completes · ↑↓ history · ESC closes", tone: "dim" },
        ],
      };

    case "archive": {
      return {
        lines: [
          { text: "/ARCHIVE — RECOVERED FILES", tone: "accent" },
          { text: `  ----.--.--  ${`${upcoming.fileName}/`.padEnd(18)} ?? TRK  ENCRYPTED`, tone: "error" },
          ...[...releases].reverse().map((r) => ({
            text: `  ${formatDateDots(r.date)}  ${r.fileName.padEnd(18)} ${String(r.tracks.length).padStart(2, "0")} TRK  ${r.integrity}`,
          })),
          { text: "open <release> to read a file · play <title> to preview", tone: "dim" },
        ],
      };
    }

    case "open": {
      if (!arg) return { lines: [{ text: "usage: open <release>   e.g. open the storm", tone: "error" }] };
      if (isUpcoming(arg)) {
        return { lines: [{ text: `opening ${upcoming.fileName}/ … contents encrypted`, tone: "dim" }], effect: { type: "navigate", href: UPCOMING_HREF } };
      }
      const r = matchRelease(arg);
      if (!r) return { lines: [{ text: `open: ${arg}: no such file in /ARCHIVE`, tone: "error" }] };
      return { lines: [{ text: `opening ${r.fileName} …`, tone: "dim" }], effect: { type: "navigate", href: `/music/${r.slug}` } };
    }

    case "play": {
      if (!arg) {
        const latest = [...releases].sort((a, b) => b.date.localeCompare(a.date))[0];
        return {
          lines: [{ text: `» ${latest.tracks[0].title} — preview`, tone: "accent" }],
          effect: { type: "play", release: latest.slug, track: 0 },
        };
      }
      if (isUpcoming(arg)) {
        return { lines: [{ text: `play: ${upcoming.fileName}: encrypted. no previews before release`, tone: "error" }] };
      }
      const hit = matchTrack(arg);
      if (hit) {
        return {
          lines: [{ text: `» ${hit.track.title} (${formatDurationPadded(hit.track.duration)}) — ${hit.release.title}`, tone: "accent" }],
          effect: { type: "play", release: hit.release.slug, track: hit.track.n - 1 },
        };
      }
      const r = matchRelease(arg);
      if (r) return { lines: [{ text: `» ${r.title}`, tone: "accent" }], effect: { type: "play", release: r.slug, track: 0 } };
      return { lines: [{ text: `play: ${arg}: track not found. try 'archive'`, tone: "error" }] };
    }

    case "watch": {
      const q = norm(arg);
      const v = q ? videos.find((x) => norm(x.display) === q) ?? videos.find((x) => norm(x.display).startsWith(q)) : videos[0];
      if (!v) return { lines: [{ text: `watch: ${arg}: no such video`, tone: "error" }] };
      return { lines: [{ text: `» ${v.title}`, tone: "accent" }], effect: { type: "watch", video: v.id } };
    }

    case "808":
      return {
        lines: [
          { text: `${upcoming.fileName}/ — INCOMING`, tone: "accent" },
          { text: `TYPE       ALBUM` },
          { text: `ARTIST     ${artist.name}` },
          { text: `RELEASE    ${RELEASE_TEXT}` },
          { text: `TRACKLIST  ████████ ENCRYPTED` },
          { text: `STATUS     ENCRYPTED · CHARGING` },
          { text: `» 808 W pushed. open 808 for the transmission`, tone: "dim" },
        ],
        effect: { type: "kick" },
      };

    case "decrypt": {
      if (!arg) return { lines: [{ text: `usage: decrypt <file>   e.g. decrypt ${upcoming.fileName}`, tone: "error" }] };
      if (isUpcoming(arg)) {
        return {
          lines: [
            { text: `decrypting ${upcoming.fileName}/ …`, tone: "dim" },
            { text: "ACCESS DENIED — the key is released with the album", tone: "error" },
            { text: "follow for the drop: socials", tone: "dim" },
          ],
        };
      }
      const r = matchRelease(arg);
      if (r) return { lines: [{ text: `${r.fileName}: already decrypted. try 'open ${r.slug}'`, tone: "dim" }] };
      return { lines: [{ text: `decrypt: ${arg}: no such file`, tone: "error" }] };
    }

    case "about":
      return {
        lines: [
          { text: artist.name, tone: "accent" },
          { text: `LOCATION   ${artist.location}` },
          { text: `GENRE      ${artist.genres.join(" / ")}` },
          { text: `FILES      ${releases.length} releases · ${releases.reduce((n, r) => n + r.tracks.length, 0)} tracks` },
          { text: artist.bio.short, tone: "dim" },
        ],
        effect: undefined,
      };

    case "socials":
      return {
        lines: [
          { text: "OFFICIAL CHANNELS", tone: "accent" },
          ...socials.filter((s) => s.url).map((s) => ({ text: `  ${s.label.padEnd(14)} ${s.url}` })),
        ],
      };

    case "whoami":
      return {
        lines: [
          { text: "guest@shwat — read-only access", tone: "out" },
          { text: "clearance: LISTENER", tone: "dim" },
        ],
      };

    case "clear":
      return { lines: [], effect: { type: "clear" } };

    case "override":
      return {
        lines: [
          { text: "WARNING: integrity checks disabled", tone: "error" },
          { text: "SYSTEM OVERRIDE ENGAGED — type 'restore' to recover", tone: "accent" },
        ],
        effect: { type: "override" },
      };

    case "restore":
      return { lines: [{ text: "system restored. integrity 100%", tone: "dim" }], effect: { type: "restore" } };

    case "exit":
      return { lines: [], effect: { type: "exit" } };

    case "sudo":
      return { lines: [{ text: "guest is not in the sudoers file. this incident will be reported.", tone: "error" }] };

    default:
      return { lines: [{ text: `${head}: command not found. type 'help'`, tone: "error" }] };
  }
}
