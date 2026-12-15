import Image from "next/image";
import Link from "next/link";
import { Wordmark } from "@/components/brand/Wordmark";
import { GlitchText } from "@/components/fx/GlitchText";
import { Parallax } from "@/components/fx/Parallax";
import { ScrambleText } from "@/components/fx/ScrambleText";
import { HeroActions } from "@/components/hero/HeroActions";
import { HeroBackdrop } from "@/components/hero/HeroBackdrop";
import { ArrowGlyph } from "@/components/ui/glyphs";
import { CorruptImage } from "@/components/ui/CorruptImage";
import { Reveal } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { EncryptedCover, Redacted, UpcomingLinks } from "@/components/upcoming/Encrypted";
import { ReleaseLine } from "@/components/upcoming/ReleaseLine";
import { WattConsole } from "@/components/upcoming/WattConsole";
import { VideoTile } from "@/components/visuals/VideoTile";
import { artist } from "@/data/artist";
import { UPCOMING_HREF, upcoming } from "@/data/upcoming";
import { musicVideos, videoKindLabel, visualizerVideos } from "@/data/videos";
import { latestRelease, releaseQueue, releasesNewestFirst } from "@/lib/content";
import { pad2 } from "@/lib/format";

const latestQueue = releaseQueue(latestRelease);
/** The music video leads (CITY CLEAR.mp4); the visualizers sit under it as their own row. */
const feature = musicVideos[0];
const visualList = [...musicVideos, ...visualizerVideos].map((v) => v.id);
/** Descending stagger for the visualizer row, newest (largest) first. */
const VISUALIZER_SPANS = ["md:col-span-5", "md:col-span-4 md:mt-20", "md:col-span-3 md:mt-40"];
const totalTracks = releasesNewestFirst.reduce((n, r) => n + r.tracks.length, 0);
const firstYear = releasesNewestFirst.at(-1)!.date.slice(0, 4);
const lastYear = releasesNewestFirst[0].date.slice(0, 4);

