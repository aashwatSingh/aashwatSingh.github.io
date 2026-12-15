import type { Metadata } from "next";
import { Parallax } from "@/components/fx/Parallax";
import { ScrambleText } from "@/components/fx/ScrambleText";
import { PhotoSlot } from "@/components/ui/PhotoSlot";
import { Reveal } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { LyricFiles } from "@/components/visuals/LyricFiles";
import { VideoTile } from "@/components/visuals/VideoTile";
import { artist, socials } from "@/data/artist";
import { behindTheScenes, promoPhotos } from "@/data/media";
import { musicVideos, videos, visualizerVideos } from "@/data/videos";
import { getRelease, visible } from "@/lib/content";

export const metadata: Metadata = {
  title: "Visuals",
  description: `The CITY CLEAR.mp4 music video, visualizers for THE STORM, NOCTURNAL and OVERRIDE, and the ARMORE FILES (V1) lyric videos from ${artist.name}.`,
  alternates: { canonical: "/visuals" },
};

const youtube = socials.find((s) => s.id === "youtube")!;

/** Staggered spans for the visualizer grid, repeating every three tiles. */
const VISUALIZER_SPANS = ["md:col-span-7", "md:col-span-5 md:mt-40", "md:col-span-6 md:col-start-4"];

export default function VisualsPage() {
  const shorts = videos.filter((v) => v.kind === "short");
  const lyric = videos.filter((v) => v.kind === "lyric").map((v) => ({ ...v, releaseTitle: v.release ? getRelease(v.release)?.title : undefined }));
  const moving = [...musicVideos, ...visualizerVideos, ...shorts].map((v) => v.id);
  const photos = visible(promoPhotos);
  const bts = visible(behindTheScenes);

  const sections = [
    { id: "music-video", label: musicVideos.length === 1 ? "MUSIC VIDEO" : "MUSIC VIDEOS", count: musicVideos.length },
    { id: "visualizers", label: "VISUALIZERS", count: visualizerVideos.length },
    ...(shorts.length ? [{ id: "shorts", label: "SHORTS", count: shorts.length }] : []),
    { id: "lyric-files", label: "LYRIC FILES", count: lyric.length },
    ...(photos.length || bts.length ? [{ id: "photography", label: "PHOTOGRAPHY", count: photos.length + bts.length }] : []),
  ];

  return (
    <div className="pt-[calc(var(--nav-h)+2.5rem)]">
      <div className="shell">
        <SectionLabel index="03" path="/VISUALS">
          <a href={youtube.url!} target="_blank" rel="noopener noreferrer" className="hover:text-bone">
            YOUTUBE {youtube.handle} ↗
          </a>
        </SectionLabel>
        <h1 className="mt-8 font-display text-[clamp(2.75rem,15.5vw,17rem)]">
          <ScrambleText text="VISUALS" trigger="mount" />
        </h1>
        <nav aria-label="Sections" className="mt-8 border-y border-line">
          <ul className="mono-label flex flex-wrap gap-x-8 gap-y-2 py-3">
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="hover:text-bone">
                  {s.label} <span className="text-ash">{String(s.count).padStart(2, "0")}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <section id="music-video" aria-labelledby="h-music-video" className="shell mt-12 scroll-mt-24">
        <SectionLabel index="A" path="/VISUALS/MUSIC_VIDEO">
          <span>{musicVideos.length === 1 ? "THE MUSIC VIDEO" : `${String(musicVideos.length).padStart(2, "0")} MUSIC VIDEOS`}</span>
        </SectionLabel>
        <h2 id="h-music-video" className="sr-only">
          {musicVideos.length === 1 ? "Music video" : "Music videos"}
        </h2>
        <div className="mt-6 space-y-12">
          {musicVideos.map((v) => (
            <Reveal key={v.id}>
              <VideoTile video={v} list={moving} sizes="100vw" eager aspect="aspect-[16/9] md:aspect-[2.35/1]" titleClassName="text-3xl md:text-5xl" />
            </Reveal>
          ))}
        </div>
      </section>

      <section id="visualizers" aria-labelledby="h-visualizers" className="shell mt-28 scroll-mt-24">
        <SectionLabel index="B" path="/VISUALS/VISUALIZERS">
          <span>{String(visualizerVideos.length).padStart(2, "0")} VISUALIZERS</span>
        </SectionLabel>
        <h2 id="h-visualizers" className="mt-8 font-display text-[clamp(2rem,7vw,7.5rem)]">
          VISUALIZERS
        </h2>
        <div className="mt-10 grid gap-x-6 gap-y-12 md:grid-cols-12">
          {visualizerVideos.map((v, i) => (
            <Reveal key={v.id} className={VISUALIZER_SPANS[i % VISUALIZER_SPANS.length]} delay={(i % 3) * 0.06}>
              <Parallax distance={i % 2 === 0 ? 20 : 50}>
                <VideoTile video={v} list={moving} sizes="(min-width: 768px) 58vw, 100vw" titleClassName="text-2xl md:text-3xl" />
              </Parallax>
            </Reveal>
          ))}
        </div>
      </section>

      {shorts.length ? (
        <section id="shorts" aria-labelledby="h-shorts" className="shell mt-28 scroll-mt-24">
          <SectionLabel index="C" path="/VISUALS/SHORTS" />
          <h2 id="h-shorts" className="sr-only">
            Shorts
          </h2>
          <div className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 md:grid-cols-12">
            {shorts.map((v) => (
              <Reveal key={v.id} className="md:col-span-3">
                <VideoTile video={v} list={moving} aspect="aspect-[9/16]" sizes="(min-width: 768px) 25vw, (min-width: 640px) 50vw, 100vw" titleClassName="text-2xl" />
              </Reveal>
            ))}
          </div>
        </section>
      ) : null}

      <section id="lyric-files" aria-labelledby="h-lyric" className="shell mt-28 scroll-mt-24">
        <SectionLabel index={shorts.length ? "D" : "C"} path="/VISUALS/LYRIC_FILES">
          <span>{String(lyric.length).padStart(2, "0")} OFFICIAL LYRIC VIDEOS</span>
        </SectionLabel>
        <h2 id="h-lyric" className="mt-8 font-display text-[clamp(2rem,7vw,7.5rem)]">
          LYRIC FILES
        </h2>
        <div className="mt-10">
          <LyricFiles items={lyric} />
        </div>
      </section>

      {photos.length || bts.length ? (
        <section id="photography" aria-labelledby="h-photo" className="shell mt-28 scroll-mt-24">
          <SectionLabel index={shorts.length ? "E" : "D"} path="/VISUALS/PHOTOGRAPHY" />
          <h2 id="h-photo" className="mt-8 font-display text-[clamp(2rem,7vw,7.5rem)]">
            PHOTOGRAPHY
          </h2>
          <div className="mt-10 grid gap-x-6 gap-y-10 md:grid-cols-12">
            {photos.map((p, i) => (
              <PhotoSlot key={`promo-${i}`} photo={p} sizes="(min-width: 768px) 40vw, 100vw" className={i % 2 === 0 ? "md:col-span-5" : "md:col-span-6 md:col-start-7 md:mt-24"} />
            ))}
          </div>
          {bts.length ? (
            <>
              <h3 className="mono-label mt-16 mb-6 text-bone">BEHIND THE SCENES</h3>
              <div className="grid gap-x-6 gap-y-10 md:grid-cols-12">
                {bts.map((p, i) => (
                  <PhotoSlot key={`bts-${i}`} photo={p} sizes="(min-width: 768px) 40vw, 100vw" className={i % 2 === 0 ? "md:col-span-6" : "md:col-span-4 md:col-start-9"} />
                ))}
              </div>
            </>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
