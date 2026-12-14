import { artist } from "@/data/artist";
import { videos } from "@/data/videos";
import { liveContacts, liveSocials, releasesNewestFirst } from "./content";
import { formatDateLong, formatDurationPadded } from "./format";
import { SITE_URL } from "./site";

const rule = "-".repeat(64);

export function bioText(): string {
  return [
    artist.name.toUpperCase(),
    `${artist.location} · ${artist.genres.join(" / ")}`,
    rule,
    "SHORT BIO",
    "",
    artist.bio.short,
    "",
    rule,
    "LONG BIO",
    "",
    ...artist.bio.long.flatMap((p) => [p, ""]),
  ].join("\n");
}

export function discographyText(): string {
  const lines = [`${artist.name.toUpperCase()} — DISCOGRAPHY`, rule];
  for (const r of releasesNewestFirst) {
    const runtime = formatDurationPadded(r.tracks.reduce((n, t) => n + t.duration, 0));
    lines.push(
      "",
      `${r.title}`,
      `${r.type === "album" ? "Project" : "Single"} · ${formatDateLong(r.date)} · ${r.tracks.length} track${r.tracks.length > 1 ? "s" : ""} · ${runtime}`,
      `UPC ${r.upc} · ℗ / © ${r.label} · Distributed by ${r.distributor}`,
    );
    for (const t of r.tracks) {
      const ft = t.features?.length ? ` (feat. ${t.features.join(", ")})` : "";
      lines.push(`  ${String(t.n).padStart(2, "0")}. ${t.title}${ft} — ${formatDurationPadded(t.duration)} — ISRC ${t.isrc}`);
    }
    if (r.links.spotify) lines.push(`  Spotify: ${r.links.spotify}`);
    if (r.links.apple) lines.push(`  Apple Music: ${r.links.apple}`);
  }
  return lines.join("\n");
}

export function linksText(): string {
  const lines = [`${artist.name.toUpperCase()} — OFFICIAL LINKS`, rule, `Website: ${SITE_URL}`];
  for (const s of liveSocials) lines.push(`${s.label}: ${s.url}`);
  lines.push("", "VIDEOS", rule);
  for (const v of videos) lines.push(`${v.title} — https://www.youtube.com/watch?v=${v.id}`);
  lines.push("", "CONTACT", rule);
  if (liveContacts.length) for (const c of liveContacts) lines.push(`${c.label}: ${c.email}`);
  else lines.push(`Inquiries: ${SITE_URL}/contact`);
  return lines.join("\n");
}

export function readmeText(files: string[]): string {
  return [
    `${artist.name.toUpperCase()} — PRESS KIT`,
    rule,
    `Generated from ${SITE_URL}/press. Everything in this kit is verified against the`,
    "streaming services and the official YouTube channel.",
    "",
    "CONTENTS",
    ...files.map((f) => `  ${f}`),
    "",
    "USAGE",
    "  Logos: use the files as supplied. Do not recolour, stretch or re-letter the wordmark.",
    "  Cover art may be used to illustrate coverage of the corresponding release.",
  ].join("\n");
}