export default function Home() {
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
              <Link href={UPCOMING_HREF} className="text-signal hover:text-bone">{`NEXT FILE: ${upcoming.fileName}/`}</Link>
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
                <span className="text-signal">NEXT: {upcoming.title}</span> — <ReleaseLine />
              </p>
              <div className="md:col-span-6">
                <HeroActions queue={latestQueue} videoId={feature.id} videoList={visualList} />
              </div>
              <a
                href="#incoming"
                className="mono-label hidden items-center gap-3 justify-self-end hover:text-bone md:col-span-2 md:flex"
                aria-label="Scroll to 808 WATT, the next album"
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

      {/* ───────────── INCOMING: 808 WATT ───────────── */}
      <section id="incoming" aria-labelledby="incoming-title" className="shell scroll-mt-24 pt-28 md:pt-40">
        <SectionLabel index="01" path={`/INCOMING/${upcoming.fileName}`}>
          <span className="flex items-center gap-2 text-signal">
            <span className="pulse-dot inline-block size-1.5 bg-signal" aria-hidden="true" />
            ENCRYPTED
          </span>
        </SectionLabel>
        <div className="mt-10 grid items-end gap-x-6 gap-y-10 md:grid-cols-12">
          <Reveal className="md:col-span-7">
            <p className="mono-label text-signal">INCOMING TRANSMISSION · NEXT ALBUM</p>
            <h2 id="incoming-title" className="mt-4 font-display text-[clamp(4rem,25vw,20rem)] md:text-[clamp(4rem,14.5vw,20rem)]">
              <span className="sr-only">{upcoming.title}</span>
              <span aria-hidden="true" className="block">
                <GlitchText>808</GlitchText>
              </span>
              <span aria-hidden="true" className="chrome-text block">
                WATT
              </span>
            </h2>
          </Reveal>
          <Reveal className="md:col-span-5" delay={0.1}>
            <p className="editorial text-[clamp(1.75rem,2.6vw,2.5rem)] leading-[1.08] text-bone">{upcoming.line}</p>
            <dl className="mono-label mt-8 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-5">
              <div>
                <dt>FILE</dt>
                <dd className="text-bone">{upcoming.fileName}/</dd>
              </div>
              <div>
                <dt>TYPE</dt>
                <dd className="text-bone">ALBUM</dd>
              </div>
              <div>
                <dt>RELEASE</dt>
                <dd className="text-bone">
                  <ReleaseLine />
                </dd>
              </div>
              <div>
                <dt>TRACKLIST</dt>
                <dd className="text-bone">
                  <Redacted width="3.5rem" /> ENCRYPTED
                </dd>
              </div>
            </dl>
            <div className="mt-8 flex flex-wrap gap-2.5">
              <Link href={UPCOMING_HREF} className="btn-bracket border-signal" data-cursor="INCOMING">
                {`OPEN ${upcoming.fileName}/`} <ArrowGlyph />
              </Link>
            </div>
            <UpcomingLinks className="mt-2.5" />
          </Reveal>
        </div>
        <div className="mt-14 grid gap-x-6 gap-y-6 md:grid-cols-12">
          <Reveal className="md:col-span-9">
            <WattConsole compact />
          </Reveal>
          <Reveal className="hidden md:col-span-3 md:block" delay={0.1}>
            <Link href={UPCOMING_HREF} className="block" data-cursor="INCOMING" aria-label={`Open ${upcoming.title}`}>
              <EncryptedCover sizes="25vw" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* ───────────── VISUALS ───────────── */}
      <section aria-labelledby="visuals-title" className="shell pt-32 md:pt-44">
        <SectionLabel index="02" path="/VISUALS" />
        <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
          <h2 id="visuals-title" className="font-display text-[clamp(3.5rem,11vw,12rem)]">
            <ScrambleText text="VISUALS" />
          </h2>
          <Link href="/visuals" className="btn-bracket mb-3">
            ALL VISUALS <ArrowGlyph />
          </Link>
        </div>
        <div className="mt-12">
          <p className="mono-label mb-3">
            {videoKindLabel.video} <span className="text-ash">{String(musicVideos.length).padStart(2, "0")}</span>
          </p>
          <Reveal>
            <VideoTile video={feature} list={visualList} sizes="100vw" aspect="aspect-[16/9] md:aspect-[21/9]" titleClassName="text-2xl md:text-4xl" />
          </Reveal>
        </div>
        <div className="mt-16 md:mt-20">
          <p className="mono-label mb-3 border-t border-line pt-4">
            {videoKindLabel.visualizer}S <span className="text-ash">{String(visualizerVideos.length).padStart(2, "0")}</span>
          </p>
          <div className="grid gap-x-6 gap-y-12 md:grid-cols-12">
            {visualizerVideos.map((v, i) => (
              <Reveal key={v.id} className={VISUALIZER_SPANS[i % VISUALIZER_SPANS.length]} delay={i * 0.08}>
                <VideoTile video={v} list={visualList} sizes="(min-width: 768px) 42vw, 100vw" />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────── PROFILE ───────────── */}
      <section aria-labelledby="profile-title" className="shell pt-32 md:pt-44">
        <SectionLabel index="03" path="/PROFILE" />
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

      {/* ───────────── PREVIOUS FILES ───────────── */}
      <section aria-labelledby="archive-title" className="shell pt-32 md:pt-44">
        <SectionLabel index="04" path="/ARCHIVE">
          <span>
            {pad2(releasesNewestFirst.length)} FILES · {totalTracks} TRACKS · {firstYear}—{lastYear}
          </span>
        </SectionLabel>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
          <h2 id="archive-title" className="font-display text-[clamp(2.25rem,5.5vw,5rem)]">
            <ScrambleText text="PREVIOUS FILES" />
          </h2>
          <Link href="/music" className="btn-bracket" data-cursor="OPEN ARCHIVE">
            OPEN ARCHIVE <ArrowGlyph />
          </Link>
        </div>
        <ol className="mt-10 grid grid-cols-4 gap-x-3 gap-y-6 sm:grid-cols-8 md:gap-x-4">
          {releasesNewestFirst.map((r) => (
            <li key={r.slug}>
              <Link href={`/music/${r.slug}`} className="group block" data-cursor="OPEN FILE" aria-label={`${r.title} (${r.date.slice(0, 4)})`}>
                <CorruptImage src={r.cover} alt="" sizes="(min-width: 640px) 12vw, 25vw" className="relative aspect-square" />
                <span className="mono-label mt-2 block truncate">{r.fileName}</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      {/* ───────────── CONTACT ───────────── */}
      <section aria-labelledby="contact-title" className="shell pt-32 md:pt-44">
        <SectionLabel index="05" path="/CONTACT" />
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
