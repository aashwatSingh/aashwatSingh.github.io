import { describe, expect, it } from "vitest";
import { run, complete, matchRelease, matchTrack } from "@/components/terminal/commands";

describe("terminal", () => {
  it("lists commands on help", () => {
    const r = run("help");
    const text = r.lines.map((l) => l.text).join("\n");
    for (const c of ["play", "archive", "about", "socials", "clear", "override"]) expect(text).toContain(c);
  });

  it("aliases ls to archive", () => {
    expect(run("ls").lines[0].text).toContain("/ARCHIVE");
    expect(run("ls").lines.some((l) => l.text.includes("ARMORE_FILES_V2"))).toBe(true);
  });

  it("plays the latest single by default and finds tracks by title", () => {
    expect(run("play").effect).toEqual({ type: "play", release: "by-myself", track: 0 });
    expect(run("play corrupt_file").effect).toEqual({ type: "play", release: "armore-files-v1", track: 7 });
    expect(run("play 3 am in dallas").effect).toEqual({ type: "play", release: "armore-files-v2", track: 1 });
    expect(run("play nothing-here").lines[0].tone).toBe("error");
  });

  it("opens releases by name", () => {
    expect(run("open the storm").effect).toEqual({ type: "navigate", href: "/music/the-storm" });
    expect(matchRelease("v1")?.slug).toBe("armore-files-v1");
    expect(matchRelease("ARMORE_FILES_V2")?.slug).toBe("armore-files-v2");
  });

  it("prefers the single for duplicate-ish titles", () => {
    expect(matchTrack("override")?.release.slug).toBe("override");
  });

  it("toggles override and restore, clears and exits", () => {
    expect(run("override").effect).toEqual({ type: "override" });
    expect(run("restore").effect).toEqual({ type: "restore" });
    expect(run("clear").effect).toEqual({ type: "clear" });
    expect(run("exit").effect).toEqual({ type: "exit" });
  });

  it("is case-insensitive and reports unknown commands", () => {
    expect(run("HELP").lines.length).toBeGreaterThan(3);
    expect(run("rm -rf /").lines[0].text).toContain("command not found");
  });

  it("completes commands and arguments", () => {
    expect(complete("over")).toBe("override ");
    expect(complete("open by")).toBe("open by-myself");
    expect(complete("x")).toBe("x");
  });
});
