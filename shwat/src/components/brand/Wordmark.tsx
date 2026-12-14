import clsx from "clsx";
import { bands } from "./geometry";
import { INLINE, MONOGRAM, STACKED, type Lockup } from "./glyphs";

const LOCKUPS = { stacked: STACKED, inline: INLINE, monogram: MONOGRAM } as const;

export type WordmarkVariant = keyof typeof LOCKUPS;
export type WordmarkFill = "chrome" | "bone" | "obsidian" | "current";

const FILLS: Record<WordmarkFill, string> = {
  chrome: "url(#wm-chrome)",
  bone: "#EDEDED",
  obsidian: "#050505",
  current: "currentColor",
};

function Paths({ lockup, fill, cut = true }: { lockup: Lockup; fill: string; cut?: boolean }) {
  const glyphs = lockup.lines.map((l, i) => <path key={i} d={l.d} fill={fill} />);
  if (!cut || lockup !== STACKED) return <>{glyphs}</>;
  // Nested viewports clip each band without ids, so any number of marks can share a page.
  const { bands: list, padX } = bands(lockup);
  return (
    <>
      {list.map((b, i) => (
        <svg
          key={i}
          x={b.dx - padX}
          y={b.y0}
          width={lockup.width + padX * 2}
          height={b.y1 - b.y0}
          viewBox={`${-padX} ${b.y0} ${lockup.width + padX * 2} ${b.y1 - b.y0}`}
          overflow="hidden"
        >
          {glyphs}
        </svg>
      ))}
    </>
  );
}

interface Props {
  variant?: WordmarkVariant;
  fill?: WordmarkFill;
  /** "hover" glitches on hover, "on" glitches continuously, "off" never. */
  glitch?: "off" | "hover" | "on";
  className?: string;
  /** Accessible name; pass `null` when the mark sits next to the same text. */
  title?: string | null;
}

/**
 * The SHWAT ZPYTFXRE wordmark: Archivo Expanded Black outlines with two displaced slices.
 * The chrome gradient is defined once in <SvgDefs /> in the root layout.
 */
export function Wordmark({ variant = "stacked", fill = "chrome", glitch = "off", className, title = "SHWAT ZPYTFXRE" }: Props) {
  const lockup = LOCKUPS[variant];
  const viewBox = `0 0 ${lockup.width} ${lockup.height}`;
  const a11y = title ? { role: "img" as const, "aria-label": title } : { "aria-hidden": true as const };
  return (
    <span className={clsx("wm relative block", className)} data-glitch={glitch} {...a11y}>
      <svg viewBox={viewBox} className="relative block h-auto w-full overflow-visible" aria-hidden="true">
        <Paths lockup={lockup} fill={FILLS[fill]} />
      </svg>
      {glitch !== "off" ? (
        <>
          <svg viewBox={viewBox} className="wm-layer wm-a h-auto w-full overflow-visible mix-blend-screen" aria-hidden="true">
            <Paths lockup={lockup} fill="#FF0080" cut={false} />
          </svg>
          <svg viewBox={viewBox} className="wm-layer wm-b h-auto w-full overflow-visible mix-blend-screen" aria-hidden="true">
            <Paths lockup={lockup} fill="#8B00FF" cut={false} />
          </svg>
        </>
      ) : null}
    </span>
  );
}

/** Shared SVG definitions. Rendered once in the layout, never inside hidden subtrees. */
export function SvgDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}>
      <defs>
        <linearGradient id="wm-chrome" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.2" stopColor="#DADADA" />
          <stop offset="0.44" stopColor="#8E8E8E" />
          <stop offset="0.5" stopColor="#3A3A3F" />
          <stop offset="0.58" stopColor="#B4B4B4" />
          <stop offset="0.8" stopColor="#F4F4F4" />
          <stop offset="1" stopColor="#9C9C9C" />
        </linearGradient>
        {/* Channel isolation for the RGB-split hover on images. */}
        <filter id="ch-pink" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="1 0 0 0 0  0 0 0 0 0  0.5 0 0 0 0  0 0 0 1 0" />
        </filter>
        <filter id="ch-violet" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0 0 0.545 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" />
        </filter>
      </defs>
    </svg>
  );
}
