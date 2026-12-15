import type { Metadata } from "next";
import Link from "next/link";
import { GlitchText } from "@/components/fx/GlitchText";
import { ArrowGlyph } from "@/components/ui/glyphs";
import { Reveal } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { EncryptedCover, HexDump, Redacted, UpcomingLinks } from "@/components/upcoming/Encrypted";
import { ReleaseLine } from "@/components/upcoming/ReleaseLine";
import { WattConsole } from "@/components/upcoming/WattConsole";
import { VideoTile } from "@/components/visuals/VideoTile";
import { artist } from "@/data/artist";
import { upcoming } from "@/data/upcoming";
import { getVideo, releasesNewestFirst } from "@/lib/content";
import { pad2 } from "@/lib/format";

const description = `${upcoming.title} is the next album from ${artist.name}. Encrypted until release: follow for the drop.`;

export const metadata: Metadata = {
  title: `${upcoming.title} — Incoming`,
  description,
  alternates: { canonical: `/${upcoming.slug}` },
  openGraph: { type: "website", siteName: artist.name, title: `${upcoming.title} — ${artist.name}`, description, url: `/${upcoming.slug}` },
  twitter: { card: "summary_large_image", title: `${upcoming.title} — ${artist.name}`, description },
};

const teaser = upcoming.teaserVideoId ? getVideo(upcoming.teaserVideoId) : undefined;

export default function WattPage() {
  const facts: [string, React.ReactNode][] = [
    ["FILE", `${upcoming.fileName}/`],
    ["TYPE", "ALBUM"],
    ["ARTIST", artist.name],
    [
      "TRACKLIST",
      <>
        <Redacted width="4.5rem" /> ENCRYPTED
      </>,
    ],
    ["RELEASE", <ReleaseLine key="release" />],
    ["STATUS", <span key="status" className="text-signal">ENCRYPTED · CHARGING</span>],
  ];

  return (
    <div className="pt-[calc(var(--nav-h)+2.5rem)]">
      <section aria-labelledby="watt-title" className="shell">
        <SectionLabel index="01" path={`/INCOMING/${upcoming.fileName}`}>
          <span className="flex items-center gap-2 text-signal">
            <span className="pulse-dot inline-block size-1.5 bg-signal" aria-hidden="true" />
            ENCRYPTED
          </span>
        </SectionLabel>
        <div className="mt-8 grid items-end gap-x-6 gap-y-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="mono-label text-signal">INCOMING TRANSMISSION · NEXT ALBUM</p>
            <h1 id="watt-title" className="mt-5 font-display text-[clamp(4.5rem,25vw,22rem)] lg:text-[clamp(4.5rem,15vw,22rem)]">
              <span className="sr-only">{upcoming.title}</span>
              <span aria-hidden="true" className="block">
                <GlitchText burst>808</GlitchText>
              </span>
              <span aria-hidden="true" className="chrome-text block">
                WATT
              </span>
            </h1>
          </div>
          <div className="lg:col-span-5">
            <p className="editorial text-[clamp(1.75rem,2.6vw,2.5rem)] leading-[1.08] text-bone">{upcoming.line}</p>
            <dl className="mono-label mt-8 border-t border-line">
              {facts.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[7.5rem_1fr] gap-4 border-b border-line py-2.5">
                  <dt>{k}</dt>
                  <dd className="min-w-0 text-bone">{v}</dd>
                </div>
              ))}
            </dl>
            <UpcomingLinks className="mt-8" />
          </div>
        </div>
      </section>

      <section aria-label="808 signal" className="shell mt-16 md:mt-24">
        <Reveal>
          <WattConsole />
        </Reveal>
        <p className="mono-label mt-3">SIGNAL ONLY · THE BUTTON PLAYS A SYNTHESISED 808, NOT AUDIO FROM THE ALBUM</p>
      </section>

      <section aria-labelledby="file-title" className="shell mt-28 md:mt-40">
        <SectionLabel index="02" path={`/INCOMING/${upcoming.fileName}/CONTENTS`}>
          <span>KEY NOT RELEASED</span>
        </SectionLabel>
        <h2 id="file-title" className="sr-only">
          File contents
        </h2>
        <div className="mt-10 grid gap-x-6 gap-y-10 md:grid-cols-12">
          <Reveal className="md:col-span-5">
            <EncryptedCover />
          </Reveal>
          <Reveal className="flex min-w-0 flex-col justify-between gap-10 md:col-span-7" delay={0.1}>
            {teaser ? (
              <VideoTile video={teaser} list={[teaser.id]} sizes="(min-width: 768px) 55vw, 100vw" />
            ) : (
              <HexDump rows={10} />
            )}
            <div>
              <p className="mono-label text-bone">TRACKLIST.TXT</p>
              <p className="mono-label mt-3 flex items-center gap-4 border-y border-line py-3">
                <span aria-hidden="true">??</span>
                <span aria-hidden="true" className="h-[0.8em] flex-1 bg-bone/80" />
                <span>ENCRYPTED</span>
              </p>
              <p className="mono-label mt-3">TRACK COUNT, FEATURES AND CREDITS DECRYPT ON RELEASE</p>
            </div>
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="wait-title" className="shell mt-28 md:mt-40">
        <SectionLabel index="03" path="/WHILE_YOU_WAIT" />
        <div className="mt-8 grid items-end gap-x-6 gap-y-8 md:grid-cols-12">
          <h2 id="wait-title" className="font-display text-[clamp(2.5rem,7vw,7rem)] md:col-span-7">
            STAY ON THE SIGNAL
          </h2>
          <div className="md:col-span-5">
            <p className="text-lg leading-snug text-chrome">
              Follow on Spotify or subscribe on YouTube to catch the drop when the file opens.
            </p>
            <UpcomingLinks className="mt-6" />
          </div>
        </div>
        <Link href="/music" className="group mt-16 flex items-center justify-between gap-6 border-y border-line py-5" data-cursor="OPEN ARCHIVE">
          <span className="mono-label">
            PREVIOUS FILES · {pad2(releasesNewestFirst.length)} RECOVERED
          </span>
          <span className="mono-label flex shrink-0 items-center gap-3 text-bone">
            OPEN ARCHIVE <ArrowGlyph />
          </span>
        </Link>
      </section>
    </div>
  );
}
