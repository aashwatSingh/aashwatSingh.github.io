import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { GlitchText } from "@/components/fx/GlitchText";
import { Parallax } from "@/components/fx/Parallax";
import { ScrambleText } from "@/components/fx/ScrambleText";
import { PlayButton } from "@/components/player/PlayButton";
import { ArrowGlyph } from "@/components/ui/glyphs";
import { Reveal } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { artist } from "@/data/artist";
import { releases } from "@/data/releases";
import { UPCOMING_HREF, upcoming } from "@/data/upcoming";
import { videos } from "@/data/videos";
import { SHOW_PLACEHOLDERS, getRelease, liveSocials, releaseQueue, releasesNewestFirst } from "@/lib/content";

export const metadata: Metadata = {
  title: "Profile",
  description: artist.bio.short,
  alternates: { canonical: "/about" },
  openGraph: { type: "profile", title: `${artist.name} — Profile`, description: artist.bio.short, url: "/about" },
};

/** Collaborators exactly as credited on the releases and the official video titles. */
function collaborators() {
  const map = new Map<string, string[]>();
  const add = (name: string, note: string) => {
    const list = map.get(name) ?? [];
    if (!list.includes(note)) list.push(note);
    map.set(name, list);
  };
  for (const r of releases) {
    for (const t of r.tracks) {
      for (const f of t.features ?? []) add(f, t.title);
      for (const c of t.credits ?? []) if (!c.placeholder && c.name !== artist.name) add(c.name, `${t.title} (${c.role.toLowerCase()})`);
    }
  }
  // Names that appear only in a video title, e.g. "(ft. Tnsisaiah, DamnnProdigy)".
  for (const v of videos) {
    if (!v.credit?.startsWith("ft. ")) continue;
    for (const name of v.credit.slice(4).split(",").map((n) => n.trim())) {
      if (!map.has(name)) add(name, `${v.display} (lyric video credit)`);
    }
  }
  return [...map.entries()].map(([name, notes]) => ({ name, notes }));
}

