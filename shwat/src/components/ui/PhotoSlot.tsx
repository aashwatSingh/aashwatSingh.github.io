import clsx from "clsx";
import Image from "next/image";
import type { Photo } from "@/data/types";

/** A photograph, or a clearly marked development placeholder for one that hasn't been supplied. */
export function PhotoSlot({ photo, sizes, className }: { photo: Photo; sizes: string; className?: string }) {
  const ratio = { aspectRatio: `${photo.width} / ${photo.height}` };
  if (!photo.src) {
    return (
      <figure className={className}>
        <div className="dev-placeholder grid place-items-center p-6 text-center" style={ratio}>
          <p className="mono-label text-signal">
            DEV PLACEHOLDER
            <br />
            <span className="text-chrome">{photo.caption}</span>
            <br />
            <span className="text-ash">
              {photo.width}×{photo.height} · HIDDEN IN PRODUCTION
            </span>
          </p>
        </div>
        <figcaption className="mono-label mt-2">{photo.caption}</figcaption>
      </figure>
    );
  }
  return (
    <figure className={className}>
      <div className={clsx("relative overflow-hidden bg-carbon")} style={ratio}>
        <Image src={photo.src} alt={photo.alt} fill sizes={sizes} className="object-cover" />
      </div>
      <figcaption className="mono-label mt-2 flex justify-between gap-4">
        <span>{photo.caption}</span>
        {photo.credit ? <span>PHOTO: {photo.credit}</span> : null}
      </figcaption>
    </figure>
  );
}
