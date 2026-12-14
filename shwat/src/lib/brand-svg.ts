import { bands } from "@/components/brand/geometry";
import { INLINE, MONOGRAM, STACKED, type Lockup } from "@/components/brand/glyphs";

export type LogoVariant = "stacked" | "inline" | "monogram";
export type LogoFill = "chrome" | "white" | "black";

const LOCKUPS: Record<LogoVariant, Lockup> = { stacked: STACKED, inline: INLINE, monogram: MONOGRAM };

const CHROME_STOPS = [
  [0, "#FFFFFF"],
  [0.2, "#DADADA"],
  [0.44, "#8E8E8E"],
  [0.5, "#3A3A3F"],
  [0.58, "#B4B4B4"],
  [0.8, "#F4F4F4"],
  [1, "#9C9C9C"],
] as const;

/** Standalone SVG of the wordmark, for logo downloads, OG images and icons. */
export function logoSvg({
  variant = "stacked",
  fill = "chrome",
  background,
  pad = 0.08,
}: {
  variant?: LogoVariant;
  fill?: LogoFill;
  background?: string;
  /** Padding around the mark, as a fraction of its height. */
  pad?: number;
}): { svg: string; width: number; height: number } {
  const lockup = LOCKUPS[variant];
  const p = lockup.height * pad;
  const width = lockup.width + p * 2;
  const height = lockup.height + p * 2;
  const paint = fill === "chrome" ? "url(#c)" : fill === "white" ? "#EDEDED" : "#050505";
  const glyphs = lockup.lines.map((l) => `<path d="${l.d}" fill="${paint}"/>`).join("");
  const { bands: list, padX } = bands(lockup);
  const body = list
    .map(
      (b) =>
        `<svg x="${(b.dx - padX).toFixed(1)}" y="${b.y0.toFixed(1)}" width="${(lockup.width + padX * 2).toFixed(1)}" height="${(b.y1 - b.y0).toFixed(1)}" viewBox="${(-padX).toFixed(1)} ${b.y0.toFixed(1)} ${(lockup.width + padX * 2).toFixed(1)} ${(b.y1 - b.y0).toFixed(1)}" overflow="hidden">${glyphs}</svg>`,
    )
    .join("");
  const defs =
    fill === "chrome"
      ? `<defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1">${CHROME_STOPS.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient></defs>`
      : "";
  const bg = background ? `<rect x="${-p}" y="${-p}" width="${width}" height="${height}" fill="${background}"/>` : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-p} ${-p} ${width.toFixed(1)} ${height.toFixed(1)}" width="${Math.round(width)}" height="${Math.round(height)}">${defs}${bg}${body}</svg>`;
  return { svg, width, height };
}

export function svgDataUri(svg: string): string {
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/** Logo files offered in the press kit: [file name, options]. */
export const LOGO_FILES: { file: string; label: string; variant: LogoVariant; fill: LogoFill; background?: string }[] = [
  { file: "shwat-zpytfxre-wordmark-chrome.svg", label: "Wordmark · chrome", variant: "stacked", fill: "chrome" },
  { file: "shwat-zpytfxre-wordmark-white.svg", label: "Wordmark · white", variant: "stacked", fill: "white" },
  { file: "shwat-zpytfxre-wordmark-black.svg", label: "Wordmark · black", variant: "stacked", fill: "black" },
  { file: "shwat-zpytfxre-inline-white.svg", label: "Inline · white", variant: "inline", fill: "white" },
  { file: "shwat-zpytfxre-inline-black.svg", label: "Inline · black", variant: "inline", fill: "black" },
  { file: "shwat-zpytfxre-monogram.svg", label: "Monogram · chrome", variant: "monogram", fill: "chrome", background: "#050505" },
];
