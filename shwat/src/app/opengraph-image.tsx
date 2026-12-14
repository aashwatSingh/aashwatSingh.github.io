import { ImageResponse } from "next/og";
import { artist } from "@/data/artist";
import { logoSvg, svgDataUri } from "@/lib/brand-svg";
import { latestRelease } from "@/lib/content";
import { formatDateShort } from "@/lib/format";
import { ogFonts, publicImage } from "@/lib/og";

export const alt = `${artist.name} — official site. ${artist.location}.`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const fonts = await ogFonts();
const photo = await publicImage(artist.photo.src);
const mark = logoSvg({ variant: "stacked", fill: "chrome", pad: 0 });

export default function Image() {
  const markWidth = 1080;
  const markHeight = Math.round((markWidth * mark.height) / mark.width);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#050505", fontFamily: "Mono" }}>
        <img src={photo} alt="" width={1200} height={900} style={{ position: "absolute", top: -120, left: 0, width: 1200, height: 900, objectFit: "cover", opacity: 0.5 }} />
        <div style={{ position: "absolute", inset: 0, display: "flex", background: "linear-gradient(180deg, rgba(36,0,70,0.55) 0%, rgba(5,5,5,0.35) 40%, #050505 88%)" }} />
        <div style={{ position: "absolute", top: 44, left: 60, right: 60, display: "flex", justifyContent: "space-between", color: "#A6A6A6", fontSize: 20, letterSpacing: 3 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ width: 10, height: 10, background: "#FF0080" }} />
            DFW, TX // SYSTEM ONLINE
          </span>
          <span>OFFICIAL SITE</span>
        </div>
        <img src={svgDataUri(mark.svg)} alt="" width={markWidth} height={markHeight} style={{ position: "absolute", left: 60, bottom: 110 }} />
        <div style={{ position: "absolute", left: 60, right: 60, bottom: 44, display: "flex", justifyContent: "space-between", color: "#EDEDED", fontSize: 20, letterSpacing: 3 }}>
          <span>HIP-HOP · UNDERGROUND RAP</span>
          <span>
            LATEST: {latestRelease.title} — {formatDateShort(latestRelease.date)}
          </span>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
