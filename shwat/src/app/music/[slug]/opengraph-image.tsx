import { ImageResponse } from "next/og";
import { artist } from "@/data/artist";
import { releases } from "@/data/releases";
import { logoSvg, svgDataUri } from "@/lib/brand-svg";
import { getRelease } from "@/lib/content";
import { formatDateShort, formatDurationPadded } from "@/lib/format";
import { ogFonts, publicImage } from "@/lib/og";

export const alt = `Release by ${artist.name}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return releases.map((r) => ({ slug: r.slug }));
}

const fonts = await ogFonts();
const mark = logoSvg({ variant: "inline", fill: "white", pad: 0 });

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const release = getRelease(slug) ?? releases[0];
  const cover = await publicImage(release.cover);
  const runtime = formatDurationPadded(release.tracks.reduce((n, t) => n + t.duration, 0));
  const titleSize = release.title.length > 14 ? 76 : release.title.length > 9 ? 96 : 120;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#050505", fontFamily: "Mono", color: "#EDEDED" }}>
        <div style={{ position: "absolute", inset: 0, display: "flex", background: `radial-gradient(60% 80% at 25% 50%, ${release.accent}55, transparent 70%)` }} />
        <img src={cover} alt="" width={510} height={510} style={{ position: "absolute", left: 60, top: 60, width: 510, height: 510, objectFit: "cover" }} />
        <div style={{ position: "absolute", left: 630, right: 60, top: 60, bottom: 60, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <img src={svgDataUri(mark.svg)} alt="" width={360} height={Math.round((360 * mark.height) / mark.width)} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 20, letterSpacing: 3, color: release.integrity === "CORRUPT" ? "#FF0080" : "#A6A6A6" }}>
              /ARCHIVE/{release.date.slice(0, 4)}/{release.fileName}
            </span>
            <span style={{ fontFamily: "Archivo", fontSize: titleSize, lineHeight: 0.9, marginTop: 18, letterSpacing: -2 }}>{release.title}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 20, letterSpacing: 3, color: "#A6A6A6" }}>
            <span>{release.type === "album" ? "PROJECT" : "SINGLE"} · {release.tracks.length} TRK · {runtime}</span>
            <span>{formatDateShort(release.date)}</span>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
