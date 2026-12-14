import { ImageResponse } from "next/og";
import { LOGO_FILES, logoSvg, svgDataUri } from "@/lib/brand-svg";

/** Every logo is offered as SVG and as a 3000px-wide transparent PNG. */
export function generateStaticParams() {
  return LOGO_FILES.flatMap((l) => [{ file: l.file }, { file: l.file.replace(/\.svg$/, ".png") }]);
}

export async function GET(_request: Request, ctx: RouteContext<"/press/logos/[file]">) {
  const { file } = await ctx.params;
  const entry = LOGO_FILES.find((l) => l.file === file || l.file.replace(/\.svg$/, ".png") === file);
  if (!entry) return new Response("Not found", { status: 404 });
  const { svg, width, height } = logoSvg({ variant: entry.variant, fill: entry.fill, background: entry.background });

  if (file.endsWith(".svg")) {
    return new Response(svg, {
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Content-Disposition": `inline; filename="${file}"`,
        "Cache-Control": "public, max-age=86400",
      },
    });
  }

  const w = entry.variant === "monogram" ? 1024 : 3000;
  const h = Math.round((w * height) / width);
  return new ImageResponse(
    (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={svgDataUri(svg)} width={w} height={h} alt="" />
    ),
    { width: w, height: h },
  );
}
