import { ImageResponse } from "next/og";
import { artist } from "@/data/artist";
import { upcoming } from "@/data/upcoming";
import { svgDataUri } from "@/lib/brand-svg";
import { kickPoints } from "@/lib/kick";
import { ogFonts } from "@/lib/og";

export const alt = `${upcoming.title}: the next album from ${artist.name}. Incoming.`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const fonts = await ogFonts();

/** The same 808 the teaser page traces, drawn across the card. */
function scope(): string {
  const w = 1080;
  const h = 260;
  const d = kickPoints(w, 700, 2.2)
    .map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${(h / 2 - y * (h / 2) * 0.86).toFixed(1)}`)
    .join(" ");
  const grid = Array.from({ length: 9 }, (_, i) => `<line x1="${((i + 1) * w) / 10}" y1="0" x2="${((i + 1) * w) / 10}" y2="${h}" />`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<g stroke="rgba(237,237,237,0.07)" stroke-width="1">${grid}<line x1="0" y1="${h / 2}" x2="${w}" y2="${h / 2}" /></g>
<path d="${d}" fill="none" stroke="rgba(255,0,128,0.35)" stroke-width="9" stroke-linejoin="round"/>
<path d="${d}" fill="none" stroke="#EDEDED" stroke-width="2" stroke-linejoin="round"/>
</svg>`;
}

const trace = svgDataUri(scope());

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#050505", fontFamily: "Mono" }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            background: "radial-gradient(80% 70% at 15% 100%, rgba(139,0,255,0.35), rgba(5,5,5,0) 60%), radial-gradient(50% 50% at 95% 0%, rgba(255,0,128,0.18), rgba(5,5,5,0) 70%)",
          }}
        />
        <div style={{ position: "absolute", top: 44, left: 60, right: 60, display: "flex", justifyContent: "space-between", color: "#A6A6A6", fontSize: 20, letterSpacing: 3 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 12, color: "#FF0080" }}>
            <span style={{ width: 10, height: 10, background: "#FF0080" }} />
            INCOMING TRANSMISSION
          </span>
          <span>{`/INCOMING/${upcoming.fileName}`}</span>
        </div>
        <img src={trace} alt="" width={1080} height={260} style={{ position: "absolute", left: 60, top: 100 }} />
        <div style={{ position: "absolute", left: 54, bottom: 100, display: "flex", fontFamily: "Archivo", fontSize: 172, lineHeight: 0.84, letterSpacing: -6, color: "#EDEDED" }}>
          <span style={{ color: "#FF0080" }}>808</span>
          <span style={{ marginLeft: 36 }}>WATT</span>
        </div>
        <div style={{ position: "absolute", left: 60, right: 60, bottom: 44, display: "flex", justifyContent: "space-between", color: "#EDEDED", fontSize: 20, letterSpacing: 3 }}>
          <span>{artist.name} · NEXT ALBUM</span>
          <span style={{ color: "#A6A6A6" }}>
            ENCRYPTED · {upcoming.releaseDate ? upcoming.releaseDate.slice(0, 10).replaceAll("-", ".") : "[REDACTED]"}
          </span>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
