import Link from "next/link";
import { GlitchText } from "@/components/fx/GlitchText";
import { ArrowGlyph } from "@/components/ui/glyphs";

export default function NotFound() {
  return (
    <div className="shell flex min-h-[80svh] flex-col justify-center pt-[var(--nav-h)]">
      <p className="mono-label text-signal">ERROR 404 // FILE NOT FOUND</p>
      <h1 className="mt-6 font-display text-[clamp(4rem,18vw,18rem)]">
        <GlitchText burst>404</GlitchText>
      </h1>
      <p className="mt-6 max-w-xl editorial text-3xl leading-tight text-chrome">The requested file is missing, moved or corrupted beyond recovery.</p>
      <pre className="mono-text mt-8 text-ash" aria-hidden="true">
        {"> fsck /archive ........ 1 ORPHANED PATH\n> suggestion ........... return to index"}
      </pre>
      <div className="mt-10 flex flex-wrap gap-2.5">
        <Link href="/" className="btn-bracket">
          <ArrowGlyph dir="left" /> HOME
        </Link>
        <Link href="/music" className="btn-bracket">
          OPEN ARCHIVE
        </Link>
      </div>
    </div>
  );
}
