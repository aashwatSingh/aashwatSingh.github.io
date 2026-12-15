/**
 * THE NEXT FILE: 808 WATT.
 *
 * The site hints at the next album without inventing anything about it. Only the title and the
 * fact that it is an album are known, so everything else is `null` and shows as encrypted or
 * redacted. Fill a field in and the site picks it up:
 *
 *  - releaseDate   "YYYY-MM-DD" (midnight in Dallas) or a full ISO time. Turns the redacted
 *                  release line into a live countdown.
 *  - presaveUrl    Pre-save / pre-add link. Shows a PRE-SAVE button on the teaser and home page.
 *  - cover         Path under /public, e.g. "/media/covers/808-watt.jpg". Replaces the encrypted
 *                  cover tile.
 *  - teaserVideoId YouTube id of a teaser. Add the video to src/data/videos.ts first.
 */

export interface Upcoming {
  title: string;
  /** Archive "file name": a folder, because it hasn't been opened yet. */
  fileName: string;
  slug: string;
  type: "album";
  releaseDate: string | null;
  presaveUrl: string | null;
  cover: string | null;
  teaserVideoId: string | null;
  /** Teaser line. Keep it to what is true: a new album, not out yet. */
  line: string;
}

export const upcoming: Upcoming = {
  title: "808 WATT",
  fileName: "808_WATT",
  slug: "808-watt",
  type: "album",
  releaseDate: null,
  presaveUrl: null,
  cover: null,
  teaserVideoId: null,
  line: "The next album. Encrypted until release day.",
};

export const UPCOMING_HREF = `/${upcoming.slug}`;

/** Release instant in ms, or null. Dates without a time mean midnight in Dallas (Central Time). */
export function releaseInstant(date: string | null = upcoming.releaseDate): number | null {
  if (!date) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    // Central Time is UTC-6 in winter and UTC-5 in summer; pick the offset that lands on local midnight.
    for (const offset of ["-06:00", "-05:00"]) {
      const t = Date.parse(`${date}T00:00:00${offset}`);
      const hour = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", hour: "numeric", hourCycle: "h23" }).format(t);
      if (Number(hour) === 0) return t;
    }
    return Date.parse(`${date}T00:00:00-06:00`);
  }
  const t = Date.parse(date);
  return Number.isNaN(t) ? null : t;
}

/** Time left until `target`, split for a countdown. */
export function remaining(target: number, now: number) {
  const ms = Math.max(0, target - now);
  const s = Math.floor(ms / 1000);
  return { done: ms === 0, days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}
