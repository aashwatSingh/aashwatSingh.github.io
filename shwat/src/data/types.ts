/**
 * Content types for the site. Everything shown on the site comes from the files in src/data.
 *
 * Rule: only verified facts go in. Anything not yet confirmed is either `null` (hidden everywhere)
 * or marked `placeholder: true` (shown, clearly labelled, in development only; hidden in production).
 */

export type ReleaseType = "single" | "album";

/** Story state of a release inside "the archive" (a design device, not a claim about the music). */
export type Integrity = "RECOVERED" | "CORRUPT" | "RESTORED";

export interface Credit {
  role: string;
  name: string;
  /** Where the credit was verified, e.g. "Spotify credits" or "official lyric video title". */
  source?: string;
  placeholder?: boolean;
}

export interface Track {
  n: number;
  title: string;
  /** Length in seconds, as distributed. */
  duration: number;
  isrc: string;
  /** Deezer track id, used to resolve the official 30-second preview. */
  deezerId: number;
  spotifyId?: string;
  /** Featured artists as credited by the streaming services. */
  features?: string[];
  credits?: Credit[];
  /**
   * Optional preview clip supplied by the artist, e.g. "/audio/QZNMX2654542.mp3".
   * When set, the player uses it instead of the Deezer preview.
   */
  preview?: string;
}

export interface ReleaseLinks {
  spotify?: string;
  apple?: string;
  audiomack?: string;
  deezer?: string;
  unitedmasters?: string;
  youtube?: string;
}

export interface Release {
  slug: string;
  /** Title exactly as distributed. */
  title: string;
  type: ReleaseType;
  /** Release date as listed on Spotify (YYYY-MM-DD). */
  date: string;
  cover: string;
  /** Accent sampled from the cover, used for glows only. */
  accent: string;
  /** Archive "file name" used by the file-system UI. */
  fileName: string;
  upc: string;
  label: string;
  distributor: string;
  integrity: Integrity;
  /** One factual line about the release. */
  summary: string;
  links: ReleaseLinks;
  tracks: Track[];
  credits: Credit[];
  /** YouTube ids of videos made for this release. */
  videos?: string[];
}

/** `video` means a music video: only uploads titled "….mp4" (CITY CLEAR.mp4). */
export type VideoKind = "video" | "visualizer" | "lyric" | "short";

export interface Video {
  id: string;
  /** Title exactly as uploaded to YouTube. */
  title: string;
  /** Short display title. */
  display: string;
  kind: VideoKind;
  /** Length as shown on YouTube. */
  length: string;
  /** Uploaded thumbnail. */
  thumb: string;
  /** Mid-video still, for uploads whose thumbnail repeats the cover art. */
  still?: string;
  release?: string;
  credit?: string;
}

export interface Photo {
  src: string | null;
  alt: string;
  caption: string;
  credit: string | null;
  width: number;
  height: number;
  /** Shown in press downloads. */
  downloadable?: boolean;
  placeholder?: boolean;
}

export interface PressItem {
  outlet: string;
  title: string;
  url: string;
  date: string;
  placeholder?: boolean;
}

export interface SocialLink {
  id: "spotify" | "apple" | "youtube" | "audiomack" | "deezer" | "unitedmasters" | "instagram" | "tiktok";
  label: string;
  handle: string | null;
  url: string | null;
}

export interface ContactChannel {
  id: "booking" | "collaborations" | "business" | "press";
  label: string;
  description: string;
  email: string | null;
}
