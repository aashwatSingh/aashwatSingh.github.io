import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { releases } from "@/data/releases";
import { musicVideos, videos, visualizerVideos } from "@/data/videos";
import { socials, contacts, artist } from "@/data/artist";
import { coverage } from "@/data/press";
import { pressPhotos, promoPhotos, behindTheScenes } from "@/data/media";
import { visible, hasAny, getRelease, latestRelease, catalogueQueue } from "@/lib/content";

const pub = path.resolve(__dirname, "../../public");
const exists = (p: string) => fs.existsSync(path.join(pub, p));

describe("releases", () => {
  it("have unique slugs, file names and UPCs", () => {
    for (const key of ["slug", "fileName", "upc"] as const) {
      const values = releases.map((r) => r[key]);
      expect(new Set(values).size).toBe(values.length);
    }
  });

  it("are listed oldest first with valid dates", () => {
    const dates = releases.map((r) => r.date);
    expect([...dates].sort()).toEqual(dates);
    for (const d of dates) expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("each have a cover on disk and at least one streaming link", () => {
    for (const r of releases) {
      expect(exists(r.cover), r.cover).toBe(true);
      expect(Object.values(r.links).filter(Boolean).length).toBeGreaterThan(0);
      for (const url of Object.values(r.links)) if (url) expect(url).toMatch(/^https:\/\//);
    }
  });

  it("have numbered tracks with ISRC, duration and Deezer id", () => {
    const isrcs = new Set<string>();
    for (const r of releases) {
      r.tracks.forEach((t, i) => {
        expect(t.n).toBe(i + 1);
        expect(t.isrc).toMatch(/^[A-Z]{2}[A-Z0-9]{3}\d{7}$/);
        expect(t.duration).toBeGreaterThan(30);
        expect(t.deezerId).toBeGreaterThan(0);
        expect(isrcs.has(t.isrc)).toBe(false);
        isrcs.add(t.isrc);
        if (t.preview) expect(exists(t.preview), t.preview).toBe(true);
      });
    }
  });

  it("singles have one track", () => {
    for (const r of releases.filter((x) => x.type === "single")) expect(r.tracks).toHaveLength(1);
  });

  it("keep the distributed titles", () => {
    expect(releases.map((r) => r.title)).toEqual([
      "REVAMP",
      "ARMORE FILES (V1)",
      "ARMORE FILES (V2)",
      "AFV2 (NO INTRO)",
      "OVERRIDE",
      "NOCTURNAL",
      "THE STORM",
      "BY MYSELF",
    ]);
    expect(getRelease("armore-files-v1")?.tracks.at(-1)?.title).toBe("CORRUPT_FILE");
    expect(getRelease("armore-files-v2")?.tracks.map((t) => t.title)).toContain("RESTORED_FILE");
  });

  it("reference videos that exist", () => {
    const ids = new Set(videos.map((v) => v.id));
    for (const r of releases) for (const id of r.videos ?? []) expect(ids.has(id), id).toBe(true);
  });
});

describe("videos", () => {
  it("have unique ids, thumbnails on disk and a known release", () => {
    expect(new Set(videos.map((v) => v.id)).size).toBe(videos.length);
    for (const v of videos) {
      expect(exists(v.thumb), v.thumb).toBe(true);
      if (v.still) expect(exists(v.still), v.still).toBe(true);
      if (v.release) expect(getRelease(v.release), v.release).toBeDefined();
    }
  });

  it("only call an upload a music video when its title ends in .mp4 (the artist's rule)", () => {
    for (const v of videos) expect(v.kind === "video", v.title).toBe(/\.mp4$/i.test(v.title));
    expect(musicVideos.map((v) => v.title)).toEqual(["CITY CLEAR.mp4"]);
    expect(visualizerVideos.map((v) => v.display)).toEqual(["THE STORM", "NOCTURNAL", "OVERRIDE"]);
  });
});

describe("placeholders", () => {
  it("are hidden in production mode", () => {
    const lists: readonly (readonly { placeholder?: boolean }[])[] = [coverage, pressPhotos, promoPhotos, behindTheScenes];
    for (const list of lists) {
      expect(visible(list, false).some((x) => x.placeholder)).toBe(false);
    }
    expect(hasAny(coverage, false)).toBe(false);
    expect(hasAny(coverage, true)).toBe(true);
  });

  it("never pretend: unverified socials and contacts have no url or email", () => {
    for (const s of socials) if (!s.url) expect(s.handle).toBeNull();
    for (const s of socials) if (s.url) expect(s.url).toMatch(/^https:\/\//);
    for (const c of contacts) if (c.email) expect(c.email).toMatch(/@/);
  });

  it("verified photos exist on disk", () => {
    for (const p of visible(pressPhotos, false)) expect(p.src && exists(p.src)).toBe(true);
    expect(exists(artist.photo.src)).toBe(true);
  });
});

describe("content helpers", () => {
  it("knows the latest release", () => {
    expect(latestRelease.slug).toBe("by-myself");
  });

  it("builds a playable queue for every track", () => {
    const q = catalogueQueue();
    expect(q).toHaveLength(releases.reduce((n, r) => n + r.tracks.length, 0));
    expect(q[0].src).toBe("/api/preview/QZNMY2609051");
  });
});
