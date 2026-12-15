import type { Video } from "./types";

/**
 * VISUALS — every upload on youtube.com/@shwat_zpytfxre (checked December 2026), newest first.
 * Titles are copied exactly from YouTube. `still` is a mid-video frame for lyric videos, which all
 * use the same uploaded thumbnail.
 *
 * Per the artist: the only music video is CITY CLEAR.mp4. An upload without ".mp4" in its title is
 * never a music video; THE STORM, NOCTURNAL and OVERRIDE are visualizers. A future music video
 * goes in as kind "video" with a title ending in ".mp4" (the unit tests check this).
 * `display` is shown as written (not forced to capitals), so file extensions like .mp4 stay lowercase.
 */
const t = (id: string) => `/media/video/${id}.jpg`;
const s = (id: string) => `/media/video/frames/${id}.jpg`;

export const videos: Video[] = [
  { id: "XC4xewu9cOg", title: "SHWAT ZPYTFXRE - THE STORM", display: "THE STORM", kind: "visualizer", length: "2:38", thumb: t("XC4xewu9cOg"), release: "the-storm" },
  { id: "fZkgYSt-pAU", title: "SHWAT ZPYTFXRE - NOCTURNAL (Official Visualizer)", display: "NOCTURNAL", kind: "visualizer", length: "2:31", thumb: t("fZkgYSt-pAU"), release: "nocturnal" },
  { id: "tNDubrnWLtw", title: "SHWAT ZPYTFXRE - OVERRIDE (Official Visualizer)", display: "OVERRIDE", kind: "visualizer", length: "1:55", thumb: t("tNDubrnWLtw"), release: "override" },
  { id: "WKf9yINsmU8", title: "CITY CLEAR.mp4", display: "CITY CLEAR.mp4", kind: "video", length: "2:25", thumb: t("WKf9yINsmU8"), release: "armore-files-v1" },
  { id: "3PvCkAmOjDQ", title: "CITY CLEAR", display: "CITY CLEAR", kind: "short", length: "Short", thumb: t("3PvCkAmOjDQ"), release: "armore-files-v1" },
  { id: "yRLKtm1fUjw", title: "ZPYTFXRE - GOTTA KNOW (ft. Tnsisaiah) (Official Lyric Video)", display: "GOTTA KNOW", kind: "lyric", length: "2:19", thumb: t("yRLKtm1fUjw"), still: s("yRLKtm1fUjw"), release: "armore-files-v1", credit: "ft. Tnsisaiah" },
  { id: "zOcJD15s-7g", title: "ZPYTFXRE - CORRUPT_FILE.wav (prod. Tnsisaiah) (Offiical Lyric Video)", display: "CORRUPT_FILE.wav", kind: "lyric", length: "2:04", thumb: t("zOcJD15s-7g"), still: s("zOcJD15s-7g"), release: "armore-files-v1", credit: "prod. Tnsisaiah" },
  { id: "-c3voOLmcLU", title: "SUBURBAN DEMON (ft. Tnsisaiah, DamnnProdigy) (Official Lyric Video)", display: "SUBURBAN DEMON", kind: "lyric", length: "2:53", thumb: t("-c3voOLmcLU"), still: s("-c3voOLmcLU"), release: "armore-files-v1", credit: "ft. Tnsisaiah, DamnnProdigy" },
  { id: "SkHkYtKDMj4", title: "ZPYTFXRE - ARMORED INTERLUDE (Official Lyric Video)", display: "ARMORED INTERLUDE", kind: "lyric", length: "1:45", thumb: t("SkHkYtKDMj4"), still: s("SkHkYtKDMj4"), release: "armore-files-v1" },
  { id: "1oK6OsT3Cgs", title: "ZPYTFXRE - CITY CLEAR (Official Lyric Video)", display: "CITY CLEAR", kind: "lyric", length: "2:16", thumb: t("1oK6OsT3Cgs"), still: s("1oK6OsT3Cgs"), release: "armore-files-v1" },
  { id: "83L4zZ3hovk", title: "ZPYTFXRE - REVOLT (ft. Lil Switch) (Official Lyric Video)", display: "REVOLT", kind: "lyric", length: "2:23", thumb: t("83L4zZ3hovk"), still: s("83L4zZ3hovk"), release: "armore-files-v1", credit: "ft. Lil Switch" },
  { id: "ULTDSmj42GA", title: "ZPYTFXRE - PLACE (Official Lyric Video)", display: "PLACE", kind: "lyric", length: "2:42", thumb: t("ULTDSmj42GA"), still: s("ULTDSmj42GA"), release: "armore-files-v1" },
  { id: "ZnaMhSX_FRA", title: "ZPYTFXRE- ARISE (Official Lyric Video)", display: "ARISE", kind: "lyric", length: "2:23", thumb: t("ZnaMhSX_FRA"), still: s("ZnaMhSX_FRA"), release: "armore-files-v1" },
  { id: "3_wYc7uBZKQ", title: "ZPYTFXRE - \"REVAMP\" (Official Lyric Video)", display: "REVAMP", kind: "lyric", length: "2:29", thumb: t("3_wYc7uBZKQ"), release: "revamp" },
];

export const videoKindLabel: Record<Video["kind"], string> = {
  video: "MUSIC VIDEO",
  visualizer: "VISUALIZER",
  lyric: "OFFICIAL LYRIC VIDEO",
  short: "SHORT",
};

/** The music video(s) — only CITY CLEAR.mp4 for now. */
export const musicVideos = videos.filter((v) => v.kind === "video");
/** Visualizers, newest first: THE STORM, NOCTURNAL, OVERRIDE. */
export const visualizerVideos = videos.filter((v) => v.kind === "visualizer");
