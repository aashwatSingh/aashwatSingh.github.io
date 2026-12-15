import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Wordmark } from "@/components/brand/Wordmark";
import { PrintButton } from "@/components/press/PrintButton";
import { ArrowGlyph } from "@/components/ui/glyphs";
import { artist } from "@/data/artist";
import { musicVideos, videoKindLabel, visualizerVideos } from "@/data/videos";
import { upcoming } from "@/data/upcoming";
import { latestRelease, liveContacts, liveSocials, releasesNewestFirst } from "@/lib/content";
import { formatDateShort } from "@/lib/format";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "One-Sheet",
  description: `Printable one-sheet for ${artist.name}.`,
  alternates: { canonical: "/press/one-sheet" },
};

export default function OneSheet() {
  const host = SITE_URL.replace(/^https?:\/\//, "");
  return (
    <div className="shell pt-[calc(var(--nav-h)+2.5rem)] print:p-0">
      <div className="no-print mb-8 flex flex-wrap items-center justify-between gap-4">
        <Link href="/press" className="mono-label inline-flex items-center gap-2 hover:text-bone">
          <ArrowGlyph dir="left" /> /PRESS
        </Link>
        <PrintButton />
      </div>

      <article className="one-sheet mx-auto max-w-[56rem] border border-line bg-carbon p-8 md:p-12 print:max-w-none print:border-0 print:bg-white print:p-0 print:text-black">
        <header className="grid items-end gap-8 border-b border-line pb-8 md:grid-cols-[1fr_14rem] print:border-black/30">
          <div>
            <p className="mono-label mb-4 print:text-black/60">ONE-SHEET · {formatDateShort(latestRelease.date)}</p>
            <h1>
              <Wordmark variant="stacked" fill="current" title={artist.name} className="w-full text-bone print:text-black" />
            </h1>
          </div>
          <div className="relative aspect-[4/5] overflow-hidden">
            <Image src={artist.photo.src} alt={artist.photo.alt} fill sizes="224px" className="object-cover grayscale" style={{ objectPosition: "33% 45%" }} />
          </div>
        </header>

        <div className="grid gap-10 pt-8 md:grid-cols-[1fr_16rem]">
          <div>
            <p className="mono-label print:text-black/60">
              {artist.location.toUpperCase()} · {artist.genres.join(" / ").toUpperCase()}
            </p>
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-bone print:text-black">{artist.bio.short}</p>
            <h2 className="mono-label mt-8 mb-3 text-bone print:text-black">DISCOGRAPHY</h2>
            <ul className="text-sm">
              {releasesNewestFirst.map((r) => (
                <li key={r.slug} className="flex justify-between gap-4 border-b border-line py-1.5 print:border-black/15">
                  <span className="font-wide font-black uppercase">{r.title}</span>
                  <span className="mono-label print:text-black/60">
                    {r.type === "album" ? "PROJECT" : "SINGLE"} · {formatDateShort(r.date)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <aside className="space-y-8 text-sm">
            <div>
              <h2 className="mono-label mb-2 text-signal print:text-black">NEXT</h2>
              <p className="font-wide font-black uppercase">{upcoming.title}</p>
              <p className="text-chrome print:text-black/70">
                New album. Release date {upcoming.releaseDate ? upcoming.releaseDate.slice(0, 10) : "to be announced"}.
              </p>
            </div>
            <div>
              <h2 className="mono-label mb-2 text-bone print:text-black">LATEST</h2>
              <p className="font-wide font-black uppercase">{latestRelease.title}</p>
              <p className="text-chrome print:text-black/70">{latestRelease.summary}</p>
            </div>
            <div>
              <h2 className="mono-label mb-2 text-bone print:text-black">VISUALS</h2>
              <ul className="space-y-1 text-chrome print:text-black/70">
                {[...musicVideos, ...visualizerVideos].map((v) => (
                  <li key={v.id}>
                    {v.display} <span className="text-ash print:text-black/50">· {videoKindLabel[v.kind].toLowerCase()}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="mono-label mb-2 text-bone print:text-black">LISTEN</h2>
              <ul className="space-y-1 break-all text-chrome print:text-black/70">
                {liveSocials.slice(0, 4).map((s) => (
                  <li key={s.id}>
                    {s.label}: {s.url!.replace(/^https:\/\/(www\.)?/, "")}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="mono-label mb-2 text-bone print:text-black">CONTACT</h2>
              {liveContacts.length ? (
                <ul className="space-y-1">
                  {liveContacts.map((c) => (
                    <li key={c.id}>
                      {c.label}: {c.email}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>{host}/contact</p>
              )}
            </div>
          </aside>
        </div>
        <footer className="mono-label mt-10 flex justify-between border-t border-line pt-4 print:border-black/30 print:text-black/60">
          <span>{host}</span>
          <span>INDEPENDENT · DISTRIBUTED BY UNITEDMASTERS</span>
        </footer>
      </article>
    </div>
  );
}
