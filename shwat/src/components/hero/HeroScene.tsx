"use client";

/* eslint-disable react-hooks/immutability --
   three.js objects (materials, uniforms, textures) are mutable by design: they are created once per
   mount and updated every frame inside useFrame, outside React's render. */

import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { BEAT, kickEnvelope } from "@/lib/kick";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useUI } from "@/lib/ui-store";

const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const FRAGMENT = /* glsl */ `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uRes;
uniform vec2 uImg;
uniform vec2 uFocus;
uniform float uZoom;
uniform vec2 uMouse;
uniform float uTime;
uniform float uOverride;
uniform float uIntro;
uniform float uBeat;
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}
// object-fit: cover around a focal point
vec2 cover(vec2 uv) {
  float rs = uRes.x / uRes.y, ri = uImg.x / uImg.y;
  vec2 s = vec2(min(rs / ri, 1.0), min(ri / rs, 1.0)) / uZoom;
  vec2 c = clamp(uFocus, s * 0.5, 1.0 - s * 0.5);
  return (uv - 0.5) * s + c;
}

void main() {
  vec2 uv = vUv;
  float t = uTime;
  float aspect = uRes.x / uRes.y;
  vec2 d = (uv - uMouse) * vec2(aspect, 1.0);
  float md = length(d);

  // Domain-warped distortion, stronger near the light and under override.
  vec2 q = vec2(fbm(uv * 3.0 + t * 0.05), fbm(uv * 3.0 + vec2(5.2, 1.3) - t * 0.04));
  float warp = 0.005 + 0.014 * smoothstep(0.5, 0.0, md) + uOverride * 0.02 + (1.0 - uIntro) * 0.05;
  vec2 wuv = uv + (q - 0.5) * warp;

  // Interference bands: rare, sharper under override and during the intro.
  float row = floor(uv.y * 48.0);
  float bandChance = 0.988 - uOverride * 0.05 - (1.0 - uIntro) * 0.25;
  float band = step(bandChance, hash(vec2(row, floor(t * 7.0))));
  wuv.x += band * (hash(vec2(row, floor(t * 13.0))) - 0.5) * (0.05 + uOverride * 0.06);

  vec2 iuv = cover(wuv);
  float ca = 0.0012 + 0.0035 * length(uv - 0.5) + band * 0.012 + uOverride * 0.004;
  vec3 src = vec3(
    texture2D(uTex, iuv + vec2(ca, 0.0)).r,
    texture2D(uTex, iuv).g,
    texture2D(uTex, iuv - vec2(ca, 0.0)).b
  );

  // Grade into the palette: obsidian shadows, abyss mids, violet (or pink) light, bone highlights.
  vec3 light = mix(vec3(0.545, 0.0, 1.0), vec3(1.0, 0.0, 0.5), uOverride);
  float lum = smoothstep(0.02, 0.92, dot(src, vec3(0.299, 0.587, 0.114)));
  vec3 col = mix(vec3(0.016), vec3(0.141, 0.0, 0.275), smoothstep(0.0, 0.32, lum));
  col = mix(col, light * 0.8, smoothstep(0.28, 0.72, lum) * 0.55);
  col = mix(col, vec3(0.93), smoothstep(0.72, 1.0, lum));
  col = mix(col, src * vec3(0.75, 0.7, 1.05), 0.16);

  // Smoke drifting up from the floor.
  float smoke = fbm(uv * vec2(2.2, 3.2) + vec2(t * 0.025, -t * 0.03) + q * 1.5);
  smoke = smoothstep(0.42, 0.95, smoke) * (0.4 + 0.2 * sin(t * 0.21));
  col += light * 0.24 * smoke * smoothstep(1.0, 0.15, uv.y);

  // Light that follows the pointer.
  // ...breathing on a slow 808 heartbeat (the next album, 808 WATT).
  col += light * (0.32 + 0.16 * uBeat) * exp(-md * md * 8.0);
  col += vec3(1.0) * 0.05 * exp(-md * md * 45.0);

  // Vignette and a dark floor for the wordmark.
  float vig = smoothstep(1.2, 0.3, length((uv - vec2(0.45, 0.55)) * vec2(1.0, 1.25)));
  col *= vig;
  col *= mix(0.22, 1.0, smoothstep(0.0, 0.5, uv.y));
  col *= 0.95 + 0.05 * sin(uv.y * uRes.y * 1.1);

  col *= smoothstep(0.0, 1.0, uIntro);
  gl_FragColor = vec4(col, 1.0);
}
`;

const DUST_VERTEX = /* glsl */ `
attribute float aSize;
attribute float aSpeed;
uniform float uTime;
uniform float uDpr;
varying float vAlpha;
void main() {
  vec3 p = position;
  p.y = mod(p.y + uTime * aSpeed + 1.0, 2.2) - 1.1;
  p.x += sin(uTime * 0.3 + position.y * 4.0) * 0.02;
  vAlpha = (0.25 + 0.75 * p.z) * smoothstep(1.1, 0.6, abs(p.y));
  gl_Position = vec4(p.xy, 0.0, 1.0);
  gl_PointSize = aSize * uDpr;
}
`;

