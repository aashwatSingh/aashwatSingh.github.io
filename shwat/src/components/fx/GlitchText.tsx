import clsx from "clsx";
import type { ElementType, ReactNode } from "react";

/**
 * Text with pink/violet slice layers. The glitch fires on hover/focus of the element itself or of
 * an ancestor with the `group` class (or `data-active="true"`). Children must be plain text.
 */
export function GlitchText({
  children,
  as: Tag = "span",
  className,
  burst,
}: {
  children: string;
  as?: ElementType;
  className?: string;
  /** Glitch once on mount. */
  burst?: boolean;
}): ReactNode {
  return (
    <Tag className={clsx("glitch", className)} data-text={children} data-burst={burst ? "true" : undefined}>
      {children}
    </Tag>
  );
}
