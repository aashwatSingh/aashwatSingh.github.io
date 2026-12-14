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
import { videos } from "@/data/videos";
import { getRelease, visible } from "@/lib/content";

export const metadata: Metadata = {
  title: "Visuals",
  description: `Videos, official visualizers, lyric videos and clips from ${artist.name}: THE STORM, NOCTURNAL, OVERRIDE and the ARMORE FILES (V1) lyric files.`,
  alternates: { canonical: "/visuals" },
};

const youtube = socials.find((s) => s.id === "youtube")!;

export default function VisualsPage() {
  const featured = videos.filter((v) => v.kind === "video");
  const visualizers = videos.filter((v) => v.kind === "visualizer");
  const clips = videos.filter((v) => v.kind === "clip" || v.kind === "short");
  const lyric = videos.filter((v) => v.kind === "lyric").map((v) => ({ ...v, releaseTitle: v.release ? getRelease(v.release)?.title : undefined }));
  const moving = [...featured, ...visualizers, ...clips].map((v) => v.id);
  const photos = visible(promoPhotos);
  const bts = visible(behindTheScenes);

  const sections = [
    { id: "video", label: "VIDEO", count: featured.length },
    { id: "visualizers", label: "VISUALIZERS", count: visualizers.length },
    { id: "clips", label: "CLIPS", count: clips.length },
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

      <section id="video" aria-label="Video" className="mt-12 scroll-mt-24">
        {featured.map((v) => (
          <Reveal key={v.id} className="shell">
            <VideoTile video={v} list={moving} sizes="100vw" eager aspect="aspect-[16/9] md:aspect-[2.35/1]" titleClassName="text-3xl md:text-5xl" />
          </Reveal>
        ))}
      </section>

      <section id="visualizers" aria-labelledby="h-visualizers" className="shell mt-28 scroll-mt-24">
        <SectionLabel index="A" path="/VISUALS/VISUALIZERS" />
        <h2 id="h-visualizers" className="sr-only">
          Official visualizers
        </h2>
        <div className="mt-10 grid gap-x-6 gap-y-12 md:grid-cols-12">
          {visualizers.map((v, i) => (
            <Reveal key={v.id} className={i % 2 === 0 ? "md:col-span-7" : "md:col-span-5 md:mt-40"} delay={i * 0.06}>
              <Parallax distance={i % 2 === 0 ? 20 : 50}>
                <VideoTile video={v} list={moving} sizes="(min-width: 768px) 58vw, 100vw" titleClassName="text-2xl md:text-3xl" />
              </Parallax>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="clips" aria-labelledby="h-clips" className="shell mt-28 scroll-mt-24">
        <SectionLabel index="B" path="/VISUALS/CLIPS" />
        <h2 id="h-clips" className="sr-only">
          Clips and shorts
        </h2>
        <div className="mt-10 grid items-end gap-x-6 gap-y-12 md:grid-cols-12">
          {clips.map((v) => (
            <Reveal key={v.id} className={v.kind === "short" ? "md:col-span-3 md:col-start-10" : "md:col-span-7"}>
              <VideoTile
                video={v}
                list={moving}
                aspect={v.kind === "short" ? "aspect-[9/16]" : "aspect-video"}
                sizes={v.kind === "short" ? "(min-width: 768px) 25vw, 100vw" : "(min-width: 768px) 58vw, 100vw"}
                titleClassName="text-2xl"
              />
            </Reveal>
          ))}
        </div>
      </section>

      <section id="lyric-files" aria-labelledby="h-lyric" className="shell mt-28 scroll-mt-24">
        <SectionLabel index="C" path="/VISUALS/LYRIC_FILES">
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
          <SectionLabel index="D" path="/VISUALS/PHOTOGRAPHY" />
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
