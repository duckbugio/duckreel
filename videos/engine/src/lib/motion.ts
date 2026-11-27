import { Easing, interpolate, spring } from "remotion";

/** Motion presets. Use these names in shots instead of ad-hoc numbers. */
export const SPRING = {
  pop: { damping: 12, mass: 0.6, stiffness: 170 }, // cards, chips: fast with ~10% overshoot
  snappy: { damping: 20, mass: 0.7, stiffness: 220 }, // UI reactions, no visible bounce
  smooth: { damping: 200 }, // camera moves
  heavy: { damping: 15, mass: 1.15, stiffness: 110 }, // phone landing, big objects
} as const;

export const EASE = {
  out: Easing.bezier(0.16, 1, 0.3, 1),
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  in: Easing.bezier(0.7, 0, 0.84, 0),
};

export const FPS = 30;
export const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** 0→1 spring that starts at `at`. */
export const pop = (frame: number, at: number, config: object = SPRING.pop, durationInFrames?: number) =>
  frame < at ? 0 : spring({ frame: frame - at, fps: FPS, config, durationInFrames });

/** 0→1 eased ramp between two frames. */
export const ramp = (frame: number, from: number, to: number, easing = EASE.out) =>
  !Number.isFinite(from) ? 0 : interpolate(frame, [from, Math.max(from + 1, to)], [0, 1], { ...CLAMP, easing });

/** Slow idle float so nothing is ever perfectly still. `seed` de-syncs neighbours. */
export const float = (absFrame: number, seed = 0, amp = 6) => ({
  x: Math.sin(absFrame / 31 + seed * 1.7) * amp * 0.6,
  y: Math.cos(absFrame / 23 + seed * 2.3) * amp,
  r: Math.sin(absFrame / 37 + seed) * 0.8,
});
