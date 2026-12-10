import { Easing, interpolate, spring } from "remotion";

export const FPS = 30;
export const W = 1920;
export const H = 1080;

export const C = {
  bg: "#040807",
  bg2: "#07120d",
  green: "#00B14F",
  greenHi: "#3BE08A",
  greenDeep: "#00552a",
  white: "#F3F7F5",
  mute: "#8FA69A",
  line: "rgba(59,224,138,0.35)",
  warm: "#FFC46B",
};

export const FONT_HEAD = "'Plus Jakarta Sans', Inter, sans-serif";
export const FONT_BODY = "Inter, 'Plus Jakarta Sans', sans-serif";
export const FONT_MONO = "'JetBrains Mono', monospace";

export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);

/** 0→1 between two seconds, eased, clamped. */
export const ramp = (t: number, a: number, b: number, ease = easeOut) =>
  interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });

/** Visibility window: fades in at a, out at b. */
export const win = (t: number, a: number, b: number, fin = 0.35, fout = 0.35) =>
  Math.min(ramp(t, a, a + fin), 1 - ramp(t, b - fout, b, easeInOut));

export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export const spr = (frame: number, startSec: number, cfg: { damping?: number; stiffness?: number; mass?: number } = {}) =>
  spring({ frame: frame - startSec * FPS, fps: FPS, config: { damping: 18, stiffness: 120, mass: 0.9, ...cfg } });

/** Deterministic pseudo-random. */
export const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
