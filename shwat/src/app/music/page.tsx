import type { Metadata } from "next";
import { ArchiveBrowser, type ArchiveRow } from "@/components/music/ArchiveBrowser";
import { ScrambleText } from "@/components/fx/ScrambleText";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { artist } from "@/data/artist";
import { UPCOMING_HREF, upcoming } from "@/data/upcoming";
import { releaseYears, releasesNewestFirst } from "@/lib/content";
import { fileAddress, formatDateDots, formatDurationPadded, pad2 } from "@/lib/format";

export const metadata: Metadata = {
  title: "The Archive — Discography",
  description: `Every release by ${artist.name}, from REVAMP (2024) through ARMORE FILES (V1), ARMORE FILES (V2) and the 2026 singles, with the next album, ${upcoming.title}, pinned on top. Tracklists, previews and streaming links.`,
  alternates: { canonical: "/music" },
};

const total = releasesNewestFirst.length;

export default function MusicPage() {
  const order = new Map(releasesNewestFirst.map((r, i) => [r.slug, total - i]));
  const years = releaseYears().map(({ year, releases }) => ({
    year,
    rows: releases.map(
      (r): ArchiveRow => ({
        slug: r.slug,
        index: pad2(order.get(r.slug)!),
        title: r.title,
        fileName: r.fileName,
        type: r.type === "album" ? "PROJECT" : "SINGLE",
        tracks: r.tracks.length,
        runtime: formatDurationPadded(r.tracks.reduce((s, t) => s + t.duration, 0)),
        date: formatDateDots(r.date),
        year,
        integrity: r.integrity,
        cover: r.cover,
        address: fileAddress(r.upc),
      }),
    ),
  }));
  const tracks = releasesNewestFirst.reduce((s, r) => s + r.tracks.length, 0);

  return (
    <div className="shell pt-[calc(var(--nav-h)+2.5rem)]">
      <SectionLabel index="02" path="/ARCHIVE">
        <span>INDEX OK</span>
      </SectionLabel>
      <h1 className="mt-8 font-display text-[clamp(2.75rem,15.5vw,17rem)]">
        <ScrambleText text="ARCHIVE" trigger="mount" />
      </h1>
      <p className="mono-label mt-6 flex flex-wrap justify-between gap-x-8 gap-y-1">
        <span className="text-bone">
          {pad2(total)} FILES · {tracks} TRACKS · <span className="text-signal">01 INCOMING</span>
        </span>
        <span>
          {releasesNewestFirst.at(-1)!.date.slice(0, 4)} — {releasesNewestFirst[0].date.slice(0, 4)}
        </span>
        <span>SELF-RELEASED VIA UNITEDMASTERS</span>
      </p>
      <div className="mt-12">
        <ArchiveBrowser
          years={years}
          incoming={{ href: UPCOMING_HREF, index: pad2(total + 1), title: upcoming.title, fileName: upcoming.fileName }}
        />
      </div>
    </div>
  );
}
