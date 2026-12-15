"use client";

/* The 808 WATT instrument panel: an oscilloscope tracing an 808 kick at 140 BPM, a power meter that
   reads up to 808 W, and a PUSH button that fires a real (synthesised) 808 and surges the panel.
   Drawing runs in one requestAnimationFrame loop outside React; it pauses offscreen and in hidden
   tabs, and under reduced motion the panel is drawn once and only redrawn on a push. */

import clsx from "clsx";
import { useEffect, useRef } from "react";
import { BEAT, BPM, WINDOW, kickEnvelope, kickSample, playKick } from "@/lib/kick";
import { useReducedMotion } from "@/lib/hooks";

const SEGMENTS = 32;
const HOT = 24; // segments from here up are red-lined
const IDLE = 0.55; // amplitude while idling; a push takes it to 1 (808 W)
const SURGE_MS = 1400;

export function WattConsole({ className, compact }: { className?: string; compact?: boolean }) {
  const reduced = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const meter = useRef<HTMLDivElement>(null);
  const readout = useRef<HTMLSpanElement>(null);
  const t0 = useRef(0);
  const surgeAt = useRef(-Infinity);
  const draw = useRef<(now: number) => void>(() => {});

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    let w = 0;
    let h = 0;

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = cv.clientWidth;
      h = cv.clientHeight;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const trace = (from: number, to: number, amp: number, sat: number) => {
      ctx.beginPath();
      for (let x = from; x <= to; x += 1) {
        const y = h / 2 - kickSample((x / w) * WINDOW, sat) * amp * (h / 2) * 0.82;
        if (x === from) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    };

    draw.current = (now: number) => {
      if (!w || !h) return;
      const surge = Math.max(0, 1 - (now - surgeAt.current) / SURGE_MS) ** 2;
      const override = document.documentElement.dataset.theme === "override";
      const hot = surge > 0.05 || override;
      const glow = hot ? "255 0 128" : "139 0 255";
      const amp = IDLE + (1 - IDLE) * surge;
      const sat = 1.4 + 4 * surge;
      const phase = reduced ? WINDOW : ((now - t0.current) / 1000) % BEAT;
      const sweep = Math.min(w, (phase / WINDOW) * w);

      ctx.clearRect(0, 0, w, h);
      // Graticule: 10 × 8 divisions, brighter centre axes.
      ctx.lineWidth = 1;
      for (let i = 1; i < 10; i++) {
        ctx.strokeStyle = i === 5 ? "rgb(237 237 237 / 0.12)" : "rgb(237 237 237 / 0.05)";
        ctx.beginPath();
        ctx.moveTo(Math.round((i * w) / 10) + 0.5, 0);
        ctx.lineTo(Math.round((i * w) / 10) + 0.5, h);
        ctx.stroke();
      }
      for (let i = 1; i < 8; i++) {
        ctx.strokeStyle = i === 4 ? "rgb(237 237 237 / 0.12)" : "rgb(237 237 237 / 0.05)";
        ctx.beginPath();
        ctx.moveTo(0, Math.round((i * h) / 8) + 0.5);
        ctx.lineTo(w, Math.round((i * h) / 8) + 0.5);
        ctx.stroke();
      }
      // Persistence: the previous sweep, faded.
      trace(0, w, amp, sat);
      ctx.strokeStyle = "rgb(237 237 237 / 0.13)";
      ctx.lineWidth = 1;
      ctx.stroke();
      // The live sweep: a wide soft pass for the phosphor glow, then the beam.
      trace(0, sweep, amp, sat);
      ctx.lineJoin = "round";
      ctx.strokeStyle = `rgb(${glow} / ${0.22 + surge * 0.3})`;
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.strokeStyle = hot ? "#ff4da6" : "#ededed";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      if (!reduced && sweep < w) {
        const y = h / 2 - kickSample(phase, sat) * amp * (h / 2) * 0.82;
        ctx.fillStyle = `rgb(${glow} / 0.9)`;
        ctx.beginPath();
        ctx.arc(sweep, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Meter and readout follow the envelope of the current hit.
      const level = reduced ? amp * 0.82 : Math.min(1, kickEnvelope(phase) * amp + surge * 0.15);
      meter.current?.style.setProperty("--lvl", level.toFixed(3));
      if (readout.current) readout.current.textContent = `${String(Math.round(level * 808)).padStart(4, "0")} W`;
    };

    let raf = 0;
    let visible = false;
    const loop = (now: number) => {
      draw.current(now);
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (reduced || raf || !visible || document.hidden) return;
      t0.current = performance.now();
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    resize();
    draw.current(performance.now());
    const ro = new ResizeObserver(() => {
      resize();
      draw.current(performance.now());
    });
    ro.observe(cv);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(cv);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reduced]);

  const push = () => {
    playKick();
    const now = performance.now();
    surgeAt.current = now;
    t0.current = now;
    if (reduced) {
      draw.current(now);
      window.setTimeout(() => draw.current(performance.now()), SURGE_MS);
      return;
    }
    root.current?.animate(
      [
        { boxShadow: "0 0 0 1px #ff0080, 0 0 90px -10px rgb(255 0 128 / 0.65)" },
        { boxShadow: "0 0 0 1px transparent, 0 0 0 0 transparent" },
      ],
      { duration: 900, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
    );
  };

  return (
    <div ref={root} className={clsx("relative border border-line bg-carbon/70", className)}>
      <div className="mono-label flex items-center justify-between gap-4 border-b border-line px-4 py-2.5">
        <span className="flex items-center gap-2">
          <span className="pulse-dot inline-block size-1.5 bg-signal" aria-hidden="true" />
          CH1 · 808 · {BPM} BPM
        </span>
        <span className="hidden sm:inline">TRIG AUTO · 50 MS/DIV</span>
        <span ref={readout} className="tabular-nums text-bone" aria-hidden="true">
          0000 W
        </span>
      </div>
      <canvas
        ref={canvas}
        role="img"
        aria-label={`Oscilloscope tracing an 808 kick drum at ${BPM} BPM`}
        className={clsx("block w-full", compact ? "h-36 md:h-48" : "h-44 md:h-64")}
      />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-line px-4 py-3">
        <span className="mono-label shrink-0">OUTPUT</span>
        <div ref={meter} className="watt-meter flex h-3 min-w-40 flex-1 gap-[3px]" style={{ "--lvl": 0 } as React.CSSProperties} aria-hidden="true">
          {Array.from({ length: SEGMENTS }, (_, i) => (
            <span
              key={i}
              className={clsx("watt-seg flex-1", i >= HOT ? "bg-signal" : "bg-bone")}
              style={{ "--i": (i / SEGMENTS).toFixed(3) } as React.CSSProperties}
            />
          ))}
        </div>
        <span className="mono-label shrink-0">808 W MAX</span>
        <button type="button" onClick={push} className="btn-bracket ml-auto shrink-0 border-signal/70" data-cursor="808">
          PUSH 808 W<span className="sr-only"> (plays an 808 kick)</span>
        </button>
      </div>
    </div>
  );
}
