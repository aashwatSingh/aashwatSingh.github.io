import { STACKED, type Lockup } from "./glyphs";

export interface Band {
  y0: number;
  y1: number;
  dx: number;
}

/**
 * The wordmark is drawn in horizontal bands; two bands of the stacked lockup are displaced
 * sideways. This is the custom cut that makes the mark, shared by the React component, the logo
 * files, the favicon set and the Open Graph images.
 */
export function bands(lockup: Lockup, cut = true): { bands: Band[]; padX: number } {
  const padX = lockup.width * 0.05;
  const padY = lockup.height * 0.06;
  if (!cut || lockup !== STACKED) return { bands: [{ y0: -padY, y1: lockup.height + padY, dx: 0 }], padX };
  const [top, bottom] = lockup.lines;
  const slices = [
    { y: top.y + top.h * 0.56, h: top.h * 0.075, dx: lockup.width * 0.012 },
    { y: bottom.y + bottom.h * 0.3, h: bottom.h * 0.12, dx: -lockup.width * 0.008 },
  ];
  const out: Band[] = [];
  let y = -padY;
  for (const s of slices) {
    out.push({ y0: y, y1: s.y, dx: 0 }, { y0: s.y, y1: s.y + s.h, dx: s.dx });
    y = s.y + s.h;
  }
  out.push({ y0: y, y1: lockup.height + padY, dx: 0 });
  return { bands: out, padX };
}
