import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Wordmark } from "@/components/brand/Wordmark";
import { ScrambleText } from "@/components/fx/ScrambleText";
import { CopyButton } from "@/components/press/CopyButton";
import { ArrowGlyph } from "@/components/ui/glyphs";
import { PhotoSlot } from "@/components/ui/PhotoSlot";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { VideoTile } from "@/components/visuals/VideoTile";
import { artist, contacts } from "@/data/artist";
import { pressPhotos } from "@/data/media";
import { coverage } from "@/data/press";
import { musicVideos, videos, videoKindLabel, visualizerVideos } from "@/data/videos";
import { LOGO_FILES } from "@/lib/brand-svg";
import { SHOW_PLACEHOLDERS, getRelease, latestRelease, liveContacts, releasesNewestFirst, visible } from "@/lib/content";
import { formatDateDots, formatDateShort, formatDurationPadded } from "@/lib/format";

export const metadata: Metadata = {
  title: "Press Kit (EPK)",
  description: `Electronic press kit for ${artist.name}: biography, press photos, logos, discography, videos and contact.`,
  alternates: { canonical: "/press" },
};

const LOGO_PREVIEW: Record<string, { bg: string; variant: "stacked" | "inline" | "monogram"; fill: "chrome" | "bone" | "obsidian" }> = {
  "shwat-zpytfxre-wordmark-chrome.svg": { bg: "bg-obsidian", variant: "stacked", fill: "chrome" },
  "shwat-zpytfxre-wordmark-white.svg": { bg: "bg-carbon", variant: "stacked", fill: "bone" },
  "shwat-zpytfxre-wordmark-black.svg": { bg: "bg-bone", variant: "stacked", fill: "obsidian" },
  "shwat-zpytfxre-inline-white.svg": { bg: "bg-carbon", variant: "inline", fill: "bone" },
  "shwat-zpytfxre-inline-black.svg": { bg: "bg-bone", variant: "inline", fill: "obsidian" },
  "shwat-zpytfxre-monogram.svg": { bg: "bg-obsidian", variant: "monogram", fill: "chrome" },
};