const DUST_FRAGMENT = /* glsl */ `
precision highp float;
uniform vec3 uColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d) * vAlpha;
  gl_FragColor = vec4(mix(vec3(0.93), uColor, 0.55) * a, a);
}
`;

/** Deterministic PRNG so the dust field is identical on every mount. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function useOverrideLevel() {
  const target = useRef(0);
  useEffect(() => {
    const apply = (until: number) => (target.current = until ? 1 : 0);
    apply(useUI.getState().overrideUntil);
    return useUI.subscribe((s) => apply(s.overrideUntil));
  }, []);
  return target;
}

function Portrait({ src, focus, zoom, onReady }: { src: string; focus: [number, number]; zoom: number; onReady: () => void }) {
  const texture = useLoader(THREE.TextureLoader, src);
  const { size, gl } = useThree();
  const override = useOverrideLevel();
  const mouse = useRef(new THREE.Vector2(focus[0] + 0.08, 1 - focus[1]));
  const target = useRef(new THREE.Vector2(focus[0] + 0.08, 1 - focus[1]));

  const material = useMemo(() => {
    texture.colorSpace = THREE.NoColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    const img = texture.image as { width: number; height: number };
    return new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uTex: { value: texture },
        uRes: { value: new THREE.Vector2(1, 1) },
        uImg: { value: new THREE.Vector2(img.width, img.height) },
        uFocus: { value: new THREE.Vector2(focus[0], 1 - focus[1]) },
        uZoom: { value: zoom },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uTime: { value: 0 },
        uOverride: { value: 0 },
        uIntro: { value: 0 },
        uBeat: { value: 0 },
      },
    });
  }, [texture, focus, zoom]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const rect = gl.domElement.getBoundingClientRect();
      target.current.set((e.clientX - rect.left) / rect.width, 1 - (e.clientY - rect.top) / rect.height);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    onReady();
    return () => {
      window.removeEventListener("pointermove", onMove);
      material.dispose();
      texture.dispose();
    };
  }, [gl, material, texture, onReady]);

  useFrame((state, delta) => {
    const u = material.uniforms;
    u.uTime.value = state.clock.elapsedTime;
    u.uRes.value.set(size.width, size.height);
    mouse.current.lerp(target.current, 1 - Math.pow(0.0015, delta));
    u.uMouse.value.copy(mouse.current);
    u.uOverride.value += (override.current - u.uOverride.value) * Math.min(1, delta * 3);
    u.uIntro.value = Math.min(1, u.uIntro.value + delta / 1.4);
    // Two kicks (on the beat and the "and" of two), then two beats of rest: a heartbeat at 140 BPM.
    const bar = state.clock.elapsedTime % (BEAT * 4);
    u.uBeat.value = kickEnvelope(bar) + 0.6 * kickEnvelope(bar - BEAT * 1.5);
  });

  return (
    <mesh material={material} frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}

function Dust({ count = 650 }: { count?: number }) {
  const override = useOverrideLevel();
  const { viewport } = useThree();
  const { geometry, material } = useMemo(() => {
    const rand = mulberry32(7);
    const pos = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const speed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = rand() * 2.2 - 1.1;
      pos[i * 3 + 1] = rand() * 2.2 - 1.1;
      pos[i * 3 + 2] = rand();
      size[i] = 1 + rand() * rand() * 3.2;
      speed[i] = 0.004 + rand() * 0.018;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    g.setAttribute("aSpeed", new THREE.BufferAttribute(speed, 1));
    const m = new THREE.ShaderMaterial({
      vertexShader: DUST_VERTEX,
      fragmentShader: DUST_FRAGMENT,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uDpr: { value: 1 }, uColor: { value: new THREE.Color("#8b00ff") } },
    });
    return { geometry: g, material: m };
  }, [count]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  const violet = useMemo(() => new THREE.Color("#8b00ff"), []);
  const pink = useMemo(() => new THREE.Color("#ff0080"), []);
  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
    material.uniforms.uDpr.value = viewport.dpr;
    material.uniforms.uColor.value.copy(override.current ? pink : violet);
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

export default function HeroScene({
  src,
  focus,
  zoom,
  running,
  onReady,
}: {
  src: string;
  focus: [number, number];
  zoom: number;
  running: boolean;
  onReady: () => void;
}) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={running ? "always" : "never"}
      gl={{ antialias: false, alpha: false, powerPreference: "high-performance", stencil: false, depth: false }}
      orthographic
      flat
      linear
      camera={{ position: [0, 0, 1] }}
      style={{ position: "absolute", inset: 0 }}
      aria-hidden="true"
    >
      <Suspense fallback={null}>
        <Portrait src={src} focus={focus} zoom={zoom} onReady={onReady} />
        <Dust />
      </Suspense>
    </Canvas>
  );
}
