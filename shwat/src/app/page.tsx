import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { Wordmark } from "@/components/brand/Wordmark";
import { GlitchText } from "@/components/fx/GlitchText";
import { Parallax } from "@/components/fx/Parallax";
import { ScrambleText } from "@/components/fx/ScrambleText";
import { HeroActions } from "@/components/hero/HeroActions";
import { HeroBackdrop } from "@/components/hero/HeroBackdrop";
import { ListenLinks } from "@/components/music/ListenLinks";
import { PlayButton } from "@/components/player/PlayButton";
import { ArrowGlyph } from "@/components/ui/glyphs";
import { CorruptImage } from "@/components/ui/CorruptImage";
import { Reveal } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { VideoTile } from "@/components/visuals/VideoTile";
import { artist } from "@/data/artist";
import { videos } from "@/data/videos";
import { getRelease, getVideo, latestRelease, releaseQueue, releasesNewestFirst } from "@/lib/content";
import { formatDateShort, formatDurationPadded, longestWord, pad2 } from "@/lib/format";

const latestQueue = releaseQueue(latestRelease);
const feature = getVideo("XC4xewu9cOg")!;
const visualizers = ["fZkgYSt-pAU", "tNDubrnWLtw"].map((id) => getVideo(id)!);
const visualList = videos.filter((v) => v.kind !== "lyric").map((v) => v.id);
const totalTracks = releasesNewestFirst.reduce((n, r) => n + r.tracks.length, 0);
const firstYear = releasesNewestFirst.at(-1)!.date.slice(0, 4);
const lastYear = releasesNewestFirst[0].date.slice(0, 4);

function conceptSide(which: "corrupt" | "restored") {
  const c = artist.concept[which];
  const release = getRelease(c.release)!;
  const index = release.tracks.findIndex((t) => t.title === c.file);
  return { ...c, release, index, queue: releaseQueue(release) };
}

