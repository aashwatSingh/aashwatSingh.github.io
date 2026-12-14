import clsx from "clsx";

/** File-path style section label: `02 // /ARCHIVE/2025`. */
export function SectionLabel({ index, path, className, children }: { index: string; path: string; className?: string; children?: React.ReactNode }) {
  return (
    <div className={clsx("mono-label flex items-center justify-between gap-4 border-t border-line pt-4", className)}>
      <p>
        <span className="text-signal">{index}</span> <span className="text-ash">{"//"}</span> {path}
      </p>
      {children}
    </div>
  );
}
