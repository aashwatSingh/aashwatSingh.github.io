/**
 * The 808 kick behind the 808 WATT teaser: one formula drives the oscilloscope trace, the power
 * meter, the share image and the sound the PUSH button makes.
 *
 * An 808 kick is a sine wave whose pitch falls fast from a click to a low fundamental while the
 * volume decays. Saturation ("drive") squares the wave off, which is what pushing more watts does.
 */

export const BPM = 140;
export const BEAT = 60 / BPM;
/** Time shown across the scope, in seconds (10 divisions of 50 ms). */
export const WINDOW = 0.5;

const F_END = 46; // Hz, the fundamental the pitch settles on
const F_SWEEP = 110; // Hz added at the hit
const SWEEP_RATE = 28; // 1/s, how fast the pitch falls
const DECAY = 2.6; // 1/s, how fast the volume falls

/** Pitch in Hz, `t` seconds after the hit. */
export function kickPitch(t: number): number {
  return F_END + F_SWEEP * Math.exp(-t * SWEEP_RATE);
}

/** Cycles elapsed since the hit (the integral of the pitch). */
export function kickPhase(t: number): number {
  return F_END * t + (F_SWEEP / SWEEP_RATE) * (1 - Math.exp(-t * SWEEP_RATE));
}

/** Volume envelope: a 2.5 ms attack, then exponential decay. */
export function kickEnvelope(t: number): number {
  if (t < 0) return 0;
  return Math.min(1, t * 400) * Math.exp(-t * DECAY);
}

/** Soft clipping, normalised so ±1 stays ±1. */
export function drive(x: number, amount: number): number {
  return amount <= 0 ? x : Math.tanh(x * amount) / Math.tanh(amount);
}

/** Signal value in [-1, 1], `t` seconds after the hit. */
export function kickSample(t: number, saturation = 1.4): number {
  return drive(Math.sin(2 * Math.PI * kickPhase(t)) * kickEnvelope(t), saturation);
}

/** Points of one kick across `width` units, for SVG paths (y in [-1, 1]). */
export function kickPoints(width: number, steps = 600, saturation = 1.4): [number, number][] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = (i / steps) * WINDOW;
    return [(i / steps) * width, kickSample(t, saturation)];
  });
}

let ctx: AudioContext | null = null;

/**
 * Synthesises one 808 kick with Web Audio. Call it from a click: browsers only start audio after a
 * user gesture. Returns false when Web Audio is unavailable.
 */
export function playKick(level = 0.55): boolean {
  if (typeof window === "undefined") return false;
  try {
    const Ctor: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return false;
    ctx ??= new Ctor();
    if (ctx.state === "suspended") void ctx.resume();
    const now = ctx.currentTime + 0.01;
    const length = 1.6;

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(F_END + F_SWEEP, now);
    osc.frequency.exponentialRampToValueAtTime(F_END, now + 0.16);

    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < curve.length; i++) curve[i] = drive((i / (curve.length - 1)) * 2 - 1, 2.4);
    shaper.curve = curve;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(level, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(level * 0.55, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + length);

    osc.connect(shaper).connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + length + 0.05);
    osc.onended = () => gain.disconnect();
    return true;
  } catch {
    return false;
  }
}
