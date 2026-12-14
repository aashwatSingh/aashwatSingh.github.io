/** Shown for the instant while a release file streams in. */
export function ReleaseSkeleton() {
  return (
    <div className="grid gap-x-6 gap-y-12 lg:grid-cols-12" aria-busy="true" aria-live="polite">
      <div className="aspect-square bg-carbon lg:col-span-6">
        <div className="h-full w-full animate-pulse bg-[repeating-linear-gradient(0deg,rgb(237_237_237/0.03)_0_2px,transparent_2px_6px)]" />
      </div>
      <div className="lg:col-span-6">
        <p className="mono-label text-signal">
          DECRYPTING FILE<span className="caret">_</span>
        </p>
        <div className="mt-6 h-[clamp(2.75rem,6.5vw,6.75rem)] w-3/4 bg-carbon" />
        <div className="mt-6 h-6 w-1/2 bg-carbon" />
        <div className="mt-12 space-y-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="h-10 border-b border-line" />
          ))}
        </div>
      </div>
    </div>
  );
}
