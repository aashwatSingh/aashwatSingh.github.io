import { readFileSync } from "node:fs";
import { join } from "node:path";
import { strToU8, zipSync, type Zippable } from "fflate";
import { pressPhotos } from "@/data/media";
import { LOGO_FILES, logoSvg } from "@/lib/brand-svg";
import { releasesNewestFirst, visible } from "@/lib/content";
import { bioText, discographyText, linksText, readmeText } from "@/lib/press-kit";

/**
 * The downloadable press kit. Built from the same data as the site, at build time (synchronous
 * file reads keep the handler static), so it is always in step with the pages.
 */
export function GET() {
  const pub = (p: string) => readFileSync(join(process.cwd(), "public", p));
  const files: Zippable = {
    "bio.txt": strToU8(bioText()),
    "discography.txt": strToU8(discographyText()),
    "links.txt": strToU8(linksText()),
  };
  for (const logo of LOGO_FILES) files[`logos/${logo.file}`] = strToU8(logoSvg(logo).svg);
  // Only verified photos with a file; placeholders never ship.
  for (const photo of visible(pressPhotos, false)) {
    if (photo.src && photo.downloadable) files[`photos/${photo.src.split("/").pop()}`] = [pub(photo.src), { level: 0 }];
  }
  for (const r of releasesNewestFirst) files[`covers/${r.slug}.jpg`] = [pub(r.cover), { level: 0 }];
  files["README.txt"] = strToU8(readmeText(Object.keys(files).sort()));

  const zip = zipSync({ "shwat-zpytfxre-press-kit": files }, { level: 6, mtime: new Date("2026-01-01T00:00:00Z") });
  return new Response(zip as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="shwat-zpytfxre-press-kit.zip"',
      "Cache-Control": "public, max-age=3600",
    },
  });
}