export default function AboutPage() {
  const first = releasesNewestFirst.at(-1)!;
  const tracks = releases.reduce((n, r) => n + r.tracks.length, 0);
  const corrupt = getRelease(artist.concept.corrupt.release)!;
  const restored = getRelease(artist.concept.restored.release)!;
  const facts: [string, React.ReactNode][] = [
    ["NAME", artist.name],
    ["BASED IN", artist.location],
    ["GENRE", artist.genres.join(" / ")],
    ["FIRST RELEASE", `${first.title} · ${first.date.slice(0, 4)}`],
    ["CATALOGUE", `${releases.length} releases · ${tracks} tracks`],
    ["VISUALS", `${videos.length} uploads on YouTube`],
    ["DISTRIBUTION", "Independent · UnitedMasters"],
    [
      "NEXT",
      <Link key="next" href={UPCOMING_HREF} className="text-signal underline decoration-1 underline-offset-4 hover:text-bone">
        {upcoming.title} · album · incoming
      </Link>,
    ],
  ];

  return (
    <div className="pt-[calc(var(--nav-h)+2.5rem)]">
      <div className="shell">
        <SectionLabel index="04" path="/PROFILE">
          <span>{artist.locationShort}</span>
        </SectionLabel>
        <h1 className="mt-8 font-display text-[clamp(2.75rem,15.5vw,17rem)]">
          <ScrambleText text="PROFILE" trigger="mount" />
        </h1>
      </div>

      <div className="shell mt-12 grid gap-x-6 gap-y-14 md:grid-cols-12">
        <div className="md:col-span-5">
          <div className="md:sticky md:top-24">
            <figure>
              <div className="relative aspect-[4/5] overflow-hidden bg-carbon">
                <Parallax className="absolute inset-[-8%]" distance={30}>
                  <Image
                    src={artist.photo.src}
                    alt={artist.photo.alt}
                    fill
                    sizes="(min-width: 768px) 42vw, 100vw"
                    loading="eager"
                    className="object-cover brightness-[0.8] contrast-125 grayscale"
                    style={{ objectPosition: "33% 45%" }}
                  />
                </Parallax>
                <div className="absolute inset-0 bg-abyss/60 mix-blend-color" aria-hidden="true" />
                <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,rgb(0_0_0/0.18)_0_2px,transparent_2px_4px)]" aria-hidden="true" />
              </div>
              <figcaption className="mono-label mt-3 flex justify-between gap-4">
                <span>SUBJECT // {artist.name}</span>
                {SHOW_PLACEHOLDERS ? <span className="text-signal">PHOTO CREDIT: DEV PLACEHOLDER</span> : null}
              </figcaption>
            </figure>
            <dl className="mt-10 border-t border-line">
              {facts.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[8.5rem_1fr] gap-4 border-b border-line py-2.5">
                  <dt className="mono-label">{k}</dt>
                  <dd className="text-sm text-bone">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className="md:col-span-6 md:col-start-7">
          <Reveal>
            <p className="editorial text-[clamp(1.75rem,3vw,2.75rem)] leading-[1.1] text-bone">{artist.bio.long[0]}</p>
          </Reveal>
          <div className="mt-12 space-y-6 text-[1.0625rem] leading-[1.75] text-chrome">
            {artist.bio.long.slice(1).map((p, i) => (
              <Reveal key={i}>
                <p>
                  <span className="mono-label mr-3 text-signal">§{String(i + 2).padStart(2, "0")}</span>
                  {p}
                </p>
              </Reveal>
            ))}
          </div>

          <Reveal className="mt-20">
            <SectionLabel index="§" path="/ARMORE_FILES/ARC" />
            <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
              {[corrupt, restored].map((r, i) => {
                const c = i === 0 ? artist.concept.corrupt : artist.concept.restored;
                const queue = releaseQueue(r);
                const index = r.tracks.findIndex((t) => t.title === c.file);
                return (
                  <div key={r.slug} className={i === 1 ? "col-start-3" : ""}>
                    <Link href={`/music/${r.slug}`} className="group block" data-cursor="OPEN FILE">
                      <div className="relative aspect-square overflow-hidden bg-carbon">
                        <Image src={r.cover} alt={`${r.title} cover art`} fill sizes="(min-width: 768px) 20vw, 40vw" className={i === 0 ? "object-cover contrast-125 hue-rotate-[200deg]" : "object-cover"} />
                      </div>
                    </Link>
                    <p className="mono-label mt-3">{c.position}</p>
                    <p className="mt-1 font-wide text-lg leading-none font-black break-all uppercase">
                      {i === 0 ? <GlitchText burst>{c.file}</GlitchText> : <span className="chrome-text">{c.file}</span>}
                    </p>
                    <div className="mt-4">
                      <PlayButton queue={queue} index={index} variant="icon" />
                    </div>
                  </div>
                );
              })}
              <span className="col-start-2 row-start-1 font-mono text-2xl text-signal" aria-hidden="true">
                <ArrowGlyph />
              </span>
            </div>
          </Reveal>

          <Reveal className="mt-20">
            <SectionLabel index="§" path="/CREDITS/COLLABORATORS" />
            <ul className="mt-6 border-t border-line">
              {collaborators().map((c) => (
                <li key={c.name} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line py-3">
                  <span className="font-wide text-xl font-black uppercase tracking-tight">{c.name}</span>
                  <span className="mono-label">{c.notes.join(" · ")}</span>
                </li>
              ))}
            </ul>
            <p className="mono-label mt-3">As credited on the streaming services and official video titles.</p>
          </Reveal>

          <Reveal className="mt-20">
            <SectionLabel index="§" path="/CHANNELS" />
            <ul className="mt-6 flex flex-wrap gap-2.5">
              {liveSocials.map((s) => (
                <li key={s.id}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="btn-bracket">
                    {s.label} ↗
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-10 flex flex-wrap gap-2.5">
              <Link href="/press" className="btn-bracket">
                PRESS KIT <ArrowGlyph />
              </Link>
              <Link href="/contact" className="btn-bracket">
                CONTACT <ArrowGlyph />
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