export default function Home() {
  const corrupt = conceptSide("corrupt");
  const restored = conceptSide("restored");

  return (
    <>
      {/* ───────────── HERO ───────────── */}
      <section aria-labelledby="hero-title" className="relative h-[100svh] min-h-[40rem] overflow-hidden">
        <HeroBackdrop />
        <div className="shell relative z-10 flex h-full flex-col pt-[calc(var(--nav-h)+1rem)] pb-[calc(var(--dock-h)+1.75rem)]">
          <div className="mono-label flex justify-between gap-6">
            <p>
              {"FILE 00 // ARTIST"}
              <br />
              <span className="text-bone">STATUS: ONLINE</span>
            </p>
            <p className="text-right">
              32.78°N 96.80°W
              <br />
              {artist.locationShort}
            </p>
          </div>

          <div className="mt-auto">
            <h1 id="hero-title">
              <Wordmark variant="stacked" fill="chrome" glitch="hover" className="w-full drop-shadow-[0_0_40px_rgb(var(--light)/0.25)]" />
            </h1>
            <div className="mt-7 grid items-end gap-6 md:mt-9 md:grid-cols-12">
              <p className="mono-label md:col-span-4">
                <span className="text-bone">
                  {`${artist.locationShort} // SYSTEM ONLINE`}
                </span>
                <br />
                {artist.genres.join(" · ")}
                <br />
                LATEST: {latestRelease.title} — {formatDateShort(latestRelease.date)}
              </p>
              <div className="md:col-span-6">
                <HeroActions queue={latestQueue} videoId={feature.id} videoList={visualList} />
              </div>
              <a
                href="#latest"
                className="mono-label hidden items-center gap-3 justify-self-end hover:text-bone md:col-span-2 md:flex"
                aria-label="Scroll to the latest release"
              >
                SCROLL
                <span className="relative block h-12 w-px overflow-hidden bg-line" aria-hidden="true">
                  <span className="scroll-cue absolute inset-x-0 top-0 h-1/3 bg-signal" />
                </span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── LATEST TRANSMISSION ───────────── */}
      <section id="latest" aria-labelledby="latest-title" className="shell scroll-mt-24 pt-28 md:pt-40">
        <SectionLabel index="01" path="/TRANSMISSIONS/LATEST">
          <span className="hidden sm:inline">{formatDateShort(latestRelease.date)}</span>
        </SectionLabel>
        <div className="mt-10 grid gap-x-6 gap-y-10 md:grid-cols-12">
          <Reveal className="md:col-span-6">
            <Link href={`/music/${latestRelease.slug}`} className="group block" data-cursor="OPEN FILE" aria-label={`Open ${latestRelease.title}`}>
              <CorruptImage
                src={latestRelease.cover}
                alt={`${latestRelease.title} cover art`}
                sizes="(min-width: 768px) 50vw, 100vw"
                className="relative aspect-square"
              />
            </Link>
          </Reveal>
          <Reveal className="flex flex-col md:col-span-5 md:col-start-8" delay={0.1}>
            <p className="mono-label text-signal">LATEST TRANSMISSION · {latestRelease.type.toUpperCase()}</p>
            <h2
              id="latest-title"
              className="mt-4 font-display text-[clamp(2.25rem,calc(82vw/var(--wl)),7rem)] md:text-[clamp(2.25rem,calc(34vw/var(--wl)),8.5rem)]"
              style={{ "--wl": longestWord(latestRelease.title) } as CSSProperties}
            >
              <span className="chrome-text">{latestRelease.title}</span>
            </h2>
            <p className="mt-6 max-w-md text-lg leading-snug text-chrome">{latestRelease.summary}</p>
            <dl className="mono-label mt-8 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-5">
              <div>
                <dt>FILE</dt>
                <dd className="text-bone">{latestRelease.fileName}</dd>
              </div>
              <div>
                <dt>RELEASED</dt>
                <dd className="text-bone">{formatDateShort(latestRelease.date)}</dd>
              </div>
              <div>
                <dt>RUNTIME</dt>
                <dd className="text-bone">{formatDurationPadded(latestRelease.tracks.reduce((n, t) => n + t.duration, 0))}</dd>
              </div>
              <div>
                <dt>DISTRIBUTION</dt>
                <dd className="text-bone">{latestRelease.distributor}</dd>
              </div>
            </dl>
            <div className="mt-8 flex flex-wrap gap-2.5">
              <PlayButton queue={latestQueue} label="PLAY PREVIEW" />
              <Link href={`/music/${latestRelease.slug}`} className="btn-bracket" data-cursor="OPEN FILE">
                OPEN FILE
              </Link>
            </div>
            <ListenLinks release={latestRelease} className="mt-8" />
          </Reveal>
        </div>
      </section>

      {/* ───────────── ARCHIVE STRIP ───────────── */}
      <section aria-labelledby="archive-title" className="shell pt-32 md:pt-44">
        <SectionLabel index="02" path="/ARCHIVE">
          <span>
            {pad2(releasesNewestFirst.length)} FILES · {totalTracks} TRACKS · {firstYear}—{lastYear}
          </span>
        </SectionLabel>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
          <h2 id="archive-title" className="font-display text-[clamp(3.5rem,11vw,12rem)]">
            <ScrambleText text="THE ARCHIVE" />
          </h2>
          <Link href="/music" className="btn-bracket mb-3" data-cursor="OPEN ARCHIVE">
            ENTER ARCHIVE <ArrowGlyph />
          </Link>
        </div>
        <ol className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
          {releasesNewestFirst.map((r, i) => (
            <Reveal as="li" key={r.slug} delay={(i % 4) * 0.06}>
              <Link href={`/music/${r.slug}`} className="group block" data-cursor="OPEN FILE">
                <CorruptImage src={r.cover} alt={`${r.title} cover art`} sizes="(min-width: 768px) 25vw, 50vw" className="relative aspect-square" />
                <span className="mt-3 flex items-baseline justify-between gap-3 border-t border-line pt-2.5">
                  <span className="mono-label truncate text-bone">{r.fileName}</span>
                  <span className="mono-label shrink-0">{r.date.slice(0, 4)}</span>
                </span>
                <span className="mt-1 block font-wide text-[clamp(1rem,1.6vw,1.375rem)] leading-none font-black uppercase tracking-tight">
                  <GlitchText>{r.title}</GlitchText>
                </span>
              </Link>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* ───────────── CORRUPT_FILE → RESTORED_FILE ───────────── */}
      <section aria-labelledby="concept-title" className="pt-32 md:pt-44">
        <div className="shell">
          <SectionLabel index="03" path="/ARCHIVE/ARMORE_FILES" />
          <h2 id="concept-title" className="mt-8 max-w-4xl text-balance editorial text-[clamp(2rem,4.4vw,4.25rem)] leading-[1.02] text-bone">
            Two volumes. One ends on a corrupted file; the next puts the repair at its center.
          </h2>
        </div>
        <div className="mt-14 grid border-y border-line md:grid-cols-2">
          {[corrupt, restored].map((side, i) => {
            const isCorrupt = i === 0;
            return (
              <article
                key={side.file}
                className={`group relative isolate flex min-h-[34rem] flex-col justify-between overflow-hidden p-[var(--gutter)] md:min-h-[42rem] ${isCorrupt ? "md:border-r md:border-line" : ""}`}
                data-active={isCorrupt ? "true" : undefined}
              >
                <Parallax className="absolute inset-[-10%] -z-10" distance={40}>
                  <Image
                    src={side.release.cover}
                    alt=""
                    fill
                    sizes="50vw"
                    className={`object-cover ${isCorrupt ? "opacity-35 contrast-150 grayscale hue-rotate-[200deg]" : "opacity-30 grayscale"}`}
                  />
                </Parallax>
                <div
                  className="absolute inset-0 -z-10"
                  aria-hidden="true"
                  style={{
                    background: isCorrupt
                      ? "linear-gradient(180deg, rgb(5 5 5 / 0.2), #050505 85%), repeating-linear-gradient(0deg, rgb(255 0 128 / 0.07) 0 2px, transparent 2px 7px)"
                      : "linear-gradient(180deg, rgb(5 5 5 / 0.25), #050505 85%)",
                  }}
                />
                <p className="mono-label flex justify-between gap-4">
                  <span className={isCorrupt ? "text-signal" : "text-bone"}>STATUS: {isCorrupt ? "CORRUPT" : "RESTORED"}</span>
                  <span>{side.position}</span>
                </p>
                <div>
                  <h3 className="font-display text-[clamp(2.4rem,6vw,6.5rem)] break-all">
                    {isCorrupt ? <GlitchText burst>{side.file}</GlitchText> : <span className="chrome-text">{side.file}</span>}
                  </h3>
                  <p className="mt-5 max-w-md editorial text-2xl leading-tight text-chrome">{side.line}</p>
                  <div className="mt-8 flex flex-wrap items-center gap-2.5">
                    <PlayButton queue={side.queue} index={side.index} label={`PLAY ${side.file}`} />
                    <Link href={`/music/${side.release.slug}`} className="btn-bracket" data-cursor="OPEN FILE">
                      {side.release.title}
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* ───────────── VISUALS ───────────── */}
      <section aria-labelledby="visuals-title" className="shell pt-32 md:pt-44">
        <SectionLabel index="04" path="/VISUALS" />
        <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
          <h2 id="visuals-title" className="font-display text-[clamp(3.5rem,11vw,12rem)]">
            <ScrambleText text="VISUALS" />
          </h2>
          <Link href="/visuals" className="btn-bracket mb-3">
            ALL VISUALS <ArrowGlyph />
          </Link>
        </div>
        <div className="mt-12 grid gap-x-6 gap-y-12 md:grid-cols-12">
          <Reveal className="md:col-span-12">
            <VideoTile video={feature} list={visualList} sizes="100vw" aspect="aspect-[16/9] md:aspect-[21/9]" titleClassName="text-2xl md:text-4xl" />
          </Reveal>
          {visualizers.map((v, i) => (
            <Reveal key={v.id} className={i === 0 ? "md:col-span-7" : "md:col-span-4 md:col-start-9 md:mt-24"} delay={i * 0.08}>
              <VideoTile video={v} list={visualList} sizes="(min-width: 768px) 50vw, 100vw" />
            </Reveal>
          ))}
        </div>
      </section>

      {/* ───────────── PROFILE ───────────── */}
      <section aria-labelledby="profile-title" className="shell pt-32 md:pt-44">
        <SectionLabel index="05" path="/PROFILE" />
        <div className="mt-10 grid gap-x-6 gap-y-10 md:grid-cols-12">
          <Reveal className="md:col-span-5">
            <div className="relative aspect-[4/5] overflow-hidden bg-carbon">
              <Parallax className="absolute inset-[-8%]" distance={30}>
                <Image
                  src={artist.photo.src}
                  alt={artist.photo.alt}
                  fill
                  sizes="(min-width: 768px) 42vw, 100vw"
                  className="object-cover brightness-75 contrast-125 grayscale"
                  style={{ objectPosition: "33% 45%" }}
                />
              </Parallax>
              <div className="absolute inset-0 bg-abyss/50 mix-blend-color" aria-hidden="true" />
              <p className="mono-label absolute bottom-3 left-3 text-bone">{`SUBJECT // ${artist.name}`}</p>
            </div>
          </Reveal>
          <Reveal className="flex flex-col justify-end md:col-span-6 md:col-start-7" delay={0.1}>
            <h2 id="profile-title" className="font-display text-[clamp(3rem,7vw,7rem)]">
              PROFILE
            </h2>
            <p className="mt-8 editorial text-[clamp(1.5rem,2.4vw,2.25rem)] leading-[1.15] text-bone">{artist.bio.long[0]}</p>
            <div className="mt-10">
              <Link href="/about" className="btn-bracket">
                READ FULL PROFILE <ArrowGlyph />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ───────────── CONTACT ───────────── */}
      <section aria-labelledby="contact-title" className="shell pt-32 md:pt-44">
        <SectionLabel index="06" path="/CONTACT" />
        <Link href="/contact" className="group mt-8 flex items-end justify-between gap-6" data-cursor="TRANSMIT">
          <h2 id="contact-title" className="font-display text-[clamp(2.75rem,10.5vw,13rem)]">
            <GlitchText>TRANSMIT</GlitchText>
          </h2>
          <span className="mb-[2vw] hidden size-[clamp(3rem,7vw,6.5rem)] sm:grid shrink-0 place-items-center border border-line-strong text-[clamp(1.25rem,2.6vw,2.5rem)] transition-colors group-hover:border-signal group-hover:bg-signal group-hover:text-obsidian">
            <ArrowGlyph />
          </span>
        </Link>
        <p className="mono-label mt-4">BOOKING · COLLABORATIONS · BUSINESS · PRESS</p>
      </section>
    </>
  );
}
