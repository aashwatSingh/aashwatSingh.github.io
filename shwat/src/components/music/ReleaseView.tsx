import clsx from "clsx";
import type { CSSProperties } from "react";
import Link from "next/link";
import { GlitchText } from "@/components/fx/GlitchText";
import { PlayButton } from "@/components/player/PlayButton";
import { ArrowGlyph } from "@/components/ui/glyphs";
import { CorruptImage } from "@/components/ui/CorruptImage";
import { VideoTile } from "@/components/visuals/VideoTile";
import type { Release } from "@/data/types";
import { neighbours, releaseQueue, videosFor, visible } from "@/lib/content";
import { fileAddress, formatDateShort, formatDurationPadded, longestWord } from "@/lib/format";
import { CoverTilt } from "./CoverTilt";
import { IntegrityTag } from "./IntegrityTag";
import { ListenLinks } from "./ListenLinks";
import { Tracklist } from "./Tracklist";

/** The immersive release view, shared by the full page and the archive modal. */
export function ReleaseView({ release, inModal = false, headingId }: { release: Release; inModal?: boolean; headingId: string }) {
  // The page's own title on /music/[slug]; a section title inside the modal over the archive.
  const Title = inModal ? "h2" : "h1";
  const Sub = inModal ? "h3" : "h2";
  const queue = releaseQueue(release);
  const runtime = release.tracks.reduce((n, t) => n + t.duration, 0);
  const credits = visible(release.credits);
  const related = videosFor(release);
  const { prev, next } = neighbours(release.slug);
  const year = release.date.slice(0, 4);
  const features = [...new Set(release.tracks.flatMap((t) => t.features ?? []))];

  const meta: [string, string][] = [
    ["TYPE", release.type === "album" ? "PROJECT" : "SINGLE"],
    ["RELEASED", formatDateShort(release.date)],
    ["TRACKS", String(release.tracks.length).padStart(2, "0")],
    ["RUNTIME", formatDurationPadded(runtime)],
    ["UPC", release.upc],
    ["℗ / ©", release.label],
    ["DISTRIBUTOR", release.distributor],
    ["ADDRESS", fileAddress(release.upc)],
  ];

  return (
    <article aria-labelledby={headingId} className="relative">
      {/* ambient light sampled from the cover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-40 h-[40rem] opacity-40 blur-3xl"
        style={{ background: `radial-gradient(50% 50% at 30% 40%, ${release.accent}, transparent 70%)` }}
      />
      <div className="relative grid gap-x-6 gap-y-12 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="lg:sticky lg:top-24">
            <CoverTilt>
              <div className="group">
                <CorruptImage
                  src={release.cover}
                  alt={`${release.title} cover art`}
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="relative aspect-square"
                  eager
                  quality={90}
                />
              </div>
            </CoverTilt>
            <p className="mono-label mt-3 flex justify-between gap-4">
              <span className="min-w-0 [overflow-wrap:anywhere]">/ARCHIVE/{year}/{release.fileName}</span>
              <span>{fileAddress(release.upc)}</span>
            </p>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="flex items-center justify-between gap-4">
            <IntegrityTag value={release.integrity} />
            <span className="mono-label">{release.type === "album" ? "PROJECT" : "SINGLE"} · {year}</span>
          </div>
          <Title
            id={headingId}
            className="mt-5 font-display text-[clamp(2rem,calc(84vw/var(--wl)),6.75rem)] break-words lg:text-[clamp(2rem,calc(42vw/var(--wl)),6.75rem)]"
            style={{ "--wl": longestWord(release.title) } as CSSProperties}
          >
            <GlitchText burst className="chrome-text">
              {release.title}
            </GlitchText>
          </Title>
          <p className="mt-5 max-w-lg editorial text-2xl leading-tight text-chrome">{release.summary}</p>
          {features.length ? (
            <p className="mono-label mt-4">
              FEATURING <span className="text-bone">{features.join(" · ")}</span>
            </p>
          ) : null}

          <div className="mt-8 flex flex-wrap gap-2.5">
            <PlayButton queue={queue} label={release.tracks.length > 1 ? "PLAY PREVIEWS" : "PLAY PREVIEW"} />
            {release.links.spotify ? (
              <a href={release.links.spotify} target="_blank" rel="noopener noreferrer" className="btn-bracket">
                FULL RELEASE ON SPOTIFY ↗
              </a>
            ) : null}
          </div>
          <p className="mono-label mt-3">Previews are 30-second clips. Full tracks stream on the platforms below.</p>

          <section aria-label="Tracklist" className="mt-12">
            <Sub className="mono-label mb-3 text-bone">TRACKLIST</Sub>
            <Tracklist queue={queue} />
          </section>

          <dl className="mono-label mt-12 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-5 sm:grid-cols-4">
            {meta.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd className="mt-1 break-words text-bone">{v}</dd>
              </div>
            ))}
          </dl>

          <section aria-label="Credits" className="mt-12">
            <Sub className="mono-label mb-3 text-bone">CREDITS</Sub>
            <ul className="border-t border-line">
              {credits.map((c, i) => (
                <li
                  key={`${c.role}-${c.name}-${i}`}
                  className={clsx("flex items-baseline justify-between gap-4 border-b border-line py-2.5", c.placeholder && "dev-placeholder px-2")}
                >
                  <span className="mono-label">{c.role}</span>
                  <span className="text-right text-sm text-bone">
                    {c.name}
                    {c.placeholder ? <span className="mono-label ml-2 text-signal">DEV PLACEHOLDER</span> : null}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-label="Listen" className="mt-12">
            <Sub className="mono-label mb-3 text-bone">LISTEN</Sub>
            <ListenLinks release={release} />
          </section>

          {related.length ? (
            <section aria-label="Visuals" className="mt-12">
              <Sub className="mono-label mb-4 text-bone">VISUALS · {String(related.length).padStart(2, "0")}</Sub>
              <div className="grid grid-cols-2 gap-x-4 gap-y-6">
                {related.slice(0, 4).map((v) => (
                  <VideoTile key={v.id} video={v} list={related.map((x) => x.id)} sizes="(min-width: 1024px) 24vw, 50vw" image={v.still} titleClassName="text-sm" />
                ))}
              </div>
              {related.length > 4 ? (
                <Link href="/visuals" className="mono-label mt-5 inline-flex items-center gap-2 hover:text-bone">
                  +{related.length - 4} MORE IN VISUALS <ArrowGlyph />
                </Link>
              ) : null}
            </section>
          ) : null}

          <nav aria-label="Other files" className="mt-14 grid grid-cols-2 gap-4 border-t border-line pt-5">
            {prev ? (
              <Link href={`/music/${prev.slug}`} replace={inModal} scroll={!inModal} className="group">
                <span className="mono-label flex items-center gap-2">
                  <ArrowGlyph dir="left" /> PREVIOUS FILE
                </span>
                <span className="mt-1 block font-wide text-lg leading-none font-black uppercase tracking-tight group-hover:text-signal">{prev.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link href={`/music/${next.slug}`} replace={inModal} scroll={!inModal} className="group text-right">
                <span className="mono-label flex items-center justify-end gap-2">
                  NEXT FILE <ArrowGlyph />
                </span>
                <span className="mt-1 block font-wide text-lg leading-none font-black uppercase tracking-tight group-hover:text-signal">{next.title}</span>
              </Link>
            ) : null}
          </nav>
        </div>
      </div>
    </article>
  );
}
