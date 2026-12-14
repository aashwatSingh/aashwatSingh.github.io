"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/hooks";
import { getAnalyser } from "./engine";
import { usePlayer } from "./store";

const BARS = 56;

/**
 * Mirrored frequency bars, violet to pink. Reads the analyser when there is one; otherwise draws
 * a soft synthetic pulse so the dock never looks dead. Static under reduced motion.
 */
export function Waveform({ className }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const status = usePlayer((s) => s.status);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let t = 0;
    const levels = new Float32Array(BARS);
    const bins = new Uint8Array(128);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      el.width = Math.round(el.clientWidth * dpr);
      el.height = Math.round(el.clientHeight * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const draw = (live: boolean) => {
      const { width: w, height: h } = el;
      ctx.clearRect(0, 0, w, h);
      const analyser = getAnalyser();
      if (live && analyser) analyser.getByteFrequencyData(bins);
      const gradient = ctx.createLinearGradient(0, 0, w, 0);
      gradient.addColorStop(0, "#8b00ff");
      gradient.addColorStop(0.65, "#c400c4");
      gradient.addColorStop(1, "#ff0080");
      ctx.fillStyle = gradient;
      const gap = Math.max(1, w / BARS / 3);
      const bw = w / BARS - gap;
      for (let i = 0; i < BARS; i++) {
        let target: number;
        if (!live) {
          target = 0.08 + 0.05 * Math.abs(Math.sin(i * 1.7));
        } else if (analyser) {
          // Log-ish mapping so the low end doesn't swallow the bars.
          const bin = Math.min(bins.length - 1, Math.floor(Math.pow(i / BARS, 1.6) * 90) + 1);
          target = Math.pow(bins[bin] / 255, 1.3);
        } else {
          target = 0.2 + 0.5 * Math.abs(Math.sin(t * 2.1 + i * 0.45) * Math.cos(t * 0.7 + i * 0.13));
        }
        levels[i] += (target - levels[i]) * 0.35;
        const bh = Math.max(1.5, levels[i] * h * 0.92);
        const x = i * (bw + gap);
        // Occasional tear on loud peaks.
        const shift = live && levels[i] > 0.82 && (i + Math.floor(t * 20)) % 7 === 0 ? bw * 0.6 : 0;
        ctx.fillRect(x + shift, (h - bh) / 2, bw, bh);
      }
    };

    const loop = () => {
      t += 1 / 60;
      draw(true);
      raf = requestAnimationFrame(loop);
    };

    if (status === "playing" && !reduced) {
      raf = requestAnimationFrame(loop);
    } else {
      levels.fill(0);
      draw(false);
    }
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [status, reduced]);

  return <canvas ref={canvas} aria-hidden="true" className={className} />;
}
