import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { complete, isUpcoming, run } from "@/components/terminal/commands";
import { releases } from "@/data/releases";
import { releaseInstant, remaining, upcoming } from "@/data/upcoming";
import { videos } from "@/data/videos";
import { BEAT, BPM, WINDOW, drive, kickEnvelope, kickPitch, kickPoints, kickSample } from "@/lib/kick";
import { nav } from "@/lib/site";

describe("808 WATT data", () => {
  it("keeps unknowns unknown", () => {
    expect(upcoming.title).toBe("808 WATT");
    expect(upcoming.type).toBe("album");
    // Nothing about the album is invented: these stay null until the artist supplies them.
    for (const key of ["releaseDate", "presaveUrl", "cover", "teaserVideoId"] as const) {
      const value = upcoming[key];
      if (value === null) continue;
      if (key === "releaseDate") expect(releaseInstant(value)).not.toBeNull();
      if (key === "presaveUrl") expect(value).toMatch(/^https:\/\//);
      if (key === "cover") expect(existsSync(join(process.cwd(), "public", value))).toBe(true);
      if (key === "teaserVideoId") expect(videos.some((v) => v.id === value)).toBe(true);
    }
  });

  it("is not in the released catalogue", () => {
    expect(releases.some((r) => r.slug === upcoming.slug || r.title === upcoming.title)).toBe(false);
  });

  it("leads the navigation", () => {
    expect(nav[0].href).toBe(`/${upcoming.slug}`);
  });

  it("reads plain dates as midnight in Dallas", () => {
    expect(new Date(releaseInstant("2027-01-15")!).toISOString()).toBe("2027-01-15T06:00:00.000Z"); // CST
    expect(new Date(releaseInstant("2027-07-15")!).toISOString()).toBe("2027-07-15T05:00:00.000Z"); // CDT
    expect(releaseInstant(null)).toBeNull();
    expect(releaseInstant("soon")).toBeNull();
  });

  it("counts down", () => {
    const t = Date.UTC(2027, 0, 2, 0, 0, 0);
    expect(remaining(t, t - (86400 + 3661) * 1000)).toEqual({ done: false, days: 1, hours: 1, minutes: 1, seconds: 1 });
    expect(remaining(t, t + 5000).done).toBe(true);
  });
});

describe("808 kick", () => {
  it("runs at 140 BPM", () => {
    expect(BPM).toBe(140);
    expect(BEAT).toBeCloseTo(0.4286, 3);
    expect(WINDOW).toBeGreaterThan(BEAT);
  });

  it("drops in pitch and decays", () => {
    expect(kickPitch(0)).toBeGreaterThan(150);
    expect(kickPitch(0.3)).toBeCloseTo(46, 0);
    expect(kickEnvelope(-0.1)).toBe(0);
    expect(kickEnvelope(0.01)).toBeGreaterThan(kickEnvelope(0.3));
  });

  it("stays within [-1, 1] at any drive", () => {
    for (const sat of [0, 1.4, 5.4]) {
      for (let t = 0; t < WINDOW; t += 0.001) expect(Math.abs(kickSample(t, sat))).toBeLessThanOrEqual(1);
    }
    expect(drive(1, 3)).toBeCloseTo(1);
    expect(kickPoints(100, 50)).toHaveLength(51);
  });
});

describe("terminal: 808", () => {
  it("shows the encrypted file and fires a kick", () => {
    const r = run("808");
    expect(r.effect).toEqual({ type: "kick" });
    expect(r.lines.map((l) => l.text).join("\n")).toContain("808_WATT/");
    expect(r.lines.map((l) => l.text).join("\n")).toContain("[REDACTED]");
  });

  it("refuses to decrypt or preview it, but opens the teaser", () => {
    expect(run("decrypt 808_WATT").lines.some((l) => l.text.includes("ACCESS DENIED"))).toBe(true);
    expect(run("decrypt the storm").lines[0].text).toContain("already decrypted");
    expect(run("play 808 watt").lines[0].tone).toBe("error");
    expect(run("open 808").effect).toEqual({ type: "navigate", href: "/808-watt" });
  });

  it("lists it first in the archive", () => {
    const lines = run("ls").lines;
    expect(lines[1].text).toContain("808_WATT/");
    expect(lines[1].text).toContain("ENCRYPTED");
  });

  it("matches only real references to it", () => {
    expect(isUpcoming("808")).toBe(true);
    expect(isUpcoming("808_WATT/")).toBe(true);
    expect(isUpcoming("8")).toBe(false);
    expect(isUpcoming("watt")).toBe(false);
    expect(complete("decrypt 8")).toBe("decrypt 808-watt");
  });
});
