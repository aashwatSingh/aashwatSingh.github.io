import clsx from "clsx";
import Image from "next/image";

/**
 * An image that tears into pink/violet channels when its `group` ancestor is hovered or focused.
 * The channel layers reuse the same optimised file, so they cost no extra bytes.
 */
export function CorruptImage({
  src,
  alt,
  sizes,
  className,
  imgClassName,
  eager,
  quality,
}: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  imgClassName?: string;
  eager?: boolean;
  quality?: number;
}) {
  const common = { src, sizes, fill: true as const, quality, loading: eager ? ("eager" as const) : undefined };
  return (
    <span className={clsx("corrupt block overflow-hidden bg-carbon", className)}>
      <Image {...common} alt={alt} className={clsx("object-cover transition-transform duration-700 ease-out-expo group-hover:scale-[1.03]", imgClassName)} />
      <Image {...common} alt="" aria-hidden="true" className="corrupt-layer corrupt-r object-cover" style={{ filter: "url(#ch-pink)" }} />
      <Image {...common} alt="" aria-hidden="true" className="corrupt-layer corrupt-b object-cover" style={{ filter: "url(#ch-violet)" }} />
    </span>
  );
}
