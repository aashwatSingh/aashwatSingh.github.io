"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { artist } from "@/data/artist";
import { useReducedMotion } from "@/lib/hooks";

const HeroScene = dynamic(() => import("./HeroScene"), { ssr: false });

/** Where the subject sits in the portrait (0–1 from the top-left), used to keep the subject in frame on any screen. */
const FOCUS: [number, number] = [0.33, 0.5];
/** Crop in so the head and shoulders sit above the wordmark. */
const ZOOM = 1.35;

let webglSupport: boolean | undefined;
const noSubscribe = () => () => {};

function canUseWebGL(): boolean {
  if (webglSupport !== undefined) return webglSupport;
  webglSupport = detectWebGL();
  return webglSupport;
}

function detectWebGL(): boolean {
  try {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return false;
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!gl) return false;
    // Software rasterisers (no GPU acceleration) run the shader on the CPU and stall the page: keep
    // the static portrait there. localStorage "shwat:gl" = "force" overrides this for testing.
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    if (!/swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer)) return true;
    try {
      return localStorage.getItem("shwat:gl") === "force";
    } catch {
      return false;
    }
  } catch {
    return false;
  }
}

/**
 * The hero image. A graded static portrait renders first (server, no JS needed); the WebGL scene
 * fades in over it when the device can run it, and only while this page is the active one.
 */
export function HeroBackdrop() {
  const host = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [active, setActive] = useState(false);
  const capable = useSyncExternalStore(noSubscribe, canUseWebGL, () => false);
  const [ready, setReady] = useState(false);
  const [running, setRunning] = useState(true);

  // Pages kept alive in the background run effect cleanups: unmount the canvas there.
  useLayoutEffect(() => {
    // Mirrors React <Activity> visibility, which only effects can observe.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActive(true);
    return () => {
      setActive(false);
      setReady(false);
    };
  }, []);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let inView = true;
    const update = () => setRunning(inView && document.visibilityState === "visible");
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const onReady = useCallback(() => setReady(true), []);
  const webgl = active && capable && !reduced;

  return (
    <div ref={host} className="absolute inset-0 overflow-hidden bg-obsidian" data-webgl={webgl && ready ? "on" : "off"}>
      <Image
        src={artist.photo.src}
        alt={artist.photo.alt}
        fill
        loading="eager"
        fetchPriority="high"
        sizes="100vw"
        quality={75}
        className="object-cover brightness-[0.62] contrast-[1.25] grayscale"
        style={{
          objectPosition: `${FOCUS[0] * 100}% ${FOCUS[1] * 100}%`,
          transform: `scale(${ZOOM})`,
          transformOrigin: `${FOCUS[0] * 100}% ${FOCUS[1] * 100}%`,
        }}
      />
      {/* Static grade: colourise into the violet palette. */}
      <div className="absolute inset-0 bg-abyss mix-blend-color" aria-hidden="true" />
      <div
        className="absolute inset-0 mix-blend-screen"
        aria-hidden="true"
        style={{ background: "radial-gradient(40% 50% at 38% 42%, rgb(var(--light) / 0.28), transparent 70%)" }}
      />
      {webgl ? (
        <div className="absolute inset-0 transition-opacity duration-1000" style={{ opacity: ready ? 1 : 0 }}>
          <HeroScene src="/_next/image?url=%2Fmedia%2Fartist%2Fprofile.jpg&w=1920&q=75" focus={FOCUS} zoom={ZOOM} running={running} onReady={onReady} />
        </div>
      ) : null}
      <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/30 to-transparent" aria-hidden="true" />
    </div>
  );
}
