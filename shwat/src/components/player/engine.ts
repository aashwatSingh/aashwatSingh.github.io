/**
 * The single audio element for the whole site, plus an optional Web Audio analyser for the waveform.
 * The element is mounted once in the root layout (AudioEngine), so playback survives navigation.
 *
 * Every source is CORS-clean: artist clips are same-origin and the Deezer preview CDN answers with
 * `Access-Control-Allow-Origin: *`, so routing the element through an AnalyserNode is safe.
 */

let audio: HTMLAudioElement | null = null;
let context: AudioContext | null = null;
let analyser: AnalyserNode | null = null;
let graphTried = false;

export function attachAudio(el: HTMLAudioElement | null) {
  audio = el;
}

export function getAudio(): HTMLAudioElement | null {
  return audio;
}

export function getAnalyser(): AnalyserNode | null {
  return analyser;
}

/** Must run inside a user gesture (first play) so the AudioContext may start. */
export function ensureGraph() {
  if (!audio) return;
  if (!graphTried) {
    graphTried = true;
    try {
      const Ctor: typeof AudioContext | undefined =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      context = new Ctor();
      const source = context.createMediaElementSource(audio);
      analyser = context.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.78;
      source.connect(analyser);
      analyser.connect(context.destination);
    } catch {
      analyser = null;
    }
  }
  if (context?.state === "suspended") void context.resume();
}
