import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ReleaseModal } from "@/components/music/ReleaseModal";
import { ReleaseSkeleton } from "@/components/music/ReleaseSkeleton";
import { ReleaseView } from "@/components/music/ReleaseView";
import { releases } from "@/data/releases";
import { getRelease } from "@/lib/content";

export function generateStaticParams() {
  return releases.map((r) => ({ slug: r.slug }));
}

async function ModalContent({ params }: { params: PageProps<"/music/[slug]">["params"] }) {
  const { slug } = await params;
  const release = getRelease(slug);
  if (!release) notFound();
  return <ReleaseView release={release} inModal headingId={`modal-${release.slug}`} />;
}

/** /music/[slug] opened from inside the site: the release as a dialog over the current page. */
export default function ReleaseModalPage(props: PageProps<"/music/[slug]">) {
  return (
    <ReleaseModal>
      <Suspense fallback={<ReleaseSkeleton />}>
        <ModalContent params={props.params} />
      </Suspense>
    </ReleaseModal>
  );
}