export default function PressPage() {
  const photos = visible(pressPhotos);
  const press = visible(coverage);
  const featured = [latestRelease, getRelease("armore-files-v2")!];
  const watchList = [...musicVideos, ...visualizerVideos].map((v) => v.id);
  const lyricCount = videos.filter((v) => v.kind === "lyric").length;
  const shortCount = videos.filter((v) => v.kind === "short").length;
  const channels = SHOW_PLACEHOLDERS ? contacts : liveContacts;

  const sections = [
    ["bio", "BIO"],
    ["photos", "PHOTOS"],
    ["logos", "LOGOS"],
    ["discography", "DISCOGRAPHY"],
    ["videos", "VIDEOS"],
    ["contact", "CONTACT"],
    ...(press.length ? [["coverage", "COVERAGE"]] : []),
  ];

  return (
    <div className="pt-[calc(var(--nav-h)+2.5rem)]">
      <div className="shell">
        <SectionLabel index="05" path="/PRESS/EPK">
          <span>UPDATED {formatDateShort(latestRelease.date)}</span>
        </SectionLabel>
        <h1 className="mt-8 font-display text-[clamp(3.5rem,12.5vw,14rem)]">
          <ScrambleText text="PRESS KIT" trigger="mount" />
        </h1>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-6 border-y border-line py-4">
          <div className="flex flex-wrap gap-2.5">
            <a href="/press/kit" download className="btn-bracket" data-cursor="DOWNLOAD">
              DOWNLOAD PRESS KIT · ZIP
            </a>
            <Link href="/press/one-sheet" className="btn-bracket">
              ONE-SHEET <ArrowGlyph />
            </Link>
          </div>
          <nav aria-label="Press kit sections">
            <ul className="mono-label flex flex-wrap gap-x-6 gap-y-2">
              {sections.map(([id, label]) => (
                <li key={id}>
                  <a href={`#${id}`} className="hover:text-bone">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>

      {/* BIO */}
      <section id="bio" aria-labelledby="h-bio" className="shell mt-20 scroll-mt-24">
        <SectionLabel index="01" path="/PRESS/BIO" />
        <h2 id="h-bio" className="sr-only">
          Biography
        </h2>
        <div className="mt-8 grid gap-x-6 gap-y-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center justify-between">
              <h3 className="mono-label text-bone">SHORT BIO · {artist.bio.short.split(/\s+/).length} WORDS</h3>
              <CopyButton text={artist.bio.short} />
            </div>
            <p className="mt-4 editorial text-2xl leading-snug text-bone">{artist.bio.short}</p>
          </div>
          <div className="md:col-span-6 md:col-start-7">
            <div className="flex items-center justify-between">
              <h3 className="mono-label text-bone">LONG BIO · {artist.bio.long.join(" ").split(/\s+/).length} WORDS</h3>
              <CopyButton text={artist.bio.long.join("\n\n")} />
            </div>
            <div className="mt-4 space-y-5 leading-relaxed text-chrome">
              {artist.bio.long.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* PHOTOS */}
      <section id="photos" aria-labelledby="h-photos" className="shell mt-28 scroll-mt-24">
        <SectionLabel index="02" path="/PRESS/PHOTOS" />
        <h2 id="h-photos" className="mt-8 font-display text-[clamp(2rem,6vw,6rem)]">
          PHOTOS
        </h2>
        <div className="mt-10 grid gap-x-6 gap-y-10 md:grid-cols-3">
          {photos.map((p, i) => (
            <div key={i}>
              <PhotoSlot photo={p} sizes="(min-width: 768px) 33vw, 100vw" />
              {p.src ? (
                <a href={p.src} download className="mono-label mt-3 inline-flex items-center gap-2 hover:text-bone">
                  DOWNLOAD · {p.width}×{p.height} JPG <ArrowGlyph dir="down" />
                </a>
              ) : null}
            </div>
          ))}
        </div>
      </section>

      {/* LOGOS */}
      <section id="logos" aria-labelledby="h-logos" className="shell mt-28 scroll-mt-24">
        <SectionLabel index="03" path="/PRESS/LOGOS" />
        <h2 id="h-logos" className="mt-8 font-display text-[clamp(2rem,6vw,6rem)]">
          LOGOS
        </h2>
        <ul className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {LOGO_FILES.map((l) => {
            const pv = LOGO_PREVIEW[l.file];
            return (
              <li key={l.file}>
                <div className={`grid aspect-[16/10] place-items-center border border-line ${pv.bg}`}>
                  <Wordmark variant={pv.variant} fill={pv.fill} title={null} className={pv.variant === "monogram" ? "w-1/4" : "w-3/4"} />
                </div>
                <div className="mt-3 flex items-center justify-between gap-4">
                  <span className="mono-label text-bone">{l.label}</span>
                  <span className="mono-label flex gap-4">
                    <a href={`/press/logos/${l.file}`} download className="hover:text-bone">
                      SVG
                    </a>
                    <a href={`/press/logos/${l.file.replace(/\.svg$/, ".png")}`} download className="hover:text-bone">
                      PNG
                    </a>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* DISCOGRAPHY */}
      <section id="discography" aria-labelledby="h-disco" className="shell mt-28 scroll-mt-24">
        <SectionLabel index="04" path="/PRESS/DISCOGRAPHY" />
        <h2 id="h-disco" className="mt-8 font-display text-[clamp(2rem,6vw,6rem)]">
          DISCOGRAPHY
        </h2>
        <h3 className="mono-label mt-10 mb-4 text-bone">FEATURED RELEASES</h3>
        <div className="grid gap-6 md:grid-cols-2">
          {featured.map((r) => (
            <Link key={r.slug} href={`/music/${r.slug}`} className="group grid grid-cols-[8rem_1fr] gap-5 border border-line p-4 transition-colors hover:border-line-strong md:grid-cols-[10rem_1fr]">
              <div className="relative aspect-square overflow-hidden bg-carbon">
                <Image src={r.cover} alt={`${r.title} cover art`} fill sizes="160px" className="object-cover" />
              </div>
              <div className="flex flex-col justify-between">
                <div>
                  <p className="mono-label">{r.type === "album" ? "PROJECT" : "SINGLE"} · {formatDateShort(r.date)}</p>
                  <p className="mt-2 font-wide text-2xl leading-none font-black uppercase group-hover:text-signal">{r.title}</p>
                </div>
                <p className="text-sm text-chrome">{r.summary}</p>
              </div>
            </Link>
          ))}
        </div>
        <div className="mt-12 overflow-x-auto">
          <table className="w-full min-w-[40rem] border-collapse text-left">
            <caption className="sr-only">Full discography</caption>
            <thead>
              <tr className="mono-label border-b border-line">
                <th scope="col" className="py-3 font-normal">DATE</th>
                <th scope="col" className="py-3 font-normal">TITLE</th>
                <th scope="col" className="py-3 font-normal">TYPE</th>
                <th scope="col" className="py-3 font-normal">TRACKS</th>
                <th scope="col" className="py-3 font-normal">RUNTIME</th>
                <th scope="col" className="py-3 font-normal">UPC</th>
              </tr>
            </thead>
            <tbody>
              {releasesNewestFirst.map((r) => (
                <tr key={r.slug} className="border-b border-line">
                  <td className="mono-label py-3 text-bone">{formatDateDots(r.date)}</td>
                  <td className="py-3">
                    <Link href={`/music/${r.slug}`} className="font-wide font-black uppercase hover:text-signal">
                      {r.title}
                    </Link>
                  </td>
                  <td className="mono-label py-3">{r.type === "album" ? "PROJECT" : "SINGLE"}</td>
                  <td className="mono-label py-3">{String(r.tracks.length).padStart(2, "0")}</td>
                  <td className="mono-label py-3">{formatDurationPadded(r.tracks.reduce((n, t) => n + t.duration, 0))}</td>
                  <td className="mono-label py-3">{r.upc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* VIDEOS */}
      <section id="videos" aria-labelledby="h-videos" className="shell mt-28 scroll-mt-24">
        <SectionLabel index="05" path="/PRESS/VIDEOS" />
        <h2 id="h-videos" className="mt-8 font-display text-[clamp(2rem,6vw,6rem)]">
          VIDEOS
        </h2>
        <h3 className="mono-label mt-10 mb-4 text-bone">
          {musicVideos.length === 1 ? "MUSIC VIDEO" : "MUSIC VIDEOS"} <span className="text-ash">{String(musicVideos.length).padStart(2, "0")}</span>
        </h3>
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {musicVideos.map((v) => (
            <VideoTile key={v.id} video={v} list={watchList} sizes="(min-width: 640px) 66vw, 100vw" className="sm:col-span-2" titleClassName="text-2xl md:text-3xl" />
          ))}
        </div>
        <h3 className="mono-label mt-14 mb-4 text-bone">
          VISUALIZERS <span className="text-ash">{String(visualizerVideos.length).padStart(2, "0")}</span>
        </h3>
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {visualizerVideos.map((v) => (
            <VideoTile key={v.id} video={v} list={watchList} sizes="(min-width: 1024px) 33vw, 50vw" />
          ))}
        </div>
        <p className="mono-label mt-8">
          + {lyricCount} {videoKindLabel.lyric}S{shortCount ? ` · ${shortCount} SHORT${shortCount === 1 ? "" : "S"}` : ""} ·{" "}
          <Link href="/visuals" className="text-bone underline decoration-1 underline-offset-4 hover:text-signal">
            VIEW ALL VISUALS
          </Link>
        </p>
      </section>

      {/* CONTACT */}
      <section id="contact" aria-labelledby="h-contact" className="shell mt-28 scroll-mt-24">
        <SectionLabel index="06" path="/PRESS/CONTACT" />
        <h2 id="h-contact" className="mt-8 font-display text-[clamp(2rem,6vw,6rem)]">
          BOOKING &amp; BUSINESS
        </h2>
        {channels.length ? (
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {channels.map((c) => (
              <li key={c.id} className={c.email ? "border-t border-line pt-4" : "dev-placeholder p-4"}>
                <p className="mono-label text-bone">{c.label}</p>
                <p className="mt-1 text-sm text-chrome">{c.description}</p>
                {c.email ? (
                  <a href={`mailto:${c.email}`} className="mt-3 inline-block link-line text-bone">
                    {c.email}
                  </a>
                ) : (
                  <p className="mono-label mt-3 text-signal">DEV PLACEHOLDER · ADD EMAIL IN src/data/artist.ts</p>
                )}
              </li>
            ))}
          </ul>
        ) : null}
        <div className="mt-10">
          <Link href="/contact" className="btn-bracket">
            SEND AN INQUIRY <ArrowGlyph />
          </Link>
        </div>
      </section>

      {/* COVERAGE: verified items only; not rendered while the list is empty */}
      {press.length ? (
        <section id="coverage" aria-labelledby="h-coverage" className="shell mt-28 scroll-mt-24">
          <SectionLabel index="07" path="/PRESS/COVERAGE" />
          <h2 id="h-coverage" className="mt-8 font-display text-[clamp(2rem,6vw,6rem)]">
            COVERAGE
          </h2>
          <ul className="mt-10 border-t border-line">
            {press.map((p, i) => (
              <li key={i} className={p.placeholder ? "dev-placeholder" : undefined}>
                <a href={p.url} target="_blank" rel="noopener noreferrer" className="group grid gap-2 border-b border-line px-2 py-4 md:grid-cols-[10rem_14rem_1fr]">
                  <span className="mono-label">{formatDateDots(p.date)}</span>
                  <span className="mono-label text-bone">{p.outlet}</span>
                  <span className="font-wide font-black uppercase group-hover:text-signal">
                    {p.title}
                    {p.placeholder ? <span className="mono-label ml-3 text-signal">DEV PLACEHOLDER</span> : null}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
