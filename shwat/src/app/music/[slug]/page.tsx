import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ReleaseSkeleton } from "@/components/music/ReleaseSkeleton";
import { ReleaseView } from "@/components/music/ReleaseView";
import { JsonLd } from "@/components/seo/JsonLd";
import { ArrowGlyph } from "@/components/ui/glyphs";
import { artist } from "@/data/artist";
import { releases } from "@/data/releases";
import { getRelease } from "@/lib/content";
import { formatDateLong } from "@/lib/format";
import { releaseJsonLd } from "@/lib/structured-data";

export function generateStaticParams() {
  return releases.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: PageProps<"/music/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const release = getRelease(slug);
  if (!release) return {};
  const kind = release.type === "album" ? "Project" : "Single";
  const description = `${release.title} by ${artist.name}. ${kind}, released ${formatDateLong(release.date)}. ${release.tracks.length} track${release.tracks.length > 1 ? "s" : ""}. ${release.summary}`;
  return {
    title: `${release.title} (${kind}, ${release.date.slice(0, 4)})`,
    description,
    alternates: { canonical: `/music/${release.slug}` },
    openGraph: { type: "music.album", title: `${release.title} — ${artist.name}`, description, url: `/music/${release.slug}` },
    twitter: { card: "summary_large_image", title: `${release.title} — ${artist.name}`, description },
  };
}

async function ReleaseContent({ params }: { params: PageProps<"/music/[slug]">["params"] }) {
  const { slug } = await params;
  const release = getRelease(slug);
  if (!release) notFound();
  return (
    <>
      <ReleaseView release={release} headingId={`release-${release.slug}`} />
      <JsonLd data={releaseJsonLd(release)} />
    </>
  );
}

export default function ReleasePage(props: PageProps<"/music/[slug]">) {
  return (
    <div className="shell pt-[calc(var(--nav-h)+2.5rem)]">
      <Link href="/music" className="mono-label mb-10 inline-flex items-center gap-2 hover:text-bone">
        <ArrowGlyph dir="left" /> /ARCHIVE
      </Link>
      <Suspense fallback={<ReleaseSkeleton />}>
        <ReleaseContent params={props.params} />
      </Suspense>
    </div>
  );
}
