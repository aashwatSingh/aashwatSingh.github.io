import { releases } from "@/data/releases";
import { videos } from "@/data/videos";
import { contacts, socials } from "@/data/artist";
import type { Release, Track, Video } from "@/data/types";

/**
 * Placeholders (unverified or missing content) show in development, clearly labelled, and are
 * hidden from production builds. Set NEXT_PUBLIC_SHOW_PLACEHOLDERS=1 to preview them in production.
 */
export const SHOW_PLACEHOLDERS =
  process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_SHOW_PLACEHOLDERS === "1";

export function visible<T extends { placeholder?: boolean }>(items: readonly T[], show = SHOW_PLACEHOLDERS): T[] {
  return items.filter((item) => show || !item.placeholder);
}

export function hasAny<T extends { placeholder?: boolean }>(items: readonly T[], show = SHOW_PLACEHOLDERS): boolean {
  return visible(items, show).length > 0;
}

/** Social links with a verified url, in display order. */
export const liveSocials = socials.filter((s): s is typeof s & { url: string } => Boolean(s.url));
/** Contact channels with a verified address. */
export const liveContacts = contacts.filter((c): c is typeof c & { email: string } => Boolean(c.email));

/** Releases, newest first. */
export const releasesNewestFirst: Release[] = [...releases].sort((a, b) => b.date.localeCompare(a.date));
export const latestRelease: Release = releasesNewestFirst[0];

export function getRelease(slug: string): Release | undefined {
  return releases.find((r) => r.slug === slug);
}

export function releaseYears(): { year: string; releases: Release[] }[] {
  const byYear = new Map<string, Release[]>();
  for (const r of releasesNewestFirst) {
    const y = r.date.slice(0, 4);
    byYear.set(y, [...(byYear.get(y) ?? []), r]);
  }
  return [...byYear.entries()].map(([year, list]) => ({ year, releases: list }));
}

export function neighbours(slug: string): { prev?: Release; next?: Release } {
  const i = releases.findIndex((r) => r.slug === slug);
  return { prev: releases[i - 1], next: releases[i + 1] };
}

export function getVideo(id: string): Video | undefined {
  return videos.find((v) => v.id === id);
}

export function videosFor(release: Release): Video[] {
  return videos.filter((v) => v.release === release.slug && (release.videos ?? []).includes(v.id));
}

export interface PlayableTrack {
  id: string;
  title: string;
  features: string[];
  release: string;
  releaseTitle: string;
  cover: string;
  duration: number;
  src: string;
  source: "artist" | "deezer";
  spotifyUrl?: string;
  deezerUrl: string;
}

export function toPlayable(release: Release, track: Track): PlayableTrack {
  return {
    id: track.isrc,
    title: track.title,
    features: track.features ?? [],
    release: release.slug,
    releaseTitle: release.title,
    cover: release.cover,
    duration: track.duration,
    src: track.preview ?? `/api/preview/${track.isrc}`,
    source: track.preview ? "artist" : "deezer",
    spotifyUrl: track.spotifyId ? `https://open.spotify.com/track/${track.spotifyId}` : release.links.spotify,
    deezerUrl: `https://www.deezer.com/track/${track.deezerId}`,
  };
}

export function releaseQueue(release: Release): PlayableTrack[] {
  return release.tracks.map((t) => toPlayable(release, t));
}

/** Every track in the catalogue, newest release first. */
export function catalogueQueue(): PlayableTrack[] {
  return releasesNewestFirst.flatMap(releaseQueue);
}

export function findTrackByIsrc(isrc: string): { release: Release; track: Track } | undefined {
  for (const release of releases) {
    const track = release.tracks.find((t) => t.isrc === isrc);
    if (track) return { release, track };
  }
  return undefined;
}
